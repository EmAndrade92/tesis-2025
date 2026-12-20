# surveys/views.py
from django.db import transaction
from django.utils import timezone
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework import status
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied


# ✅ MODELOS
from .models import (
    Survey,
    Question,
    Answer,
    SurveyAssignment,
    SurveyRecipient,
)

# ✅ SERIALIZERS
from .serializer import (
    SurveySerializer,
    QuestionSerializer,
    AnswerSerializer,
    SurveyAssignmentSerializer,
    SurveyRecipientSerializer,
)

# ✅ PERMISOS
from accounts.permissions import IsAdminOrManager, EsAdmin
from accounts.models import (
    Usuario,
    Rol,
    Departamento,
)

# ⚠️ (solo si usás fallback en AnswerViewSet)
from django.contrib.auth.models import User


class SurveyViewSet(viewsets.ModelViewSet):
    queryset = Survey.objects.all().order_by("-id")
    serializer_class = SurveySerializer
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        if self.action == "responder":
            return [IsAuthenticated()]
        if self.request.method == "GET":
            return [IsAuthenticated()]
        return [IsAdminOrManager()]

    def perform_create(self, serializer):
        user = self.request.user

        
        try:
            usuario = Usuario.objects.get(user=user)
            

        except Usuario.DoesNotExist:
            
            raise PermissionDenied("Usuario sin perfil de negocio.")

        

        

        if not usuario.is_approved:
            raise PermissionDenied("Usuario no aprobado.")

    @action(detail=True, methods=["post"], url_path="responder")
    def responder(self, request, pk=None):
        """
        POST /api/surveys/{id}/responder/
        Body: {"respuestas": [{"question": 1, "response": "..."}, ...]}
        """
        survey = self.get_object()
        user = request.user

        if not survey.status:
            return Response(
                {"detail": "Esta encuesta no está activa."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        recipient = SurveyRecipient.objects.filter(survey=survey, user=user).first()
        if recipient is None:
            return Response(
                {"detail": "Esta encuesta no está asignada a tu usuario."},
                status=status.HTTP_403_FORBIDDEN,
            )

        if recipient.completed:
            return Response(
                {"detail": "Ya respondiste esta encuesta."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        respuestas = request.data.get("respuestas", [])
        if not isinstance(respuestas, list):
            return Response(
                {"detail": "El formato de las respuestas no es válido."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        preguntas = {q.id: q for q in survey.questions.all()}
        enviadas = {}

        for item in respuestas:
            try:
                qid = int(item.get("question"))
            except (TypeError, ValueError, AttributeError):
                return Response(
                    {"detail": "Hay una pregunta con formato inválido."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if qid not in preguntas:
                return Response(
                    {"detail": f"La pregunta {qid} no pertenece a esta encuesta."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            valor = item.get("response")
            if isinstance(valor, list):
                valor = ";".join(str(v) for v in valor)
            if valor is None or str(valor).strip() == "":
                continue
            enviadas[qid] = str(valor)

        faltan = [q.id for q in preguntas.values() if q.required and q.id not in enviadas]
        if faltan:
            return Response(
                {"detail": "Faltan respuestas obligatorias.", "preguntas": faltan},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            Answer.objects.bulk_create([
                Answer(question=preguntas[qid], user=user, value=valor)
                for qid, valor in enviadas.items()
            ])
            recipient.completed = True
            recipient.completed_at = timezone.now()
            recipient.save(update_fields=["completed", "completed_at"])

        return Response(
            {"detail": "Respuestas guardadas.", "respondidas": len(enviadas)},
            status=status.HTTP_201_CREATED,
        )
        serializer.save(owner=user)

class QuestionViewSet(viewsets.ModelViewSet):
    # ... (código sin cambios) ...
    serializer_class = QuestionSerializer

    def get_permissions(self):
        # Cualquier usuario logueado puede leer preguntas (las necesita para responder).
        # Crear, editar o borrar: solo administradores.
        if self.request.method in ("GET", "HEAD", "OPTIONS"):
            return [IsAuthenticated()]
        return [EsAdmin()]    

    def get_queryset(self):
        qs = Question.objects.all().order_by("-id")
        survey_id = self.kwargs.get("survey_pk")
        if survey_id:
            qs = qs.filter(survey_id=survey_id)
        return qs

    def perform_create(self, serializer):
        survey_id = self.kwargs.get("survey_pk")
        if survey_id:
            serializer.save(survey_id=survey_id)
        else:
            serializer.save()

class AnswerViewSet(viewsets.ModelViewSet):
    serializer_class = AnswerSerializer
    permission_classes = [EsAdmin]

    def get_queryset(self):
        # Usamos select_related para optimizar las consultas a User y Usuario
        qs = Answer.objects.all().order_by("-id").select_related('question__survey', 'user')
        
        # 1. Filtro por ID de Encuesta (Usado en SurveyResponsesPage.jsx)
        survey_id = self.request.query_params.get('survey_id')
        if survey_id:
             # Filtra respuestas cuyas preguntas pertenecen a la encuesta dada
             qs = qs.filter(question__survey_id=survey_id)
             
        # 2. Filtro por ID de Rol (Reportes)
        rol_id = self.request.query_params.get('rol_id')
        if rol_id:
             # Filtra: Respuesta -> User (auth) -> biz (Usuario) -> id_rol (Rol)
             qs = qs.filter(user__biz__id_rol=rol_id)
             
        # 3. Filtro por ID de Departamento (Reportes)
        depto_id = self.request.query_params.get('departamento_id')
        if depto_id:
             # Filtra: Respuesta -> User (auth) -> biz (Usuario) -> id_departamento (Departamento)
             qs = qs.filter(user__biz__id_departamento=depto_id)
             
        return qs

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

class SurveyAssignmentViewSet(viewsets.ModelViewSet):
    queryset = SurveyAssignment.objects.all().order_by("survey")
    serializer_class = SurveyAssignmentSerializer
    permission_classes = [EsAdmin]

    def get_queryset(self):
        qs = super().get_queryset()
        survey_id = self.request.query_params.get('survey_id')

        if survey_id:
            qs = qs.filter(survey_id=survey_id)

        return qs

    def perform_create(self, serializer):

        

        assignment = serializer.save()

        

        usuarios = []

        if assignment.assigned_rol:

            usuarios = Usuario.objects.filter(
                id_rol=assignment.assigned_rol
            )

        elif assignment.assigned_departamento:

            usuarios = Usuario.objects.filter(
                id_departamento=assignment.assigned_departamento
            )

            
        elif assignment.assigned_user:

            try:
                usuario = Usuario.objects.get(
                    user=assignment.assigned_user
                )

                usuarios = [usuario]

            except Usuario.DoesNotExist:
                usuarios = []

        for usuario in usuarios:

            

            recipient, created = SurveyRecipient.objects.get_or_create(
                survey=assignment.survey,
                user=usuario.user
            )

            

class SurveyRecipientViewSet(viewsets.ModelViewSet):
    serializer_class = SurveyRecipientSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = SurveyRecipient.objects.select_related(
            "survey",
            "user__biz__id_departamento",
            "user__biz__id_seccion",
            "user__biz__id_rol",
        )

        biz = getattr(user, "biz", None)
        es_admin = user.is_superuser or (
            biz is not None and biz.id_rol is not None
            and biz.id_rol.nombre_rol.lower().startswith("admin")
        )

        if es_admin:
            return qs.all()
        return qs.filter(user=user)
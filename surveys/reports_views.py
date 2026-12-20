from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import Usuario
from accounts.permissions import EsAdmin
from surveys.models import Survey, SurveyRecipient


class ResumenReportesView(APIView):
    permission_classes = [EsAdmin]

    def get(self, request):
        encuestas = Survey.objects.all()
        envios = SurveyRecipient.objects.all()
        usuarios = Usuario.objects.all()

        total_envios = envios.count()
        completados = envios.filter(completed=True).count()

        por_encuesta = []
        for s in encuestas.order_by("-created_at"):
            r = envios.filter(survey=s)
            total = r.count()
            comp = r.filter(completed=True).count()
            por_encuesta.append({
                "id": s.id,
                "title": s.title,
                "activa": s.status,
                "enviadas": total,
                "completadas": comp,
                "pendientes": total - comp,
                "porcentaje": round(comp * 100 / total) if total else 0,
            })

        return Response({
            "encuestas_total": encuestas.count(),
            "encuestas_activas": encuestas.filter(status=True).count(),
            "envios_total": total_envios,
            "envios_completados": completados,
            "envios_pendientes": total_envios - completados,
            "usuarios_aprobados": usuarios.filter(is_approved=True).count(),
            "usuarios_pendientes": usuarios.filter(is_approved=False).count(),
            "por_encuesta": por_encuesta,
        })
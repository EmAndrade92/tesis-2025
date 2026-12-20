from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from accounts.models import Rol, Usuario
from surveys.models import Answer, Question, Survey, SurveyRecipient


class PermisosEncuestasTests(APITestCase):
    def setUp(self):
        rol_admin = Rol.objects.create(nombre_rol="Administrador")
        rol_emp = Rol.objects.create(nombre_rol="Empleado")

        self.admin = User.objects.create_user("admin1", email="admin1@test.com", password="x12345!")
        Usuario.objects.filter(user=self.admin).update(id_rol=rol_admin, is_approved=True)
        self.admin = User.objects.get(pk=self.admin.pk)
        self.empleado = User.objects.create_user("emp1", email="emp1@test.com", password="x12345!")
        Usuario.objects.filter(user=self.empleado).update(id_rol=rol_emp, is_approved=True)

        self.otro = User.objects.create_user("emp2", email="emp2@test.com", password="x12345!")
        Usuario.objects.filter(user=self.otro).update(id_rol=rol_emp, is_approved=True)

        self.survey = Survey.objects.create(title="Clima", owner=self.admin, status=True)
        self.pregunta = Question.objects.create(
            survey=self.survey, text="¿Cómo estás?", question_type="text", required=True
        )
        # Solo el empleado está asignado; "otro" no
        SurveyRecipient.objects.create(survey=self.survey, user=self.empleado)

        self.url_preguntas_survey = f"/api/surveys/{self.survey.id}/questions/"
        self.url_responder = f"/api/surveys/{self.survey.id}/responder/"
        self.url_survey = f"/api/surveys/{self.survey.id}/"

    # --- Preguntas ---

    def test_sin_login_no_lee_preguntas(self):
        self.assertEqual(self.client.get(self.url_preguntas_survey).status_code, 401)

    def test_empleado_lee_preguntas_de_su_encuesta(self):
        self.client.force_authenticate(self.empleado)
        self.assertEqual(self.client.get(self.url_preguntas_survey).status_code, 200)

    def test_empleado_no_crea_preguntas(self):
        self.client.force_authenticate(self.empleado)
        data = {"survey": self.survey.id, "text": "Intrusa", "question_type": "text"}
        self.assertEqual(self.client.post("/api/questions/", data).status_code, 403)

    def test_admin_crea_preguntas(self):
        self.client.force_authenticate(self.admin)
        data = {"survey": self.survey.id, "text": "Nueva", "question_type": "text"}
        self.assertEqual(self.client.post("/api/questions/", data).status_code, 201)

    # --- Respuestas (listado para reportes) ---

    def test_sin_login_no_lista_respuestas(self):
        self.assertEqual(self.client.get("/api/answers/").status_code, 401)

    def test_empleado_no_lista_respuestas(self):
        self.client.force_authenticate(self.empleado)
        self.assertEqual(self.client.get("/api/answers/").status_code, 403)

    # --- Responder ---

    def test_empleado_asignado_responde_una_vez(self):
        self.client.force_authenticate(self.empleado)
        body = {"respuestas": [{"question": self.pregunta.id, "response": "Bien"}]}

        self.assertEqual(self.client.post(self.url_responder, body, format="json").status_code, 201)

        rec = SurveyRecipient.objects.get(survey=self.survey, user=self.empleado)
        self.assertTrue(rec.completed)
        self.assertEqual(Answer.objects.filter(user=self.empleado).count(), 1)

        # Segundo intento: rechazado
        self.assertEqual(self.client.post(self.url_responder, body, format="json").status_code, 400)

    def test_usuario_no_asignado_no_responde(self):
        self.client.force_authenticate(self.otro)
        body = {"respuestas": [{"question": self.pregunta.id, "response": "Intento"}]}
        self.assertEqual(self.client.post(self.url_responder, body, format="json").status_code, 403)

    def test_respuesta_con_obligatoria_vacia_se_rechaza(self):
        self.client.force_authenticate(self.empleado)
        body = {"respuestas": []}
        self.assertEqual(self.client.post(self.url_responder, body, format="json").status_code, 400)

    # --- Editar encuesta ---

    def test_empleado_no_edita_encuesta(self):
        self.client.force_authenticate(self.empleado)
        self.assertEqual(self.client.patch(self.url_survey, {"status": False}, format="json").status_code, 403)

    def test_admin_rol_edita_encuesta(self):
        # Si este test falla, es un bug real: el rol "Administrador" no pasa IsAdminOrManager
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.patch(self.url_survey, {"status": False}, format="json").status_code, 200)

            # --- Reportes ---

    def test_empleado_no_ve_resumen_de_reportes(self):
        self.client.force_authenticate(self.empleado)
        self.assertEqual(self.client.get("/api/reports/resumen/").status_code, 403)

    def test_admin_rol_ve_resumen_de_reportes(self):
        self.client.force_authenticate(self.admin)
        res = self.client.get("/api/reports/resumen/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["encuestas_total"], 1)
        self.assertEqual(res.data["envios_total"], 1)
        self.assertEqual(res.data["envios_pendientes"], 1)
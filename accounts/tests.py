from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from accounts.models import Rol, Usuario, Nomina


class PermisosNominaTests(APITestCase):
    URL = "/api/accounts/nominas/"

    def setUp(self):
        rol_admin = Rol.objects.create(nombre_rol="Administrador")
        rol_emp = Rol.objects.create(nombre_rol="Empleado")

        self.admin = User.objects.create_user("admin1", email="admin1@test.com", password="x12345!")
        Usuario.objects.filter(user=self.admin).update(id_rol=rol_admin, is_approved=True)
        self.admin = User.objects.get(pk=self.admin.pk)
        self.empleado = User.objects.create_user("emp1", email="emp1@test.com", password="x12345!")
        Usuario.objects.filter(user=self.empleado).update(id_rol=rol_emp, is_approved=True)

        self.superuser = User.objects.create_superuser("root", email="root@test.com", password="x12345!")

        Nomina.objects.create(apellido="Pérez", nombre="Ana")

    def test_sin_login_no_ve_la_nomina(self):
        self.assertEqual(self.client.get(self.URL).status_code, 401)

    def test_empleado_no_ve_la_nomina(self):
        self.client.force_authenticate(self.empleado)
        self.assertEqual(self.client.get(self.URL).status_code, 403)

    def test_admin_rol_ve_la_nomina(self):
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.get(self.URL).status_code, 200)

    def test_superuser_ve_la_nomina(self):
        self.client.force_authenticate(self.superuser)
        self.assertEqual(self.client.get(self.URL).status_code, 200)
from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone


# =========================================================
# ROLES
# =========================================================

class Rol(models.Model):

    id_rol = models.AutoField(primary_key=True)

    nombre_rol = models.CharField(
        max_length=100,
        unique=True
    )

    permisos = models.TextField(
        blank=True,
        null=True
    )

    def __str__(self):
        return self.nombre_rol


# =========================================================
# DEPARTAMENTOS
# =========================================================

class Departamento(models.Model):

    id_departamento = models.AutoField(primary_key=True)

    nombre_area = models.CharField(
        max_length=150,
        unique=True
    )

    def __str__(self):
        return self.nombre_area


# =========================================================
# SECCIONES
# =========================================================

class Seccion(models.Model):
    id = models.AutoField(primary_key=True)

    nombre = models.CharField(max_length=150)

    departamento = models.ForeignKey(
        Departamento,
        on_delete=models.CASCADE,
        related_name="secciones"
    )

    def __str__(self):
        return self.nombre


# =========================================================
# NOMINA
# =========================================================

class Nomina(models.Model):

    id_nomina = models.AutoField(primary_key=True)

    apellido = models.CharField(
        max_length=100
    )

    nombre = models.CharField(
        max_length=100
    )

    fecha_ingreso = models.DateField(
        null=True,
        blank=True
    )

    departamento = models.ForeignKey(
        Departamento,
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )

    def __str__(self):
        return f"{self.apellido}, {self.nombre}"


# =========================================================
# USUARIOS DE NEGOCIO
# =========================================================

class Usuario(models.Model):

    id_usuario = models.AutoField(primary_key=True)

    # -------- relación con auth.User --------

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="biz"
    )

    # -------- datos personales --------

    nombre = models.CharField(
        max_length=100
    )

    apellido = models.CharField(
        max_length=100
    )

    correo = models.EmailField(
        unique=True
    )

    documento = models.CharField(
        max_length=20,
        unique=True
    )

    # -------- estado --------

    is_approved = models.BooleanField(
        default=False
    )

    # -------- relaciones --------

    id_rol = models.ForeignKey(
        Rol,
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )

    id_departamento = models.ForeignKey(
        Departamento,
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )

    id_seccion = models.ForeignKey(
        Seccion,
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )

    id_nomina = models.ForeignKey(
        Nomina,
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )

    # -------- timestamps --------

    created_at = models.DateTimeField(
        default=timezone.now
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    def __str__(self):
        return f"{self.nombre} {self.apellido}"


# =========================================================
# ACTIVITY LOG
# =========================================================

class ActivityLog(models.Model):

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE
    )

    action = models.CharField(
        max_length=255
    )

    meta = models.JSONField(
        default=dict,
        blank=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return f"{self.user.username} - {self.action}"


# =========================================================
# IMPORT JOB
# =========================================================

class ImportJob(models.Model):

    ESTADOS = (
        ("pendiente", "Pendiente"),
        ("procesando", "Procesando"),
        ("completado", "Completado"),
        ("error", "Error"),
    )

    archivo = models.FileField(
        upload_to="imports/"
    )

    estado = models.CharField(
        max_length=20,
        choices=ESTADOS,
        default="pendiente"
    )

    total = models.IntegerField(
        default=0
    )

    ok = models.IntegerField(
        default=0
    )

    errores = models.IntegerField(
        default=0
    )

    creado_por = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return f"ImportJob #{self.id}"


# =========================================================
# IMPORT ROW
# =========================================================

class ImportRow(models.Model):

    job = models.ForeignKey(
        ImportJob,
        on_delete=models.CASCADE,
        related_name="rows"
    )

    fila = models.IntegerField()

    estado = models.CharField(
        max_length=50
    )

    mensaje = models.TextField(
        blank=True,
        null=True
    )

    data = models.JSONField(
        default=dict,
        blank=True
    )

    def __str__(self):
        return f"Fila {self.fila} - {self.estado}"


# =========================================================
# NOTIFICATIONS
# =========================================================

class Notification(models.Model):

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE
    )

    title = models.CharField(
        max_length=255
    )

    message = models.TextField()

    is_read = models.BooleanField(
        default=False
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return self.title
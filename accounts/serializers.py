from rest_framework import serializers
from django.contrib.auth.models import User
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import (
    Rol,
    Departamento,
    Seccion,
    Nomina,
    Usuario,
    ActivityLog,
    ImportJob,
    ImportRow,
    Notification,
)

# =========================================================
# SERIALIZERS BASE
# =========================================================

class RolSerializer(serializers.ModelSerializer):
    class Meta:
        model = Rol
        fields = "__all__"


class DepartamentoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Departamento
        fields = "__all__"


class SeccionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Seccion
        fields = "__all__"


class NominaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Nomina
        fields = "__all__"


# =========================================================
# USER AUTH SERIALIZER
# =========================================================

class UserAuthSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "is_active",
            "date_joined",
        )
        read_only_fields = ("id", "date_joined")


# =========================================================
# USUARIO SERIALIZER
# =========================================================

class UsuarioSerializer(serializers.ModelSerializer):

    # -------- nombres visibles --------

    rol_nombre = serializers.CharField(
        source="id_rol.nombre_rol",
        read_only=True
    )

    departamento_nombre = serializers.CharField(
        source="id_departamento.nombre_area",
        read_only=True,
        allow_null=True
    )

    seccion_nombre = serializers.CharField(
        source="id_seccion.nombre",
        read_only=True,
        allow_null=True
    )

    # -------- user django --------

    user = UserAuthSerializer(read_only=True)

    # -------- FK escritura --------

    id_rol = serializers.PrimaryKeyRelatedField(
        queryset=Rol.objects.all(),
        required=False,
        allow_null=True
    )

    id_departamento = serializers.PrimaryKeyRelatedField(
        queryset=Departamento.objects.all(),
        required=False,
        allow_null=True
    )

    id_seccion = serializers.PrimaryKeyRelatedField(
        queryset=Seccion.objects.all(),
        required=False,
        allow_null=True
    )

    id_nomina = serializers.PrimaryKeyRelatedField(
        queryset=Nomina.objects.all(),
        required=False,
        allow_null=True
    )

    class Meta:
        model = Usuario
        fields = (
            "id_usuario",

            "nombre",
            "apellido",
            "documento",
            "correo",

            "is_approved",

            "user",

            # FK
            "id_rol",
            "id_departamento",
            "id_seccion",
            "id_nomina",

            # nombres visibles
            "rol_nombre",
            "departamento_nombre",
            "seccion_nombre",
        )

        read_only_fields = (
            "user",
        )


# =========================================================
# ACTIVITY LOG
# =========================================================

class ActivityLogSerializer(serializers.ModelSerializer):

    user_info = serializers.CharField(
        source="user.username",
        read_only=True
    )

    class Meta:
        model = ActivityLog
        fields = "__all__"
        read_only_fields = ("user", "created_at")


# =========================================================
# IMPORT ROW
# =========================================================

class ImportRowSerializer(serializers.ModelSerializer):
    class Meta:
        model = ImportRow
        fields = "__all__"
        read_only_fields = ("job",)


# =========================================================
# IMPORT JOB
# =========================================================

class ImportJobSerializer(serializers.ModelSerializer):

    rows = ImportRowSerializer(
        many=True,
        read_only=True
    )

    creado_por_username = serializers.CharField(
        source="creado_por.username",
        read_only=True
    )

    class Meta:
        model = ImportJob
        fields = "__all__"

        read_only_fields = (
            "estado",
            "total",
            "ok",
            "errores",
            "creado_por",
            "created_at",
            "rows",
        )


# =========================================================
# NOTIFICATIONS
# =========================================================

class NotificationSerializer(serializers.ModelSerializer):

    user_username = serializers.CharField(
        source="user.username",
        read_only=True
    )

    class Meta:
        model = Notification
        fields = "__all__"
        read_only_fields = ("user", "created_at")


# =========================================================
# JWT CUSTOM
# =========================================================

class MyTokenObtainPairSerializer(TokenObtainPairSerializer):

    @classmethod
    def get_token(cls, user):

        token = super().get_token(user)

        # ---------------- USER DJANGO ----------------

        token["username"] = user.username
        token["is_staff"] = user.is_staff
        token["is_superuser"] = user.is_superuser

        # ---------------- PERFIL NEGOCIO ----------------

        biz = getattr(user, "biz", None)

        if biz:
            token["id_usuario"] = biz.id_usuario
            token["nombre"] = biz.nombre
            token["apellido"] = biz.apellido
            token["correo"] = biz.correo
            token["is_approved"] = biz.is_approved

        if biz.id_rol:
            token["rol"] = biz.id_rol.nombre_rol

        if biz.id_departamento:
            token["departamento"] = biz.id_departamento.nombre_area

        if biz.id_seccion:
            token["seccion"] = biz.id_seccion.nombre

        return token


# =========================================================
# REGISTER SERIALIZER
# =========================================================

class RegisterSerializer(serializers.Serializer):

    username = serializers.CharField()
    password = serializers.CharField(write_only=True)
    nombre = serializers.CharField()
    apellido = serializers.CharField()
    correo = serializers.EmailField()
    documento = serializers.CharField()

    # =====================================================
    # VALIDACIONES
    # =====================================================

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("Ese nombre de usuario ya existe.")
        return value

    def validate_correo(self, value):
        if Usuario.objects.filter(correo=value).exists():
            raise serializers.ValidationError("Ese correo ya está registrado.")
        return value

    def validate_documento(self, value):
        if Usuario.objects.filter(documento=value).exists():
            raise serializers.ValidationError("Ese documento ya está registrado.")
        return value

    # =====================================================
    # CREATE
    # =====================================================

    def create(self, validated_data):
        username = validated_data.pop("username")
        password = validated_data.pop("password")
        correo = validated_data.get("correo")

        user = User.objects.create_user(
            username=username,
            email=correo,
            password=password,
            first_name=validated_data.get("nombre", ""),
            last_name=validated_data.get("apellido", ""),
            is_active=True,
        )

        usuario, _ = Usuario.objects.get_or_create(user=user)
        usuario.is_approved = False
        usuario.nombre = validated_data.get("nombre")
        usuario.apellido = validated_data.get("apellido")
        usuario.documento = validated_data.get("documento")
        usuario.correo = validated_data.get("correo")

        # Si la clase base no declara estos campos, quedan en None.
        # Solo AdminRegisterSerializer los declara.
        usuario.id_rol = validated_data.get("id_rol", None)
        usuario.id_departamento = validated_data.get("id_departamento", None)
        usuario.id_seccion = validated_data.get("id_seccion", None)
        usuario.id_nomina = validated_data.get("id_nomina", None)

        usuario.save()
        return usuario


class AdminRegisterSerializer(RegisterSerializer):
    """
    Solo para administradores: puede asignar rol, departamento, sección y nómina.
    Hereda validaciones y create() de RegisterSerializer.
    """
    id_rol = serializers.PrimaryKeyRelatedField(queryset=Rol.objects.all(), required=False, allow_null=True)
    id_nomina = serializers.PrimaryKeyRelatedField(queryset=Nomina.objects.all(), required=False, allow_null=True)
    id_departamento = serializers.PrimaryKeyRelatedField(queryset=Departamento.objects.all(), required=False, allow_null=True)
    id_seccion = serializers.PrimaryKeyRelatedField(queryset=Seccion.objects.all(), required=False, allow_null=True)
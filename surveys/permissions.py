from rest_framework.permissions import BasePermission
from accounts.models import Usuario


class IsAdmin(BasePermission):
    message = "Se requiere ser administrador para esta funcionalidad."

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False

        try:
            usuario = Usuario.objects.get(user=request.user)
            return (
                usuario.id_rol
                and usuario.id_rol.nombre_rol == "Administrador"
            )
        except Usuario.DoesNotExist:
            return False
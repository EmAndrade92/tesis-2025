from rest_framework.permissions import BasePermission


class IsApproved(BasePermission):
    """
    Solo deja pasar a usuarios cuyo perfil de negocio (Usuario)
    esté marcado como is_approved=True.
    """

    def has_permission(self, request, view):
        user = getattr(request, "user", None)
        if not user or not user.is_authenticated:
            return False

        biz = getattr(user, "biz", None)
        if not biz:
            return False

        return biz.is_approved


def es_admin(user):
    """Superusuario, o usuario aprobado cuyo rol empieza con 'admin'."""
    if not user or not user.is_authenticated:
        return False
    if user.is_superuser:
        return True
    biz = getattr(user, "biz", None)
    return bool(
        biz and biz.is_approved and biz.id_rol
        and (biz.id_rol.nombre_rol or "").strip().lower().startswith("admin")
    )

class EsAdmin(BasePermission):
    message = "Se requiere ser administrador."

    def has_permission(self, request, view):
        return es_admin(request.user)


class IsAdminOrManager(EsAdmin):
    """Alias de EsAdmin, para no romper los imports existentes."""
    pass
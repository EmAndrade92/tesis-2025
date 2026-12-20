from django import forms
from django.contrib import admin
from django.contrib.auth.models import User
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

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

# ----------------------------------------------------------------------
# ROLES
# ----------------------------------------------------------------------

@admin.register(Rol)
class RolAdmin(admin.ModelAdmin):
    list_display = ("id_rol", "nombre_rol")
    search_fields = ("nombre_rol",)


# ----------------------------------------------------------------------
# SECCIONES
# ----------------------------------------------------------------------

@admin.register(Seccion)
class SeccionAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "nombre",
        "departamento",
    )

    search_fields = (
        "nombre",
        "departamento__nombre_area",
    )

    list_filter = ("departamento",)


# ----------------------------------------------------------------------
# DEPARTAMENTOS
# ----------------------------------------------------------------------

class SeccionInline(admin.TabularInline):
    model = Seccion
    extra = 1


@admin.register(Departamento)
class DepartamentoAdmin(admin.ModelAdmin):
    list_display = (
        "id_departamento",
        "nombre_area",
    )

    search_fields = ("nombre_area",)

    inlines = [SeccionInline]


# ----------------------------------------------------------------------
# FORM ADMIN NOMINA
# ----------------------------------------------------------------------

class NominaAdminForm(forms.ModelForm):

    class Meta:
        model = Nomina
        fields = "__all__"


# ----------------------------------------------------------------------
# NOMINA
# ----------------------------------------------------------------------

@admin.register(Nomina)
class NominaAdmin(admin.ModelAdmin):
    form = NominaAdminForm

    list_display = (
        "id_nomina",
        "apellido",
        "nombre",
        "fecha_ingreso",
    )

    search_fields = (
        "apellido",
        "nombre",
    )


# ----------------------------------------------------------------------
# USUARIO DE NEGOCIO
# ----------------------------------------------------------------------

@admin.register(Usuario)
class UsuarioAdmin(admin.ModelAdmin):

    list_display = (
        "id_usuario",
        "user",
        "nombre",
        "apellido",
        "correo",
        "documento",
        "id_rol",
        "id_departamento",
        "id_seccion",
        "is_approved",
    )

    search_fields = (
        "nombre",
        "apellido",
        "correo",
        "documento",
        "user__username",
    )

    list_filter = (
        "is_approved",
        "id_rol",
        "id_departamento",
        "id_seccion",
    )

    autocomplete_fields = (
        "id_rol",
        "id_departamento",
        "id_seccion",
    )

    actions = [
        "aprobar_usuarios",
        "desaprobar_usuarios",
    ]

    def aprobar_usuarios(self, request, queryset):
        updated = queryset.update(is_approved=True)
        self.message_user(request, f"{updated} usuarios aprobados.")

    aprobar_usuarios.short_description = "Aprobar usuarios seleccionados"

    def desaprobar_usuarios(self, request, queryset):
        updated = queryset.update(is_approved=False)
        self.message_user(request, f"{updated} usuarios desaprobados.")

    desaprobar_usuarios.short_description = "Desaprobar usuarios seleccionados"


# ----------------------------------------------------------------------
# INLINE USER DJANGO
# ----------------------------------------------------------------------

class UsuarioInline(admin.StackedInline):
    model = Usuario
    can_delete = False
    fk_name = "user"
    extra = 0


class UserAdmin(BaseUserAdmin):
    inlines = (UsuarioInline,)

    list_display = ("username", "email", "first_name", "last_name", "estado")
    actions = ["activar_usuarios", "desactivar_usuarios"]

    @admin.display(description="Estado", ordering="is_active")
    def estado(self, obj):
        return "▲ Activo" if obj.is_active else "▼ Inactivo"

    @admin.action(description="Activar usuarios seleccionados")
    def activar_usuarios(self, request, queryset):
        n = queryset.update(is_active=True)
        self.message_user(request, f"{n} usuarios activados.")

    @admin.action(description="Desactivar usuarios seleccionados")
    def desactivar_usuarios(self, request, queryset):
        # Excluyo tu propio usuario para que no te quedes afuera
        n = queryset.exclude(pk=request.user.pk).update(is_active=False)
        self.message_user(request, f"{n} usuarios desactivados.")


admin.site.unregister(User)
admin.site.register(User, UserAdmin)


# ----------------------------------------------------------------------
# ACTIVITY LOG
# ----------------------------------------------------------------------

@admin.register(ActivityLog)
class ActivityLogAdmin(admin.ModelAdmin):

    list_display = (
        "created_at",
        "user",
        "action",
    )

    list_filter = ("action",)

    search_fields = (
        "action",
        "user__username",
    )

    readonly_fields = (
        "user",
        "action",
        "meta",
        "created_at",
    )

    def has_add_permission(self, request):
        return False


# ----------------------------------------------------------------------
# IMPORT JOB
# ----------------------------------------------------------------------

@admin.register(ImportJob)
class ImportJobAdmin(admin.ModelAdmin):

    list_display = (
        "created_at",
        "creado_por",
        "archivo",
        "estado",
        "total",
        "ok",
        "errores",
    )

    list_filter = ("estado",)

    search_fields = (
        "creado_por__username",
    )

    readonly_fields = (
        "creado_por",
        "estado",
        "total",
        "ok",
        "errores",
        "created_at",
    )


# ----------------------------------------------------------------------
# IMPORT ROW
# ----------------------------------------------------------------------

@admin.register(ImportRow)
class ImportRowAdmin(admin.ModelAdmin):

    list_display = (
        "job",
        "estado",
    )

    list_filter = ("estado",)


# ----------------------------------------------------------------------
# NOTIFICATIONS
# ----------------------------------------------------------------------

@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "user",
        "title",
        "is_read",
        "created_at",
    )

    list_filter = (
        "is_read",
    )

    search_fields = (
        "title",
        "message",
        "user__username",
    )
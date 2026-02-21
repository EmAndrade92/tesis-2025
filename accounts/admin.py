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
    list_display = ("id", "nombre", "departamento", "activo")
    search_fields = ("nombre", "departamento__nombre")
    list_filter = ("departamento",)


# ----------------------------------------------------------------------
# DEPARTAMENTOS Y SECCIONES
# ----------------------------------------------------------------------

class SeccionInline(admin.TabularInline):
    model = Seccion
    extra = 1


@admin.register(Departamento)
class DepartamentoAdmin(admin.ModelAdmin):
    list_display = ("id_departamento", "nombre", "activo",)
    search_fields = ("nombre",)
    inlines = [SeccionInline]


# ----------------------------------------------------------------------
# FORM ADMIN NOMINA (FILTRO DE SECCIONES POR DEPARTAMENTO)
# ----------------------------------------------------------------------

class NominaAdminForm(forms.ModelForm):
    class Meta:
        model = Nomina
        fields = "__all__"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        # 🔹 Si el usuario ya eligió un departamento
        if 'departamento' in self.data:
            try:
                depto_id = int(self.data.get('departamento'))
                self.fields['seccion'].queryset = Seccion.objects.filter(
                    departamento_id=depto_id
                )
            except (ValueError, TypeError):
                self.fields['seccion'].queryset = Seccion.objects.none()

        # 🔹 Si estamos editando un registro existente
        elif self.instance.pk and self.instance.departamento:
            self.fields['seccion'].queryset = Seccion.objects.filter(
                departamento=self.instance.departamento
            )

        # 🔹 Si no hay nada seleccionado todavía
        else:
            self.fields['seccion'].queryset = Seccion.objects.none()


# ----------------------------------------------------------------------
# NOMINA
# ----------------------------------------------------------------------
@admin.register(Nomina)
class NominaAdmin(admin.ModelAdmin):
    form = NominaAdminForm

    autocomplete_fields = ("departamento", "seccion", "rol")

    list_display = (
        "id_nomina",
        "apellido",
        "nombre",
        "departamento",
        "seccion",
        "rol",
        "fecha_ingreso",
        "activo",
    )
    search_fields = ("apellido", "nombre")
    list_filter = ("departamento",)


# ----------------------------------------------------------------------
# USUARIO DE NEGOCIO
# ----------------------------------------------------------------------

@admin.register(Usuario)
class UsuarioAdmin(admin.ModelAdmin):
    list_display = (
        "user",
        "nombre",
        "apellido",
        "correo",
        "id_rol",
        "id_departamento",
        "id_seccion",
        "is_approved",
    )
    search_fields = (
        "nombre",
        "apellido",
        "correo",
        "user__username",
        "user__email",
    )
    list_filter = (
        "is_approved",
        "id_rol",
        "id_departamento",
        "id_seccion",
    )
    actions = ["aprobar_seleccionados", "desaprobar_seleccionados"]

    def aprobar_seleccionados(self, request, queryset):
        updated = queryset.update(is_approved=True)
        self.message_user(request, f"{updated} usuarios aprobados.")

    aprobar_seleccionados.short_description = "Aprobar usuarios seleccionados"

    def desaprobar_seleccionados(self, request, queryset):
        updated = queryset.update(is_approved=False)
        self.message_user(request, f"{updated} usuarios des-aprobados.")

    desaprobar_seleccionados.short_description = "Desaprobar usuarios seleccionados"


# ----------------------------------------------------------------------
# USER DE DJANGO + INLINE DE USUARIO
# ----------------------------------------------------------------------

class UsuarioInline(admin.StackedInline):
    model = Usuario
    can_delete = False
    fk_name = "user"
    extra = 0


class UserAdmin(BaseUserAdmin):
    inlines = (UsuarioInline,)


admin.site.unregister(User)
admin.site.register(User, UserAdmin)


# ----------------------------------------------------------------------
# LOGS, IMPORTS Y NOTIFICACIONES
# ----------------------------------------------------------------------

@admin.register(ActivityLog)
class ActivityLogAdmin(admin.ModelAdmin):
    list_display = ("created_at", "user", "action")
    list_filter = ("action",)
    search_fields = ("action", "user__username")
    readonly_fields = ("user", "action", "meta", "created_at")

    def has_add_permission(self, request):
        return False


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
    search_fields = ("creado_por__username",)
    readonly_fields = (
        "creado_por",
        "total",
        "ok",
        "errores",
        "created_at",
        "estado",
    )


@admin.register(ImportRow)
class ImportRowAdmin(admin.ModelAdmin):
    list_display = ("job", "estado")
    list_filter = ("estado",)


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ("id", "kind", "user", "title", "is_read", "created_at")
    list_filter = ("kind", "is_read")
    search_fields = ("title", "message", "user__username", "user__email")

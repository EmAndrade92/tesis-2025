from django.db.models.signals import post_save
from django.dispatch import receiver
from django.contrib.auth.models import User

from .models import Usuario


@receiver(post_save, sender=User)
def create_usuario_business(sender, instance, created, **kwargs):

    if not created:
        return

    # ✅ SI ES SUPERUSER → NO crear perfil empresarial
    if instance.is_superuser:
        return

    # ✅ usuarios normales
    Usuario.objects.create(
        user=instance,
        nombre=instance.username,
        apellido="",
        correo=instance.email or "",
        documento=f"TEMP-{instance.id}",
    )
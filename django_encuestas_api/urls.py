# django_encuestas_api/urls.py (proyecto)
from surveys.reports_views import ResumenReportesView
from django.contrib import admin
from django.urls import path, include
from django.shortcuts import redirect 

from rest_framework.schemas import get_schema_view
from rest_framework.documentation import include_docs_urls

# 👇 Vistas propias de accounts
from accounts.views import (
    MyTokenObtainPairView,
    RegisterView,
    AdminRegisterView,
    PasswordResetRequestView,
    PasswordResetConfirmView,
    ChangePasswordView,
)

# 👇 JWT
from rest_framework_simplejwt.views import TokenRefreshView

def home(request):
    return redirect("/admin/login")


urlpatterns = [
    # -----------------------------HOME--------------------------------
    path("", home),

    # ----------------------------- ADMIN -----------------------------
    path("admin/", admin.site.urls),

    # ----------------------------- AUTH / REGISTRO -------------------
    path("api/auth/token/", MyTokenObtainPairView.as_view(), name="token_obtain_pair"),
    path(
        "api/auth/token/refresh/",
        TokenRefreshView.as_view(),
        name="token_refresh",
    ),
    path("api/auth/register/", RegisterView.as_view(), name="register"),
    path("api/auth/admin-register/", AdminRegisterView.as_view(), name="admin_register"),
    path(
        "api/auth/password-reset/",
        PasswordResetRequestView.as_view(),
        name="password_reset",
    ),
    path(
        "api/auth/password-reset-confirm/",
        PasswordResetConfirmView.as_view(),
        name="password_reset_confirm",
    ),
    path(
        "api/auth/change-password/",
        ChangePasswordView.as_view(),
        name="change_password",
    ),

    # ----------------------------- APPS ------------------------------
    path("api/accounts/", include("accounts.urls")),
    path("api/", include("surveys.urls")),

    # ----------------------------- REPORTES --------------------------
    path("api/reports/resumen/", ResumenReportesView.as_view(), name="reports_resumen"),

    # ----------------------------- DOCS ------------------------------
    path(
        "openapi/",
        get_schema_view(
            title="Survey API",
            description="Documentación de la API de encuestas",
            version="1.0.0",
        ),
        name="openapi-schema",
    ),
    path("docs/", include_docs_urls(title="Survey API")),
]
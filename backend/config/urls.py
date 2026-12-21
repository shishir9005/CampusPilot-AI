"""Root URL configuration for the International Student Service Platform."""
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path
from apps.assistant.views import ask
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularRedocView,
    SpectacularSwaggerView,
)


def health_check(_request):
    return JsonResponse({"status": "ok", "service": "issp-backend"})


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/assistant/ask/", ask, name="assistant-ask"),
    path("api/v1/health/", health_check, name="health-check"),
    # OpenAPI / Swagger Documentation
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
    # Domain APIs v1
    path("api/v1/auth/", include("apps.accounts.auth_urls")),
    path("api/v1/admin/", include("apps.accounts.admin_urls")),
    path("api/v1/", include("apps.services.urls")),
    path("api/v1/", include("apps.requests.urls")),
    path("api/v1/", include("apps.announcements.urls")),
    path("api/v1/", include("apps.notifications.urls")),
    path("api/v1/", include("apps.knowledge_base.urls")),
    path("api/v1/", include("apps.student_profiles.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

from django.db.models import Count, Q
from rest_framework import viewsets
from rest_framework.permissions import AllowAny

from apps.accounts.models import log_admin_action
from config.permissions import IsAdminRole

from .models import Service, ServiceCategory
from .serializers import ServiceCategorySerializer, ServiceSerializer


class ServiceCategoryViewSet(viewsets.ModelViewSet):
    serializer_class = ServiceCategorySerializer
    filterset_fields = ["is_active"]
    search_fields = ["name", "description"]
    ordering_fields = ["sort_order", "name", "created_at"]

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [AllowAny()]
        return [IsAdminRole()]

    def get_queryset(self):
        qs = ServiceCategory.objects.annotate(
            active_service_count=Count("services", filter=Q(services__is_active=True))
        )
        user = self.request.user
        if not (user.is_authenticated and getattr(user, "is_admin_role", False)):
            qs = qs.filter(is_active=True)
        return qs.order_by("sort_order", "name")


class ServiceViewSet(viewsets.ModelViewSet):
    serializer_class = ServiceSerializer
    filterset_fields = ["category", "is_featured", "is_active"]
    search_fields = ["title", "summary", "description", "office_location", "category__name"]
    ordering_fields = ["title", "created_at", "is_featured"]

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [AllowAny()]
        return [IsAdminRole()]

    def get_queryset(self):
        qs = Service.objects.select_related("category").all()
        user = self.request.user
        if not (user.is_authenticated and getattr(user, "is_admin_role", False)):
            qs = qs.filter(is_active=True, category__is_active=True)
        category_slug = self.request.query_params.get("category_slug")
        if category_slug:
            qs = qs.filter(category__slug=category_slug)
        return qs.order_by("-is_featured", "title")

    def perform_create(self, serializer):
        obj = serializer.save(created_by=self.request.user)
        log_admin_action(
            self.request,
            action="SERVICE_CREATED",
            entity_type="Service",
            entity_id=obj.id,
            description=f"Created service '{obj.title}'.",
        )

    def perform_update(self, serializer):
        obj = serializer.save()
        log_admin_action(
            self.request,
            action="SERVICE_UPDATED",
            entity_type="Service",
            entity_id=obj.id,
            description=f"Updated service '{obj.title}'.",
        )

    def perform_destroy(self, instance):
        sid = instance.id
        title = instance.title
        instance.delete()
        log_admin_action(
            self.request,
            action="SERVICE_DELETED",
            entity_type="Service",
            entity_id=sid,
            description=f"Deleted service '{title}'.",
        )

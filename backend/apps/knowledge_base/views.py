from django.db.models import Count, F
from django.db.models.functions import TruncMonth
from rest_framework import status, views, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.accounts.models import User, log_admin_action
from apps.announcements.models import Announcement
from apps.requests.models import ServiceRequest
from apps.services.models import Service, ServiceCategory
from config.permissions import IsAdminRole

from .models import FAQ, KnowledgeArticle, PlatformSetting
from .serializers import (
    FAQSerializer,
    KnowledgeArticleSerializer,
    PlatformSettingSerializer,
)


class FAQViewSet(viewsets.ModelViewSet):
    serializer_class = FAQSerializer
    filterset_fields = ["category", "is_published"]
    search_fields = ["question", "answer", "category__name"]
    ordering_fields = ["sort_order", "view_count", "created_at"]

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [AllowAny()]
        return [IsAdminRole()]

    def get_queryset(self):
        qs = FAQ.objects.select_related("category").all()
        user = self.request.user
        if not (user.is_authenticated and getattr(user, "is_admin_role", False)):
            qs = qs.filter(is_published=True)
        return qs.order_by("sort_order", "-created_at")

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        FAQ.objects.filter(pk=instance.pk).update(view_count=F("view_count") + 1)
        instance.refresh_from_db()
        return Response(self.get_serializer(instance).data)

    def perform_create(self, serializer):
        obj = serializer.save(created_by=self.request.user)
        log_admin_action(
            self.request,
            action="FAQ_CREATED",
            entity_type="FAQ",
            entity_id=obj.id,
            description=f"Created FAQ '{obj.question[:80]}'.",
        )


class KnowledgeArticleViewSet(viewsets.ModelViewSet):
    serializer_class = KnowledgeArticleSerializer
    filterset_fields = ["category", "status"]
    search_fields = ["title", "summary", "body", "tags", "category__name"]
    ordering_fields = ["view_count", "created_at", "title"]

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [AllowAny()]
        return [IsAdminRole()]

    def get_queryset(self):
        qs = KnowledgeArticle.objects.select_related("category", "author").all()
        user = self.request.user
        if not (user.is_authenticated and getattr(user, "is_admin_role", False)):
            qs = qs.filter(status=KnowledgeArticle.Status.PUBLISHED)
        return qs.order_by("-created_at")

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        KnowledgeArticle.objects.filter(pk=instance.pk).update(
            view_count=F("view_count") + 1
        )
        instance.refresh_from_db()
        return Response(self.get_serializer(instance).data)

    def perform_create(self, serializer):
        obj = serializer.save(author=self.request.user)
        log_admin_action(
            self.request,
            action="ARTICLE_CREATED",
            entity_type="KnowledgeArticle",
            entity_id=obj.id,
            description=f"Created article '{obj.title}' ({obj.status}).",
        )


class PlatformSettingViewSet(viewsets.ModelViewSet):
    serializer_class = PlatformSettingSerializer
    lookup_field = "key"

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [AllowAny()]
        return [IsAdminRole()]

    def get_queryset(self):
        user = self.request.user
        if user.is_authenticated and getattr(user, "is_admin_role", False):
            return PlatformSetting.objects.all().order_by("key")
        return PlatformSetting.objects.filter(is_public=True).order_by("key")

    def perform_update(self, serializer):
        obj = serializer.save(updated_by=self.request.user)
        log_admin_action(
            self.request,
            action="SETTING_UPDATED",
            entity_type="PlatformSetting",
            entity_id=obj.id,
            description=f"Updated platform setting '{obj.key}'.",
        )


class AdminStatisticsView(views.APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        total_students = User.objects.filter(role=User.Role.STUDENT).count()
        active_students = User.objects.filter(
            role=User.Role.STUDENT, is_active=True
        ).count()
        total_services = Service.objects.count()
        active_services = Service.objects.filter(is_active=True).count()
        total_categories = ServiceCategory.objects.count()
        total_requests = ServiceRequest.objects.count()
        pending_requests = ServiceRequest.objects.filter(
            status=ServiceRequest.Status.PENDING
        ).count()
        total_announcements = Announcement.objects.count()
        published_announcements = Announcement.objects.filter(
            status=Announcement.Status.PUBLISHED
        ).count()
        total_faqs = FAQ.objects.count()
        total_articles = KnowledgeArticle.objects.count()

        by_status = list(
            ServiceRequest.objects.values("status")
            .annotate(count=Count("id"))
            .order_by("status")
        )
        by_category = list(
            ServiceRequest.objects.values("category__name")
            .annotate(count=Count("id"))
            .order_by("-count")[:8]
        )
        monthly = list(
            ServiceRequest.objects.annotate(month=TruncMonth("created_at"))
            .values("month")
            .annotate(count=Count("id"))
            .order_by("month")
        )
        monthly_formatted = [
            {
                "month": item["month"].strftime("%Y-%m") if item["month"] else "",
                "count": item["count"],
            }
            for item in monthly
        ]

        return Response(
            {
                "kpis": {
                    "total_students": total_students,
                    "active_students": active_students,
                    "total_services": total_services,
                    "active_services": active_services,
                    "total_categories": total_categories,
                    "total_requests": total_requests,
                    "pending_requests": pending_requests,
                    "total_announcements": total_announcements,
                    "published_announcements": published_announcements,
                    "total_faqs": total_faqs,
                    "total_articles": total_articles,
                },
                "requests_by_status": by_status,
                "requests_by_category": [
                    {"category": r["category__name"], "count": r["count"]}
                    for r in by_category
                ],
                "requests_by_month": monthly_formatted,
            },
            status=status.HTTP_200_OK,
        )

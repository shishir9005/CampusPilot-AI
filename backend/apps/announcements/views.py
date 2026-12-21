from django.db.models import Q
from django.utils import timezone
from rest_framework import viewsets
from rest_framework.permissions import AllowAny

from apps.accounts.models import log_admin_action
from apps.notifications.services import notify_all_students
from config.permissions import IsAdminRole

from .models import Announcement
from .serializers import AnnouncementSerializer


class AnnouncementViewSet(viewsets.ModelViewSet):
    serializer_class = AnnouncementSerializer
    filterset_fields = ["priority", "status", "is_pinned"]
    search_fields = ["title", "summary", "body"]
    ordering_fields = ["is_pinned", "publish_at", "created_at", "priority"]

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [AllowAny()]
        return [IsAdminRole()]

    def get_queryset(self):
        qs = Announcement.objects.select_related("author").all()
        user = self.request.user
        if not (user.is_authenticated and getattr(user, "is_admin_role", False)):
            now = timezone.now()
            qs = qs.filter(status=Announcement.Status.PUBLISHED).filter(
                Q(publish_at__isnull=True) | Q(publish_at__lte=now)
            )
        return qs.order_by("-is_pinned", "-publish_at", "-created_at")

    def _maybe_broadcast(self, obj, was_published=False):
        if (
            obj.status == Announcement.Status.PUBLISHED
            and obj.priority in (Announcement.Priority.IMPORTANT, Announcement.Priority.URGENT)
            and not was_published
        ):
            notify_all_students(
                title=f"{obj.priority}: {obj.title}",
                message=obj.summary or obj.body[:180],
                notification_type="ANNOUNCEMENT",
                link_url=f"/student/announcements/{obj.id}",
            )

    def perform_create(self, serializer):
        publish_at = serializer.validated_data.get("publish_at")
        if (
            serializer.validated_data.get("status") == Announcement.Status.PUBLISHED
            and publish_at is None
        ):
            publish_at = timezone.now()
        obj = serializer.save(author=self.request.user, publish_at=publish_at)
        self._maybe_broadcast(obj, was_published=False)
        log_admin_action(
            self.request,
            action="ANNOUNCEMENT_CREATED",
            entity_type="Announcement",
            entity_id=obj.id,
            description=f"Created announcement '{obj.title}' ({obj.status}, {obj.priority}).",
        )

    def perform_update(self, serializer):
        old_status = self.get_object().status
        obj = serializer.save()
        if obj.status == Announcement.Status.PUBLISHED and obj.publish_at is None:
            obj.publish_at = timezone.now()
            obj.save(update_fields=["publish_at"])
        self._maybe_broadcast(obj, was_published=(old_status == Announcement.Status.PUBLISHED))
        log_admin_action(
            self.request,
            action="ANNOUNCEMENT_UPDATED",
            entity_type="Announcement",
            entity_id=obj.id,
            description=f"Updated announcement '{obj.title}' ({obj.status}).",
        )

    def perform_destroy(self, instance):
        aid, title = instance.id, instance.title
        instance.delete()
        log_admin_action(
            self.request,
            action="ANNOUNCEMENT_DELETED",
            entity_type="Announcement",
            entity_id=aid,
            description=f"Deleted announcement '{title}'.",
        )

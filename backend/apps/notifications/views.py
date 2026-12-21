from django.db.models import Count, Max, Q
from django.utils import timezone
from rest_framework import status, views
from rest_framework.generics import ListAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.accounts.models import User
from config.permissions import IsAdminRole

from .models import Notification, SupportMessage
from .serializers import NotificationSerializer, SupportMessageSerializer
from .services import notify_admins, notify_user


def purge_expired_support_messages():
    """Permanently remove helpline messages older than 7 days."""
    now = timezone.now()
    SupportMessage.objects.filter(expires_at__lte=now).delete()
    return now


class NotificationListView(ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = NotificationSerializer

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Notification.objects.none()
        qs = Notification.objects.filter(recipient=self.request.user)
        unread_only = self.request.query_params.get("unread")
        if unread_only in ("true", "1"):
            qs = qs.filter(is_read=False)
        return qs.order_by("-created_at")


class NotificationUnreadCountView(views.APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        count = Notification.objects.filter(
            recipient=request.user, is_read=False
        ).count()
        return Response({"unread_count": count})


class NotificationMarkReadView(views.APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        notif = Notification.objects.filter(
            pk=pk, recipient=request.user
        ).first()
        if not notif:
            return Response(
                {"error": {"detail": "Notification not found."}},
                status=status.HTTP_404_NOT_FOUND,
            )
        notif.mark_read()
        return Response(NotificationSerializer(notif).data)


class NotificationMarkAllReadView(views.APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        updated = Notification.objects.filter(
            recipient=request.user, is_read=False
        ).update(is_read=True, read_at=timezone.now())
        return Response({"marked_read": updated})


class SupportChatStudentView(views.APIView):
    """Student instant-support helpline thread with strict 7-day retention."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        now = purge_expired_support_messages()
        qs = SupportMessage.objects.select_related("sender").filter(
            student=request.user, expires_at__gt=now
        ).order_by("created_at")
        if request.query_params.get("mark_read") == "1":
            qs.filter(is_from_staff=True, is_read=False).update(is_read=True)
        unread = SupportMessage.objects.filter(
            student=request.user, expires_at__gt=now, is_from_staff=True, is_read=False
        ).count()
        return Response(
            {
                "messages": SupportMessageSerializer(qs, many=True).data,
                "unread_count": unread,
                "retention_days": 7,
            }
        )

    def post(self, request):
        purge_expired_support_messages()
        body = str(request.data.get("body", "")).strip()
        if not body:
            return Response(
                {"error": {"body": ["Message text is required."]}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if len(body) > 2000:
            return Response(
                {"error": {"body": ["Message must be 2000 characters or fewer."]}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        msg = SupportMessage.objects.create(
            student=request.user,
            sender=request.user,
            is_from_staff=False,
            body=body,
            is_read=False,
        )
        notify_admins(
            title=f"Support Chat: {request.user.full_name or request.user.username}",
            message=body[:160],
            notification_type="SYSTEM",
            link_url=f"/admin/support-chat?student={request.user.id}",
        )
        return Response(SupportMessageSerializer(msg).data, status=status.HTTP_201_CREATED)


class SupportChatUnreadCountView(views.APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        now = purge_expired_support_messages()
        count = SupportMessage.objects.filter(
            student=request.user, expires_at__gt=now, is_from_staff=True, is_read=False
        ).count()
        return Response({"unread_count": count})


class AdminSupportThreadsView(views.APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        now = purge_expired_support_messages()
        threads = (
            SupportMessage.objects.filter(expires_at__gt=now)
            .values(
                "student_id",
                "student__username",
                "student__full_name",
                "student__email",
                "student__student_id",
                "student__avatar_url",
            )
            .annotate(
                last_message_at=Max("created_at"),
                unread_count=Count("id", filter=Q(is_from_staff=False, is_read=False)),
            )
            .order_by("-last_message_at")
        )
        result = []
        for t in threads:
            last_msg = (
                SupportMessage.objects.filter(student_id=t["student_id"], expires_at__gt=now)
                .order_by("-created_at")
                .values("body", "is_from_staff")
                .first()
            )
            item = dict(t)
            item["last_message_body"] = last_msg["body"] if last_msg else ""
            item["last_message_from_staff"] = bool(last_msg["is_from_staff"]) if last_msg else False
            result.append(item)
        return Response(result)


class AdminSupportThreadDetailView(views.APIView):
    permission_classes = [IsAdminRole]

    def get(self, request, student_id):
        now = purge_expired_support_messages()
        student = User.objects.filter(pk=student_id).first()
        if not student:
            return Response({"error": {"detail": "Student not found."}}, status=status.HTTP_404_NOT_FOUND)
        qs = SupportMessage.objects.select_related("sender").filter(
            student=student, expires_at__gt=now
        ).order_by("created_at")
        qs.filter(is_from_staff=False, is_read=False).update(is_read=True)
        return Response(
            {
                "student": {
                    "id": student.id,
                    "username": student.username,
                    "full_name": student.full_name,
                    "email": student.email,
                    "student_id": student.student_id or "",
                    "avatar_url": student.avatar_url or "",
                },
                "messages": SupportMessageSerializer(qs, many=True).data,
            }
        )

    def post(self, request, student_id):
        purge_expired_support_messages()
        student = User.objects.filter(pk=student_id).first()
        if not student:
            return Response({"error": {"detail": "Student not found."}}, status=status.HTTP_404_NOT_FOUND)
        body = str(request.data.get("body", "")).strip()
        if not body:
            return Response({"error": {"body": ["Reply text is required."]}}, status=status.HTTP_400_BAD_REQUEST)
        msg = SupportMessage.objects.create(
            student=student,
            sender=request.user,
            is_from_staff=True,
            body=body[:2000],
            is_read=False,
        )
        notify_user(
            recipient=student,
            title="New Reply from Instant Support",
            message=body[:160],
            notification_type="SYSTEM",
            link_url="/student/dashboard",
        )
        return Response(SupportMessageSerializer(msg).data, status=status.HTTP_201_CREATED)

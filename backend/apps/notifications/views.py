import os

from django.db.models import Count, Max, Q
from django.utils import timezone
from rest_framework import status, views
from rest_framework.generics import ListAPIView
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.accounts.models import User
from config.permissions import IsAdminRole

from .models import Notification, SupportMessage
from .serializers import NotificationSerializer, SupportMessageSerializer
from .services import notify_admins, notify_user

MAX_SUPPORT_FILE_BYTES = 15 * 1024 * 1024  # 15 MB
ALLOWED_IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
ALLOWED_FILE_EXTS = {".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".txt", ".csv", ".zip"}
ALLOWED_VOICE_EXTS = {".webm", ".mp4", ".m4a", ".ogg", ".wav", ".mp3"}


def _preview_for_message(msg_dict):
    if not msg_dict:
        return ""
    mtype = msg_dict.get("message_type") or "text"
    body = (msg_dict.get("body") or "").strip()
    if mtype == "image":
        return f"📷 {body or 'Photo'}"
    if mtype == "file":
        return f"📄 {msg_dict.get('attachment_name') or body or 'Document'}"
    if mtype == "voice":
        return "🎤 Voice message"
    if mtype == "sticker":
        return "✨ Sticker"
    if mtype == "call":
        return body or "Audio call"
    return body


def _create_support_message(request, *, student, sender, is_from_staff):
    """Validate and persist a rich-media support message (never crashes with 500)."""
    uploaded = request.FILES.get("attachment") or request.FILES.get("file")
    mtype = str(request.data.get("message_type", "")).strip().lower()
    body = str(request.data.get("body") or request.data.get("content") or "").strip()
    sticker_id = str(request.data.get("sticker_id") or "").strip()[:64]
    try:
        voice_duration = max(0, int(float(request.data.get("voice_duration") or 0)))
    except (ValueError, TypeError):
        voice_duration = 0

    if not mtype:
        if sticker_id:
            mtype = SupportMessage.MessageType.STICKER
        elif uploaded:
            ext = os.path.splitext(uploaded.name or "")[1].lower()
            if ext in ALLOWED_IMAGE_EXTS:
                mtype = SupportMessage.MessageType.IMAGE
            elif ext in ALLOWED_VOICE_EXTS:
                mtype = SupportMessage.MessageType.VOICE
            else:
                mtype = SupportMessage.MessageType.FILE
        else:
            mtype = SupportMessage.MessageType.TEXT

    if mtype not in {c[0] for c in SupportMessage.MessageType.choices}:
        return None, Response(
            {"error": {"message_type": [f"Invalid message_type '{mtype}'."]}},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if len(body) > 2000:
        return None, Response(
            {"error": {"body": ["Message must be 2000 characters or fewer."]}},
            status=status.HTTP_400_BAD_REQUEST,
        )

    att_name = ""
    att_size = 0
    mime_type = ""
    if mtype in (SupportMessage.MessageType.IMAGE, SupportMessage.MessageType.FILE, SupportMessage.MessageType.VOICE):
        if not uploaded:
            return None, Response(
                {"error": {"attachment": ["Attachment file is required for this message type."]}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if uploaded.size > MAX_SUPPORT_FILE_BYTES:
            return None, Response(
                {"error": {"attachment": ["File size must not exceed 15 MB."]}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        ext = os.path.splitext(uploaded.name or "")[1].lower()
        allowed = (
            ALLOWED_IMAGE_EXTS
            if mtype == SupportMessage.MessageType.IMAGE
            else ALLOWED_VOICE_EXTS
            if mtype == SupportMessage.MessageType.VOICE
            else (ALLOWED_FILE_EXTS | ALLOWED_IMAGE_EXTS)
        )
        if ext not in allowed:
            return None, Response(
                {"error": {"attachment": [f"Unsupported file extension '{ext}'. Allowed: {', '.join(sorted(allowed))}."]}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        att_name = (uploaded.name or "file")[:255]
        att_size = int(uploaded.size or 0)
        mime_type = str(getattr(uploaded, "content_type", "") or "")[:120]
    elif mtype == SupportMessage.MessageType.STICKER:
        if not sticker_id:
            return None, Response(
                {"error": {"sticker_id": ["sticker_id is required for sticker messages."]}},
                status=status.HTTP_400_BAD_REQUEST,
            )
    else:
        if not body:
            return None, Response(
                {"error": {"body": ["Message text is required."]}},
                status=status.HTTP_400_BAD_REQUEST,
            )

    msg = SupportMessage.objects.create(
        student=student,
        sender=sender,
        is_from_staff=is_from_staff,
        message_type=mtype,
        body=body,
        attachment=uploaded if uploaded else None,
        attachment_name=att_name,
        attachment_size=att_size,
        mime_type=mime_type,
        voice_duration=voice_duration,
        sticker_id=sticker_id,
        is_read=False,
    )
    return msg, None


def purge_expired_support_messages():
    """Permanently remove helpline messages older than 7 days AND their files on disk."""
    now = timezone.now()
    expired_qs = SupportMessage.objects.filter(expires_at__lte=now)
    for m in expired_qs.iterator():
        if m.attachment:
            try:
                m.attachment.delete(save=False)
            except OSError:
                pass
    expired_qs.delete()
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
    parser_classes = [MultiPartParser, FormParser, JSONParser]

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
        msg, err_resp = _create_support_message(
            request, student=request.user, sender=request.user, is_from_staff=False
        )
        if err_resp:
            return err_resp
        preview = _preview_for_message(
            {"message_type": msg.message_type, "body": msg.body, "attachment_name": msg.attachment_name}
        )
        notify_admins(
            title=f"Support Chat: {request.user.full_name or request.user.username}",
            message=preview[:160],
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
                .values("message_type", "body", "attachment_name", "is_from_staff")
                .first()
            )
            item = dict(t)
            item["last_message_body"] = _preview_for_message(last_msg)
            item["last_message_type"] = last_msg["message_type"] if last_msg else "text"
            item["last_message_from_staff"] = bool(last_msg["is_from_staff"]) if last_msg else False
            result.append(item)
        return Response(result)


class AdminSupportThreadDetailView(views.APIView):
    permission_classes = [IsAdminRole]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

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
        msg, err_resp = _create_support_message(
            request, student=student, sender=request.user, is_from_staff=True
        )
        if err_resp:
            return err_resp
        preview = _preview_for_message(
            {"message_type": msg.message_type, "body": msg.body, "attachment_name": msg.attachment_name}
        )
        notify_user(
            recipient=student,
            title="New Reply from Instant Support",
            message=preview[:160],
            notification_type="SYSTEM",
            link_url="/student/dashboard",
        )
        return Response(SupportMessageSerializer(msg).data, status=status.HTTP_201_CREATED)

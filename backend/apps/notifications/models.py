import os
import uuid
from datetime import timedelta

from django.conf import settings
from django.db import models
from django.utils import timezone


class Notification(models.Model):
    class Type(models.TextChoices):
        REQUEST_SUBMITTED = "REQUEST_SUBMITTED", "Request Submitted"
        REQUEST_UPDATED = "REQUEST_UPDATED", "Request Updated"
        REQUEST_COMMENT = "REQUEST_COMMENT", "Request Comment"
        ANNOUNCEMENT = "ANNOUNCEMENT", "Announcement"
        SYSTEM = "SYSTEM", "System"

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    title = models.CharField(max_length=200)
    message = models.TextField()
    notification_type = models.CharField(
        max_length=32, choices=Type.choices, default=Type.SYSTEM
    )
    link_url = models.CharField(max_length=300, blank=True, default="")
    is_read = models.BooleanField(default=False)
    read_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "notifications_notification"
        ordering = ["-created_at"]
        indexes = [
            models.Index(
                fields=["recipient", "is_read", "created_at"],
                name="idx_notification_rec_read",
            ),
        ]

    def mark_read(self):
        if not self.is_read:
            self.is_read = True
            self.read_at = timezone.now()
            self.save(update_fields=["is_read", "read_at"])

    def __str__(self):
        return f"[{self.notification_type}] {self.title} -> {self.recipient_id}"


def default_support_expiry():
    return timezone.now() + timedelta(days=7)


def support_attachment_path(instance, filename):
    ext = os.path.splitext(filename or "")[1].lower() or ".bin"
    return f"support_chat/student_{instance.student_id}/{uuid.uuid4().hex}{ext}"


class SupportMessage(models.Model):
    """Instant student support helpline message with strict 7-day retention."""

    class MessageType(models.TextChoices):
        TEXT = "text", "Text"
        IMAGE = "image", "Image"
        FILE = "file", "File"
        VOICE = "voice", "Voice"
        STICKER = "sticker", "Sticker"
        CALL = "call", "Call"

    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="support_thread_messages",
    )
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="sent_support_messages",
    )
    is_from_staff = models.BooleanField(default=False)
    message_type = models.CharField(
        max_length=16, choices=MessageType.choices, default=MessageType.TEXT
    )
    body = models.TextField(max_length=2000, blank=True, default="")
    attachment = models.FileField(
        upload_to=support_attachment_path, max_length=500, null=True, blank=True
    )
    attachment_name = models.CharField(max_length=255, blank=True, default="")
    attachment_size = models.PositiveIntegerField(default=0)
    mime_type = models.CharField(max_length=120, blank=True, default="")
    voice_duration = models.PositiveIntegerField(default=0)
    sticker_id = models.CharField(max_length=64, blank=True, default="")
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    expires_at = models.DateTimeField(default=default_support_expiry, db_index=True)

    class Meta:
        db_table = "notifications_support_message"
        ordering = ["created_at"]
        indexes = [
            models.Index(fields=["student", "expires_at", "created_at"], name="idx_supmsg_stu_exp_dt"),
            models.Index(fields=["student", "is_from_staff", "is_read"], name="idx_supmsg_stu_unread"),
        ]

    def __str__(self):
        role = "STAFF" if self.is_from_staff else "STUDENT"
        return f"[{role}/{self.message_type}] thread={self.student_id}: {(self.body or self.attachment_name or self.sticker_id)[:40]}"


class CallSession(models.Model):
    """WebRTC audio call signaling session backed by database polling."""

    class Status(models.TextChoices):
        RINGING = "ringing", "Ringing"
        ACCEPTED = "accepted", "Accepted"
        CONNECTED = "connected", "Connected"
        DECLINED = "declined", "Declined"
        MISSED = "missed", "Missed"
        BUSY = "busy", "Busy"
        ENDED = "ended", "Ended"

    ACTIVE_STATUSES = {Status.RINGING, Status.ACCEPTED, Status.CONNECTED}
    TERMINAL_STATUSES = {Status.DECLINED, Status.MISSED, Status.BUSY, Status.ENDED}

    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="student_calls",
    )
    caller = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="outgoing_calls",
    )
    callee = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="incoming_calls",
    )
    caller_is_staff = models.BooleanField(default=False)
    status = models.CharField(
        max_length=16, choices=Status.choices, default=Status.RINGING, db_index=True
    )
    sdp_offer = models.TextField(blank=True, default="")
    sdp_answer = models.TextField(blank=True, default="")
    duration_seconds = models.PositiveIntegerField(default=0)
    logged_to_chat = models.BooleanField(default=False)
    started_at = models.DateTimeField(auto_now_add=True, db_index=True)
    answered_at = models.DateTimeField(null=True, blank=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "notifications_call_session"
        ordering = ["-started_at"]
        indexes = [
            models.Index(fields=["student", "status"], name="idx_call_stu_status"),
            models.Index(fields=["status", "started_at"], name="idx_call_status_dt"),
        ]

    def __str__(self):
        return f"Call#{self.id} student={self.student_id} [{self.status}]"


class CallIceCandidate(models.Model):
    call = models.ForeignKey(
        CallSession, on_delete=models.CASCADE, related_name="ice_candidates"
    )
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE
    )
    candidate = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "notifications_call_ice"
        ordering = ["id"]

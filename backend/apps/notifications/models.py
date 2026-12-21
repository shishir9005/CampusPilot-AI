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


class SupportMessage(models.Model):
    """Instant student support helpline message with strict 7-day retention."""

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
    body = models.TextField(max_length=2000)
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
        return f"[{role}] thread={self.student_id}: {self.body[:40]}"

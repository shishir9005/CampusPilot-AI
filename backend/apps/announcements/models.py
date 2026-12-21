from django.conf import settings
from django.db import models


class Announcement(models.Model):
    class Priority(models.TextChoices):
        NORMAL = "NORMAL", "Normal"
        IMPORTANT = "IMPORTANT", "Important"
        URGENT = "URGENT", "Urgent"

    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        PUBLISHED = "PUBLISHED", "Published"

    title = models.CharField(max_length=200)
    summary = models.CharField(max_length=320, blank=True, default="")
    body = models.TextField()
    priority = models.CharField(
        max_length=16, choices=Priority.choices, default=Priority.NORMAL
    )
    status = models.CharField(
        max_length=16, choices=Status.choices, default=Status.DRAFT
    )
    is_pinned = models.BooleanField(default=False)
    publish_at = models.DateTimeField(null=True, blank=True)
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="announcements",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "announcements_announcement"
        ordering = ["-is_pinned", "-publish_at", "-created_at"]
        indexes = [
            models.Index(
                fields=["status", "is_pinned", "publish_at"],
                name="idx_announcement_stat_pin",
            ),
            models.Index(fields=["priority"], name="idx_announcement_priority"),
        ]

    def __str__(self):
        return f"[{self.priority}] {self.title}"

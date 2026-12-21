import uuid

from django.conf import settings
from django.db import models

from apps.services.models import Service, ServiceCategory


def generate_reference_code():
    return f"ISSP-{uuid.uuid4().hex[:8].upper()}"


def attachment_upload_path(instance, filename):
    return f"requests/{instance.request_id}/{uuid.uuid4().hex[:10]}_{filename}"


class ServiceRequest(models.Model):
    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        UNDER_REVIEW = "UNDER_REVIEW", "Under Review"
        APPROVED = "APPROVED", "Approved"
        REJECTED = "REJECTED", "Rejected"
        COMPLETED = "COMPLETED", "Completed"

    class Priority(models.TextChoices):
        LOW = "LOW", "Low"
        NORMAL = "NORMAL", "Normal"
        HIGH = "HIGH", "High"
        URGENT = "URGENT", "Urgent"

    reference_code = models.CharField(
        max_length=32, unique=True, default=generate_reference_code
    )
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="service_requests",
    )
    service = models.ForeignKey(
        Service,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="requests",
    )
    category = models.ForeignKey(
        ServiceCategory,
        on_delete=models.RESTRICT,
        related_name="requests",
    )
    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="assigned_requests",
    )
    subject = models.CharField(max_length=180)
    description = models.TextField()
    priority = models.CharField(
        max_length=16, choices=Priority.choices, default=Priority.NORMAL
    )
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.PENDING
    )
    admin_remarks = models.TextField(blank=True, default="")
    submitted_via = models.CharField(max_length=20, default="PORTAL")
    idempotency_key = models.CharField(max_length=100, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "requests_service_request"
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["student", "idempotency_key"],
                condition=models.Q(idempotency_key__isnull=False),
                name="uq_request_student_idempotency",
            )
        ]
        indexes = [
            models.Index(fields=["student", "status"], name="idx_req_student_status"),
            models.Index(fields=["status", "created_at"], name="idx_req_status_created"),
            models.Index(fields=["category"], name="idx_req_category"),
        ]

    def __str__(self):
        return f"{self.reference_code} · {self.subject}"


class RequestAttachment(models.Model):
    request = models.ForeignKey(
        ServiceRequest,
        on_delete=models.CASCADE,
        related_name="attachments",
    )
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
    )
    file = models.FileField(upload_to=attachment_upload_path, max_length=500)
    original_name = models.CharField(max_length=255)
    file_size = models.PositiveIntegerField(default=0)
    content_type = models.CharField(max_length=120, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "requests_attachment"
        ordering = ["-created_at"]

    def __str__(self):
        return self.original_name


class RequestStatusLog(models.Model):
    request = models.ForeignKey(
        ServiceRequest,
        on_delete=models.CASCADE,
        related_name="status_logs",
    )
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
    )
    from_status = models.CharField(max_length=20, blank=True, default="")
    to_status = models.CharField(max_length=20)
    remark = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "requests_status_log"
        ordering = ["created_at"]

    def __str__(self):
        return f"{self.request_id}: {self.from_status} -> {self.to_status}"


class RequestComment(models.Model):
    request = models.ForeignKey(
        ServiceRequest,
        on_delete=models.CASCADE,
        related_name="comments",
    )
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
    )
    body = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "requests_comment"
        ordering = ["created_at"]

    def __str__(self):
        return f"Comment #{self.id} on request {self.request_id}"

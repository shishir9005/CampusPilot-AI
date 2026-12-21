from rest_framework import serializers

from apps.accounts.models import User

from .models import (
    RequestAttachment,
    RequestComment,
    RequestStatusLog,
    ServiceRequest,
)

ALLOWED_UPLOAD_EXTENSIONS = (".pdf", ".png", ".jpg", ".jpeg", ".webp", ".doc", ".docx", ".txt")
MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB


class RequestAttachmentSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = RequestAttachment
        fields = [
            "id",
            "original_name",
            "file_size",
            "content_type",
            "file_url",
            "created_at",
        ]
        read_only_fields = fields

    def get_file_url(self, obj) -> str:
        request = self.context.get("request")
        if obj.file and hasattr(obj.file, "url"):
            return request.build_absolute_uri(obj.file.url) if request else obj.file.url
        return ""


class RequestStatusLogSerializer(serializers.ModelSerializer):
    changed_by_name = serializers.SerializerMethodField()

    class Meta:
        model = RequestStatusLog
        fields = [
            "id",
            "from_status",
            "to_status",
            "remark",
            "changed_by",
            "changed_by_name",
            "created_at",
        ]
        read_only_fields = fields

    def get_changed_by_name(self, obj) -> str:
        if not obj.changed_by:
            return "System"
        return obj.changed_by.full_name or obj.changed_by.username


class RequestCommentSerializer(serializers.ModelSerializer):
    author_name = serializers.SerializerMethodField()
    author_role = serializers.CharField(source="author.role", read_only=True, default="SYSTEM")

    class Meta:
        model = RequestComment
        fields = [
            "id",
            "body",
            "author",
            "author_name",
            "author_role",
            "created_at",
        ]
        read_only_fields = ["id", "author", "author_name", "author_role", "created_at"]

    def get_author_name(self, obj) -> str:
        if not obj.author:
            return "Deleted User"
        return obj.author.full_name or obj.author.username


class ServiceRequestListSerializer(serializers.ModelSerializer):
    student_name = serializers.SerializerMethodField()
    student_email = serializers.EmailField(source="student.email", read_only=True)
    student_university = serializers.CharField(source="student.university", read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)
    service_title = serializers.CharField(source="service.title", read_only=True, default="")
    assigned_to_name = serializers.SerializerMethodField()
    attachment_count = serializers.IntegerField(source="attachments.count", read_only=True)

    class Meta:
        model = ServiceRequest
        fields = [
            "id",
            "reference_code",
            "student",
            "student_name",
            "student_email",
            "student_university",
            "service",
            "service_title",
            "category",
            "category_name",
            "assigned_to",
            "assigned_to_name",
            "subject",
            "priority",
            "status",
            "admin_remarks",
            "attachment_count",
            "created_at",
            "updated_at",
        ]

    def get_student_name(self, obj) -> str:
        return obj.student.full_name or obj.student.username

    def get_assigned_to_name(self, obj) -> str:
        if not obj.assigned_to:
            return ""
        return obj.assigned_to.full_name or obj.assigned_to.username


class ServiceRequestDetailSerializer(ServiceRequestListSerializer):
    attachments = RequestAttachmentSerializer(many=True, read_only=True)
    status_logs = RequestStatusLogSerializer(many=True, read_only=True)
    comments = RequestCommentSerializer(many=True, read_only=True)

    class Meta(ServiceRequestListSerializer.Meta):
        fields = ServiceRequestListSerializer.Meta.fields + [
            "description",
            "submitted_via",
            "attachments",
            "status_logs",
            "comments",
        ]


class ServiceRequestCreateSerializer(serializers.ModelSerializer):
    file = serializers.FileField(write_only=True, required=False, allow_null=True)

    class Meta:
        model = ServiceRequest
        fields = [
            "service",
            "category",
            "subject",
            "description",
            "priority",
            "idempotency_key",
            "file",
        ]

    def validate_file(self, value):
        if not value:
            return value
        name = value.name.lower()
        if not any(name.endswith(ext) for ext in ALLOWED_UPLOAD_EXTENSIONS):
            raise serializers.ValidationError(
                f"Unsupported file type. Allowed: {', '.join(ALLOWED_UPLOAD_EXTENSIONS)}"
            )
        if value.size > MAX_UPLOAD_BYTES:
            raise serializers.ValidationError("File size must not exceed 10 MB.")
        return value

    def validate(self, attrs):
        service = attrs.get("service")
        category = attrs.get("category")
        if service and not category:
            attrs["category"] = service.category
        if not attrs.get("category"):
            raise serializers.ValidationError({"category": "Category is required."})
        return attrs


class ServiceRequestStudentUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceRequest
        fields = ["subject", "description", "priority"]


class ServiceRequestAdminUpdateSerializer(serializers.ModelSerializer):
    remark = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = ServiceRequest
        fields = ["status", "priority", "assigned_to", "admin_remarks", "remark"]

    def validate_assigned_to(self, value):
        if value is not None and not (value.role == User.Role.ADMIN or value.is_staff):
            raise serializers.ValidationError("Requests can only be assigned to administrators.")
        return value

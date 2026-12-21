import csv

from django.db import transaction
from django.db.models import Q
from django.http import HttpResponse
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.accounts.models import log_admin_action
from apps.notifications.services import notify_admins, notify_user
from config.permissions import IsAdminRole

from .models import (
    RequestAttachment,
    RequestComment,
    RequestStatusLog,
    ServiceRequest,
)
from .serializers import (
    ALLOWED_UPLOAD_EXTENSIONS,
    MAX_UPLOAD_BYTES,
    RequestAttachmentSerializer,
    RequestCommentSerializer,
    ServiceRequestAdminUpdateSerializer,
    ServiceRequestCreateSerializer,
    ServiceRequestDetailSerializer,
    ServiceRequestListSerializer,
    ServiceRequestStudentUpdateSerializer,
)


class ServiceRequestViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    filterset_fields = ["status", "priority", "category"]
    search_fields = ["reference_code", "subject", "description", "student__username", "student__full_name"]
    ordering_fields = ["created_at", "updated_at", "status", "priority"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return ServiceRequest.objects.none()
        user = self.request.user
        qs = ServiceRequest.objects.select_related(
            "student", "category", "service", "assigned_to"
        ).prefetch_related("attachments", "status_logs__changed_by", "comments__author")

        if not getattr(user, "is_admin_role", False):
            # Strict student ownership isolation (returns 404 for another student's ID)
            qs = qs.filter(student=user)
        return qs.order_by("-created_at")

    def get_serializer_class(self):
        if self.action == "list":
            return ServiceRequestListSerializer
        if self.action == "create":
            return ServiceRequestCreateSerializer
        if self.action in ("update", "partial_update"):
            if getattr(self.request.user, "is_admin_role", False):
                return ServiceRequestAdminUpdateSerializer
            return ServiceRequestStudentUpdateSerializer
        return ServiceRequestDetailSerializer

    def create(self, request, *args, **kwargs):
        if getattr(request.user, "is_admin_role", False):
            return Response(
                {"error": {"detail": "Administrators cannot submit student service requests."}},
                status=status.HTTP_403_FORBIDDEN,
            )

        idempotency_key = request.data.get("idempotency_key")
        if idempotency_key:
            existing = ServiceRequest.objects.filter(
                student=request.user, idempotency_key=idempotency_key
            ).first()
            if existing:
                return Response(
                    ServiceRequestDetailSerializer(
                        existing, context={"request": request}
                    ).data,
                    status=status.HTTP_200_OK,
                )

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        uploaded_file = serializer.validated_data.pop("file", None)

        with transaction.atomic():
            req_obj = serializer.save(
                student=request.user,
                status=ServiceRequest.Status.PENDING,
                submitted_via="PORTAL",
            )

            if uploaded_file:
                RequestAttachment.objects.create(
                    request=req_obj,
                    uploaded_by=request.user,
                    file=uploaded_file,
                    original_name=uploaded_file.name,
                    file_size=uploaded_file.size,
                    content_type=getattr(uploaded_file, "content_type", ""),
                )

            RequestStatusLog.objects.create(
                request=req_obj,
                changed_by=request.user,
                from_status="",
                to_status=ServiceRequest.Status.PENDING,
                remark="Request submitted by student.",
            )

            # Event-driven notifications
            notify_user(
                recipient=request.user,
                title=f"Request Received ({req_obj.reference_code})",
                message=f"Your request '{req_obj.subject}' has been submitted and is pending review.",
                notification_type="REQUEST_SUBMITTED",
                link_url=f"/student/requests/{req_obj.id}",
            )
            notify_admins(
                title=f"New Request: {req_obj.reference_code}",
                message=f"{request.user.full_name or request.user.username} submitted '{req_obj.subject}'.",
                notification_type="REQUEST_SUBMITTED",
                link_url=f"/admin/requests/{req_obj.id}",
            )

        return Response(
            ServiceRequestDetailSerializer(req_obj, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        is_admin = getattr(request.user, "is_admin_role", False)

        if not is_admin and instance.status != ServiceRequest.Status.PENDING:
            raise PermissionDenied("Students can only edit requests while status is PENDING.")

        old_status = instance.status
        old_remarks = instance.admin_remarks
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)

        remark_note = serializer.validated_data.pop("remark", "")
        updated = serializer.save()

        if is_admin and (updated.status != old_status or remark_note or updated.admin_remarks != old_remarks):
            log_text = remark_note or updated.admin_remarks or f"Status changed from {old_status} to {updated.status}."
            RequestStatusLog.objects.create(
                request=updated,
                changed_by=request.user,
                from_status=old_status,
                to_status=updated.status,
                remark=log_text,
            )
            notify_user(
                recipient=updated.student,
                title=f"Update on {updated.reference_code}: {updated.status}",
                message=log_text,
                notification_type="REQUEST_UPDATED",
                link_url=f"/student/requests/{updated.id}",
            )
            log_admin_action(
                request,
                action="REQUEST_UPDATED",
                entity_type="ServiceRequest",
                entity_id=updated.id,
                description=f"{updated.reference_code}: {old_status} -> {updated.status}. {log_text}",
                metadata={"from_status": old_status, "to_status": updated.status},
            )

        updated = self.get_queryset().get(pk=updated.pk)
        return Response(
            ServiceRequestDetailSerializer(updated, context={"request": request}).data
        )

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        is_admin = getattr(request.user, "is_admin_role", False)
        if not is_admin and instance.status != ServiceRequest.Status.PENDING:
            raise PermissionDenied("Students can only delete requests while status is PENDING.")
        ref = instance.reference_code
        rid = instance.id
        instance.delete()
        if is_admin:
            log_admin_action(
                request,
                action="REQUEST_DELETED",
                entity_type="ServiceRequest",
                entity_id=rid,
                description=f"Deleted request {ref}.",
            )
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["post"], url_path="attachments", parser_classes=[MultiPartParser, FormParser])
    def upload_attachment(self, request, pk=None):
        req_obj = self.get_object()
        uploaded = request.FILES.get("file")
        if not uploaded:
            return Response(
                {"error": {"file": ["Please attach a file."]}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not any(uploaded.name.lower().endswith(ext) for ext in ALLOWED_UPLOAD_EXTENSIONS):
            return Response(
                {"error": {"file": [f"Allowed types: {', '.join(ALLOWED_UPLOAD_EXTENSIONS)}"]}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if uploaded.size > MAX_UPLOAD_BYTES:
            return Response(
                {"error": {"file": ["File must be 10 MB or smaller."]}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        att = RequestAttachment.objects.create(
            request=req_obj,
            uploaded_by=request.user,
            file=uploaded,
            original_name=uploaded.name,
            file_size=uploaded.size,
            content_type=getattr(uploaded, "content_type", ""),
        )
        return Response(
            RequestAttachmentSerializer(att, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=["post"], url_path="comments")
    def add_comment(self, request, pk=None):
        req_obj = self.get_object()
        serializer = RequestCommentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        comment = RequestComment.objects.create(
            request=req_obj,
            author=request.user,
            body=serializer.validated_data["body"],
        )
        if getattr(request.user, "is_admin_role", False):
            notify_user(
                recipient=req_obj.student,
                title=f"New Reply on {req_obj.reference_code}",
                message=comment.body[:180],
                notification_type="REQUEST_COMMENT",
                link_url=f"/student/requests/{req_obj.id}",
            )
        else:
            notify_admins(
                title=f"Student Reply on {req_obj.reference_code}",
                message=comment.body[:180],
                notification_type="REQUEST_COMMENT",
                link_url=f"/admin/requests/{req_obj.id}",
            )
        return Response(RequestCommentSerializer(comment).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["get"], url_path="export-csv", permission_classes=[IsAdminRole])
    def export_csv(self, request):
        def _safe_csv(val):
            s = str(val or "")
            if s and s[0] in ("=", "+", "-", "@", "\t", "\r"):
                return f"'{s}"
            return s

        qs = self.filter_queryset(self.get_queryset())
        response = HttpResponse(content_type="text/csv; charset=utf-8")
        response["Content-Disposition"] = 'attachment; filename="service_requests_export.csv"'
        writer = csv.writer(response)
        writer.writerow(
            ["Reference", "Student", "Email", "Category", "Subject", "Priority", "Status", "Created At", "Updated At"]
        )
        for item in qs:
            writer.writerow([
                _safe_csv(item.reference_code),
                _safe_csv(item.student.full_name or item.student.username),
                _safe_csv(item.student.email),
                _safe_csv(item.category.name),
                _safe_csv(item.subject),
                _safe_csv(item.priority),
                _safe_csv(item.status),
                item.created_at.isoformat(),
                item.updated_at.isoformat(),
            ])
        return response

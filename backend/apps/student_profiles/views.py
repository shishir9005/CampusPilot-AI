from django.db import transaction
from django.db.models import Q
from django.http import FileResponse
from rest_framework import status, views
from rest_framework.exceptions import PermissionDenied
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.accounts.models import User, log_admin_action
from apps.notifications.services import notify_user
from config.permissions import IsAdminRole

from .models import (
    AcademicInformation,
    AccommodationInformation,
    DocumentVerification,
    EmergencyContact,
    InsuranceInformation,
    PassportInformation,
    ProfileChangeLog,
    StudentAddress,
    StudentDocument,
    StudentProfile,
    VisaInformation,
)
from .serializers import (
    AcademicInformationSerializer,
    AccommodationInformationSerializer,
    EmergencyContactSerializer,
    InsuranceInformationSerializer,
    PassportInformationSerializer,
    ProfileChangeLogSerializer,
    StudentAddressSerializer,
    StudentDocumentSerializer,
    StudentProfileSerializer,
    VisaInformationSerializer,
    user_can_view_unmasked,
)
from .services import (
    compute_profile_completion,
    generate_expiration_reminders,
    log_profile_change,
)
from .validators import validate_uploaded_file

INSTITUTION_LOCKED_FIELDS = ("university_name", "university_student_id", "academic_status", "enrollment_year")


def _build_full_profile_payload(user, request, reveal_sensitive=False):
    profile, _ = StudentProfile.objects.get_or_create(
        user=user,
        defaults={
            "full_legal_name": user.full_name or "",
            "nationality": user.nationality or "",
            "primary_phone": user.phone or "",
        },
    )
    passport, _ = PassportInformation.objects.get_or_create(user=user)
    visa, _ = VisaInformation.objects.get_or_create(user=user)
    present_addr = StudentAddress.objects.filter(
        user=user, address_type=StudentAddress.AddressType.PRESENT_CHINA
    ).first()
    perm_addr = StudentAddress.objects.filter(
        user=user, address_type=StudentAddress.AddressType.PERMANENT_HOME
    ).first()
    contacts = EmergencyContact.objects.filter(user=user)
    academic, _ = AcademicInformation.objects.get_or_create(
        user=user,
        defaults={
            "university_name": user.university or "",
            "university_student_id": user.student_id or "",
        },
    )
    accommodation, _ = AccommodationInformation.objects.get_or_create(user=user)
    insurance, _ = InsuranceInformation.objects.get_or_create(user=user)

    ctx = {"request": request, "reveal_sensitive": reveal_sensitive}
    can_sensitive = user_can_view_unmasked(request.user, user)
    docs_qs = StudentDocument.objects.filter(user=user, is_current=True).prefetch_related("verifications__reviewer")
    if not can_sensitive:
        docs_qs = docs_qs.exclude(category__in=StudentDocument.SENSITIVE_CATEGORIES)

    logs = ProfileChangeLog.objects.filter(user=user).select_related("changed_by")[:25]

    return {
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role,
            "is_active": user.is_active,
        },
        "can_view_sensitive": can_sensitive,
        "personal": StudentProfileSerializer(profile, context=ctx).data,
        "passport": PassportInformationSerializer(passport, context=ctx).data,
        "visa": VisaInformationSerializer(visa, context=ctx).data,
        "addresses": {
            "PRESENT_CHINA": StudentAddressSerializer(present_addr).data if present_addr else None,
            "PERMANENT_HOME": StudentAddressSerializer(perm_addr).data if perm_addr else None,
        },
        "emergency_contacts": EmergencyContactSerializer(contacts, many=True).data,
        "academic": AcademicInformationSerializer(academic).data,
        "accommodation": AccommodationInformationSerializer(accommodation).data,
        "insurance": InsuranceInformationSerializer(insurance).data,
        "documents": StudentDocumentSerializer(docs_qs, many=True).data,
        "completion": compute_profile_completion(user),
        "change_logs": ProfileChangeLogSerializer(logs, many=True).data,
    }


class StudentProfileMeView(views.APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        reveal = request.query_params.get("reveal") == "true"
        return Response(_build_full_profile_payload(request.user, request, reveal_sensitive=reveal))


class StudentProfileSectionUpdateView(views.APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, section):
        user = request.user
        data = request.data

        if section == "personal":
            obj, _ = StudentProfile.objects.get_or_create(user=user)
            ser = StudentProfileSerializer(obj, data=data, partial=True, context={"request": request})
            ser.is_valid(raise_exception=True)
            ser.save()
            # Keep core User summary synced
            sync_fields = []
            if "full_legal_name" in ser.validated_data and ser.validated_data["full_legal_name"]:
                user.full_name = ser.validated_data["full_legal_name"][:150]
                sync_fields.append("full_name")
            if "nationality" in ser.validated_data:
                user.nationality = ser.validated_data["nationality"][:100]
                sync_fields.append("nationality")
            if "primary_phone" in ser.validated_data:
                user.phone = ser.validated_data["primary_phone"][:40]
                sync_fields.append("phone")
            if sync_fields:
                user.save(update_fields=sync_fields)
            log_profile_change(user, user, "personal", "Updated personal information.", list(ser.validated_data.keys()))
            return Response(ser.data)

        if section == "passport":
            obj, _ = PassportInformation.objects.get_or_create(user=user)
            payload = dict(data)
            # Ignore masked placeholder if student didn't alter passport number
            if isinstance(payload.get("passport_number"), str) and "*" in payload["passport_number"]:
                payload.pop("passport_number", None)
            ser = PassportInformationSerializer(obj, data=payload, partial=True, context={"request": request, "reveal_sensitive": True})
            ser.is_valid(raise_exception=True)
            ser.save()
            log_profile_change(user, user, "passport", "Updated passport information.", list(ser.validated_data.keys()))
            log_admin_action(request, "PASSPORT_UPDATED", "PassportInformation", obj.id, f"User {user.username} updated passport metadata.")
            return Response(ser.data)

        if section == "visa":
            obj, _ = VisaInformation.objects.get_or_create(user=user)
            payload = dict(data)
            for sensitive_key in ("visa_number", "residence_permit_number"):
                if isinstance(payload.get(sensitive_key), str) and "*" in payload[sensitive_key]:
                    payload.pop(sensitive_key, None)
            ser = VisaInformationSerializer(obj, data=payload, partial=True, context={"request": request, "reveal_sensitive": True})
            ser.is_valid(raise_exception=True)
            ser.save()
            log_profile_change(user, user, "visa", "Updated visa & residence information.", list(ser.validated_data.keys()))
            return Response(ser.data)

        if section in ("present-address", "permanent-address"):
            addr_type = (
                StudentAddress.AddressType.PRESENT_CHINA
                if section == "present-address"
                else StudentAddress.AddressType.PERMANENT_HOME
            )
            obj, _ = StudentAddress.objects.get_or_create(user=user, address_type=addr_type)
            payload = dict(data)
            payload["address_type"] = addr_type
            ser = StudentAddressSerializer(obj, data=payload, partial=True)
            ser.is_valid(raise_exception=True)
            ser.save()
            log_profile_change(user, user, section, f"Updated {addr_type.replace('_', ' ').title()}.", list(ser.validated_data.keys()))
            return Response(ser.data)

        if section == "academic":
            obj, _ = AcademicInformation.objects.get_or_create(user=user)
            payload = dict(data)
            if obj.is_verified and not getattr(user, "is_admin_role", False):
                for locked in INSTITUTION_LOCKED_FIELDS:
                    payload.pop(locked, None)
            ser = AcademicInformationSerializer(obj, data=payload, partial=True)
            ser.is_valid(raise_exception=True)
            ser.save()
            log_profile_change(user, user, "academic", "Updated academic information.", list(ser.validated_data.keys()))
            return Response(ser.data)

        if section == "accommodation":
            obj, _ = AccommodationInformation.objects.get_or_create(user=user)
            ser = AccommodationInformationSerializer(obj, data=data, partial=True)
            ser.is_valid(raise_exception=True)
            ser.save()
            log_profile_change(user, user, "accommodation", "Updated arrival & accommodation info.", list(ser.validated_data.keys()))
            return Response(ser.data)

        if section == "insurance":
            obj, _ = InsuranceInformation.objects.get_or_create(user=user)
            ser = InsuranceInformationSerializer(obj, data=data, partial=True)
            ser.is_valid(raise_exception=True)
            ser.save()
            log_profile_change(user, user, "insurance", "Updated insurance details.", list(ser.validated_data.keys()))
            return Response(ser.data)

        return Response({"error": {"detail": f"Unknown profile section '{section}'."}}, status=status.HTTP_404_NOT_FOUND)


class ProfilePhotoUploadView(views.APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        photo = request.FILES.get("photo") or request.FILES.get("file")
        detected_mime, _ = validate_uploaded_file(photo, photo_only=True)
        profile, _ = StudentProfile.objects.get_or_create(user=request.user)
        if profile.profile_photo:
            profile.profile_photo.delete(save=False)
        profile.profile_photo = photo
        profile.save(update_fields=["profile_photo", "updated_at"])
        # Store authenticated endpoint path on User.avatar_url so navbar/cards render it everywhere
        request.user.avatar_url = f"/api/v1/student-profile/photo/{request.user.id}/?v={int(profile.updated_at.timestamp())}"
        request.user.save(update_fields=["avatar_url"])
        log_profile_change(request.user, request.user, "photo", "Updated profile picture.", ["profile_photo"])
        return Response(
            {
                "has_profile_photo": True,
                "photo_endpoint": request.user.avatar_url,
                "content_type": detected_mime,
            },
            status=status.HTTP_200_OK,
        )

    def delete(self, request):
        profile, _ = StudentProfile.objects.get_or_create(user=request.user)
        if profile.profile_photo:
            profile.profile_photo.delete(save=False)
            profile.profile_photo = None
            profile.save(update_fields=["profile_photo", "updated_at"])
        request.user.avatar_url = ""
        request.user.save(update_fields=["avatar_url"])
        log_profile_change(request.user, request.user, "photo", "Removed profile picture.", ["profile_photo"])
        return Response(status=status.HTTP_204_NO_CONTENT)


class ProfilePhotoServeView(views.APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, user_id):
        target = User.objects.filter(pk=user_id).first()
        if not target:
            return Response(status=status.HTTP_404_NOT_FOUND)
        if request.user.pk != target.pk and not getattr(request.user, "is_admin_role", False):
            raise PermissionDenied("Not authorized to view this profile photo.")
        profile = StudentProfile.objects.filter(user=target).first()
        if not profile or not profile.profile_photo:
            return Response(status=status.HTTP_404_NOT_FOUND)
        return FileResponse(profile.profile_photo.open("rb"))


class EmergencyContactListCreateView(views.APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = EmergencyContact.objects.filter(user=request.user)
        return Response(EmergencyContactSerializer(qs, many=True).data)

    def post(self, request):
        ser = EmergencyContactSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        with transaction.atomic():
            if ser.validated_data.get("is_primary"):
                EmergencyContact.objects.filter(user=request.user, is_primary=True).update(is_primary=False)
            contact = ser.save(user=request.user)
            log_profile_change(request.user, request.user, "emergency", f"Added emergency contact '{contact.full_name}'.")
        return Response(EmergencyContactSerializer(contact).data, status=status.HTTP_201_CREATED)


class EmergencyContactDetailView(views.APIView):
    permission_classes = [IsAuthenticated]

    def _get(self, request, pk):
        return EmergencyContact.objects.filter(pk=pk, user=request.user).first()

    def patch(self, request, pk):
        obj = self._get(request, pk)
        if not obj:
            return Response({"error": {"detail": "Emergency contact not found."}}, status=status.HTTP_404_NOT_FOUND)
        ser = EmergencyContactSerializer(obj, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        with transaction.atomic():
            if ser.validated_data.get("is_primary"):
                EmergencyContact.objects.filter(user=request.user, is_primary=True).exclude(pk=obj.pk).update(is_primary=False)
            ser.save()
        log_profile_change(request.user, request.user, "emergency", f"Updated emergency contact '{obj.full_name}'.")
        return Response(ser.data)

    def delete(self, request, pk):
        obj = self._get(request, pk)
        if not obj:
            return Response({"error": {"detail": "Emergency contact not found."}}, status=status.HTTP_404_NOT_FOUND)
        name = obj.full_name
        obj.delete()
        log_profile_change(request.user, request.user, "emergency", f"Deleted emergency contact '{name}'.")
        return Response(status=status.HTTP_204_NO_CONTENT)


class StudentDocumentListUploadView(views.APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        qs = StudentDocument.objects.filter(user=request.user, is_current=True).prefetch_related("verifications__reviewer")
        return Response(StudentDocumentSerializer(qs, many=True).data)

    def post(self, request):
        uploaded = request.FILES.get("file")
        category = str(request.data.get("category", "")).upper().strip()
        valid_cats = {c[0] for c in StudentDocument.Category.choices}
        if category not in valid_cats:
            return Response(
                {"error": {"category": [f"Invalid category. Choose one of: {', '.join(sorted(valid_cats))}."]}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        photo_only = category == StudentDocument.Category.PROFILE_PHOTO
        detected_mime, checksum = validate_uploaded_file(uploaded, photo_only=photo_only)
        expiration_date = request.data.get("expiration_date") or None
        title = str(request.data.get("title", "")).strip()[:180]

        with transaction.atomic():
            # Mark previous current document in same category (except OTHER) as superseded
            if category != StudentDocument.Category.OTHER:
                StudentDocument.objects.filter(
                    user=request.user, category=category, is_current=True
                ).update(is_current=False)

            doc = StudentDocument.objects.create(
                user=request.user,
                category=category,
                title=title or category.replace("_", " ").title(),
                file=uploaded,
                original_name=uploaded.name[:255],
                file_size=uploaded.size,
                content_type=detected_mime,
                checksum_sha256=checksum,
                status=StudentDocument.Status.PENDING_VERIFICATION,
                expiration_date=expiration_date,
                is_current=True,
            )
            log_profile_change(
                request.user,
                request.user,
                "documents",
                f"Uploaded {category} document '{doc.original_name}'.",
                [category],
            )
        return Response(StudentDocumentSerializer(doc).data, status=status.HTTP_201_CREATED)


class StudentDocumentDeleteView(views.APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk):
        doc = StudentDocument.objects.filter(pk=pk, user=request.user).first()
        if not doc:
            return Response({"error": {"detail": "Document not found."}}, status=status.HTTP_404_NOT_FOUND)
        if doc.status == StudentDocument.Status.VERIFIED:
            return Response(
                {"error": {"detail": "Verified documents cannot be deleted by students. Upload a replacement instead."}},
                status=status.HTTP_403_FORBIDDEN,
            )
        name = doc.original_name
        cat = doc.category
        doc.file.delete(save=False)
        doc.delete()
        log_profile_change(request.user, request.user, "documents", f"Deleted {cat} document '{name}'.")
        return Response(status=status.HTTP_204_NO_CONTENT)


class StudentDocumentDownloadView(views.APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        doc = StudentDocument.objects.select_related("user").filter(pk=pk).first()
        if not doc:
            return Response({"error": {"detail": "Document not found."}}, status=status.HTTP_404_NOT_FOUND)

        is_owner = request.user.pk == doc.user_id
        is_admin = getattr(request.user, "is_admin_role", False)
        if not is_owner and not is_admin:
            return Response({"error": {"detail": "Document not found."}}, status=status.HTTP_404_NOT_FOUND)

        if not is_owner and doc.is_sensitive and not user_can_view_unmasked(request.user, doc.user):
            raise PermissionDenied("Sensitive identity document access requires authorized privileges.")

        if is_admin and not is_owner:
            log_admin_action(
                request,
                action="SENSITIVE_DOC_ACCESSED" if doc.is_sensitive else "DOC_ACCESSED",
                entity_type="StudentDocument",
                entity_id=doc.id,
                description=f"Accessed {doc.category} document for student {doc.user.username}.",
            )

        as_attachment = request.query_params.get("download") == "1"
        resp = FileResponse(
            doc.file.open("rb"),
            content_type=doc.content_type or "application/octet-stream",
            as_attachment=as_attachment,
            filename=doc.original_name,
        )
        resp["X-Content-Type-Options"] = "nosniff"
        resp["Cache-Control"] = "private, no-store"
        return resp


# ============================================================================
# ADMIN STUDENT INFORMATION MANAGEMENT
# ============================================================================

class AdminStudentProfileListView(views.APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        search = request.query_params.get("search", "").strip()
        nationality = request.query_params.get("nationality", "").strip()
        department = request.query_params.get("department", "").strip()
        academic_status = request.query_params.get("academic_status", "").strip()

        qs = User.objects.filter(role=User.Role.STUDENT).order_by("-date_joined")
        if search:
            qs = qs.filter(
                Q(username__icontains=search)
                | Q(full_name__icontains=search)
                | Q(email__icontains=search)
                | Q(student_id__icontains=search)
                | Q(academic_info__university_student_id__icontains=search)
            )
        if nationality:
            qs = qs.filter(Q(nationality__icontains=nationality) | Q(student_profile__nationality__icontains=nationality))
        if department:
            qs = qs.filter(academic_info__department__icontains=department)
        if academic_status:
            qs = qs.filter(academic_info__academic_status__iexact=academic_status)

        results = []
        for u in qs.distinct()[:100]:
            comp = compute_profile_completion(u)
            acad = AcademicInformation.objects.filter(user=u).first()
            prof = StudentProfile.objects.filter(user=u).first()
            results.append(
                {
                    "id": u.id,
                    "username": u.username,
                    "email": u.email,
                    "full_name": u.full_name or (prof.full_legal_name if prof else "") or u.username,
                    "student_id": (acad.university_student_id if acad and acad.university_student_id else u.student_id) or "",
                    "nationality": (prof.nationality if prof and prof.nationality else u.nationality) or "",
                    "department": acad.department if acad else "",
                    "major": acad.major if acad else "",
                    "academic_status": acad.academic_status if acad else "Active",
                    "has_profile_photo": bool(prof and prof.profile_photo),
                    "photo_endpoint": u.avatar_url if (prof and prof.profile_photo) else "",
                    "is_active": u.is_active,
                    "completion_percentage": comp["percentage"],
                    "pending_documents": comp["pending_documents"],
                    "expiring_alerts_count": len(comp["expiring_alerts"]),
                }
            )
        return Response(results)


class AdminStudentProfileDetailView(views.APIView):
    permission_classes = [IsAdminRole]

    def get(self, request, user_id):
        target = User.objects.filter(pk=user_id, role=User.Role.STUDENT).first()
        if not target:
            return Response({"error": {"detail": "Student not found."}}, status=status.HTTP_404_NOT_FOUND)
        reveal = request.query_params.get("reveal") == "true"
        if reveal and user_can_view_unmasked(request.user, target):
            log_admin_action(
                request,
                action="SENSITIVE_PROFILE_VIEWED",
                entity_type="User",
                entity_id=target.id,
                description=f"Viewed unmasked passport/visa fields for {target.username}.",
            )
        return Response(_build_full_profile_payload(target, request, reveal_sensitive=reveal))

    def patch(self, request, user_id):
        """Admin updates institution-managed academic fields & verification lock."""
        target = User.objects.filter(pk=user_id, role=User.Role.STUDENT).first()
        if not target:
            return Response({"error": {"detail": "Student not found."}}, status=status.HTTP_404_NOT_FOUND)
        acad, _ = AcademicInformation.objects.get_or_create(user=target)
        ser = AcademicInformationSerializer(acad, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        obj = ser.save()
        if "is_verified" in request.data:
            obj.is_verified = bool(request.data["is_verified"])
            obj.save(update_fields=["is_verified"])
        log_profile_change(target, request.user, "academic", "Administrator updated academic record.", list(request.data.keys()))
        log_admin_action(request, "ACADEMIC_RECORD_UPDATED", "AcademicInformation", obj.id, f"Updated academic record for {target.username}.")
        return Response(AcademicInformationSerializer(obj).data)


class AdminDocumentVerifyView(views.APIView):
    permission_classes = [IsAdminRole]

    def post(self, request, pk):
        doc = StudentDocument.objects.select_related("user").filter(pk=pk).first()
        if not doc:
            return Response({"error": {"detail": "Document not found."}}, status=status.HTTP_404_NOT_FOUND)
        if doc.is_sensitive and not user_can_view_unmasked(request.user, doc.user):
            raise PermissionDenied("Not authorized to verify sensitive identity documents.")

        new_status = str(request.data.get("status", "")).upper().strip()
        reason = str(request.data.get("reason", "")).strip()
        if new_status not in (StudentDocument.Status.VERIFIED, StudentDocument.Status.REJECTED):
            return Response(
                {"error": {"status": ["Status must be VERIFIED or REJECTED."]}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if new_status == StudentDocument.Status.REJECTED and not reason:
            return Response(
                {"error": {"reason": ["A rejection reason is required when rejecting a document."]}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            doc.status = new_status
            doc.rejection_reason = reason if new_status == StudentDocument.Status.REJECTED else ""
            doc.save(update_fields=["status", "rejection_reason", "updated_at"])
            DocumentVerification.objects.create(
                document=doc, reviewer=request.user, status=new_status, reason=reason
            )
            notify_user(
                recipient=doc.user,
                title=f"Document {new_status.title()}: {doc.title or doc.category}",
                message=reason or f"Your {doc.category.replace('_', ' ').title()} document has been verified.",
                notification_type="SYSTEM",
                link_url="/student/profile",
            )
            log_admin_action(
                request,
                action=f"DOCUMENT_{new_status}",
                entity_type="StudentDocument",
                entity_id=doc.id,
                description=f"{new_status} {doc.category} document for {doc.user.username}. {reason}",
            )
        return Response(StudentDocumentSerializer(doc).data)


class AdminRunExpirationRemindersView(views.APIView):
    permission_classes = [IsAdminRole]

    def post(self, request):
        sent = generate_expiration_reminders()
        return Response({"reminders_sent": sent})

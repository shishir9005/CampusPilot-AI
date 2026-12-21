from rest_framework import serializers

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
from .validators import mask_sensitive_number


def user_can_view_unmasked(request_user, target_user) -> bool:
    if not request_user or not request_user.is_authenticated:
        return False
    if request_user.pk == target_user.pk:
        return True
    return bool(
        (getattr(request_user, "role", None) == "ADMIN" or request_user.is_staff)
        and (request_user.is_superuser or getattr(request_user, "can_access_sensitive_docs", False))
    )


class StudentProfileSerializer(serializers.ModelSerializer):
    has_profile_photo = serializers.SerializerMethodField()
    photo_endpoint = serializers.SerializerMethodField()
    email = serializers.EmailField(source="user.email", read_only=True)

    class Meta:
        model = StudentProfile
        fields = [
            "id",
            "email",
            "has_profile_photo",
            "photo_endpoint",
            "full_legal_name",
            "first_name",
            "middle_name",
            "last_name",
            "chinese_name",
            "gender",
            "date_of_birth",
            "nationality",
            "country_of_birth",
            "place_of_birth",
            "marital_status",
            "preferred_language",
            "alternative_email",
            "phone_country_code",
            "primary_phone",
            "alternative_phone",
            "wechat_id",
            "updated_at",
        ]
        read_only_fields = ["id", "email", "has_profile_photo", "photo_endpoint", "updated_at"]

    def get_has_profile_photo(self, obj) -> bool:
        return bool(obj.profile_photo)

    def get_photo_endpoint(self, obj) -> str:
        return f"/api/v1/student-profile/photo/{obj.user_id}/" if obj.profile_photo else ""


class PassportInformationSerializer(serializers.ModelSerializer):
    passport_number_masked = serializers.SerializerMethodField()

    class Meta:
        model = PassportInformation
        fields = [
            "passport_number",
            "passport_number_masked",
            "passport_type",
            "issuing_country",
            "place_of_issue",
            "issue_date",
            "expiration_date",
            "updated_at",
        ]
        read_only_fields = ["passport_number_masked", "updated_at"]

    def get_passport_number_masked(self, obj) -> str:
        return mask_sensitive_number(obj.passport_number)

    def to_representation(self, instance):
        data = super().to_representation(instance)
        request = self.context.get("request")
        show_raw = bool(
            request
            and (
                self.context.get("reveal_sensitive")
                and user_can_view_unmasked(request.user, instance.user)
            )
        )
        if not show_raw:
            data["passport_number"] = data["passport_number_masked"]
        return data


class VisaInformationSerializer(serializers.ModelSerializer):
    visa_number_masked = serializers.SerializerMethodField()
    residence_permit_number_masked = serializers.SerializerMethodField()

    class Meta:
        model = VisaInformation
        fields = [
            "visa_category",
            "visa_number",
            "visa_number_masked",
            "visa_issue_date",
            "visa_expiration_date",
            "entry_date",
            "permitted_entries",
            "residence_permit_number",
            "residence_permit_number_masked",
            "residence_permit_issue_date",
            "residence_permit_expiration_date",
            "current_immigration_status",
            "updated_at",
        ]
        read_only_fields = ["visa_number_masked", "residence_permit_number_masked", "updated_at"]

    def get_visa_number_masked(self, obj) -> str:
        return mask_sensitive_number(obj.visa_number)

    def get_residence_permit_number_masked(self, obj) -> str:
        return mask_sensitive_number(obj.residence_permit_number)

    def to_representation(self, instance):
        data = super().to_representation(instance)
        request = self.context.get("request")
        show_raw = bool(
            request
            and (
                self.context.get("reveal_sensitive")
                and user_can_view_unmasked(request.user, instance.user)
            )
        )
        if not show_raw:
            data["visa_number"] = data["visa_number_masked"]
            data["residence_permit_number"] = data["residence_permit_number_masked"]
        return data


class StudentAddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudentAddress
        fields = [
            "id",
            "address_type",
            "country",
            "province_or_state",
            "city",
            "district",
            "street",
            "building_name",
            "apartment_or_room",
            "dormitory_name",
            "postal_code",
            "full_address",
            "registration_status",
            "updated_at",
        ]
        read_only_fields = ["id", "updated_at"]


class EmergencyContactSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmergencyContact
        fields = [
            "id",
            "full_name",
            "relationship",
            "country",
            "phone_country_code",
            "primary_phone",
            "alternative_phone",
            "email",
            "full_address",
            "is_primary",
            "updated_at",
        ]
        read_only_fields = ["id", "updated_at"]


class AcademicInformationSerializer(serializers.ModelSerializer):
    class Meta:
        model = AcademicInformation
        fields = [
            "university_name",
            "university_student_id",
            "college_or_school",
            "department",
            "major",
            "degree_level",
            "program_name",
            "study_language",
            "enrollment_year",
            "expected_graduation_year",
            "current_academic_year",
            "current_semester",
            "academic_status",
            "supervisor_name",
            "supervisor_email",
            "is_verified",
            "updated_at",
        ]
        read_only_fields = ["is_verified", "updated_at"]


class AccommodationInformationSerializer(serializers.ModelSerializer):
    class Meta:
        model = AccommodationInformation
        fields = [
            "arrival_date",
            "arrival_airport",
            "flight_number",
            "arrival_time",
            "accommodation_type",
            "dorm_or_apartment_name",
            "building_number",
            "room_number",
            "accommodation_address",
            "check_in_date",
            "local_contact_number",
            "updated_at",
        ]
        read_only_fields = ["updated_at"]


class InsuranceInformationSerializer(serializers.ModelSerializer):
    policy_number_masked = serializers.SerializerMethodField()

    class Meta:
        model = InsuranceInformation
        fields = [
            "provider",
            "policy_number",
            "policy_number_masked",
            "start_date",
            "expiration_date",
            "updated_at",
        ]
        read_only_fields = ["policy_number_masked", "updated_at"]

    def get_policy_number_masked(self, obj) -> str:
        return mask_sensitive_number(obj.policy_number)


class DocumentVerificationSerializer(serializers.ModelSerializer):
    reviewer_name = serializers.SerializerMethodField()

    class Meta:
        model = DocumentVerification
        fields = ["id", "status", "reason", "reviewer", "reviewer_name", "created_at"]
        read_only_fields = fields

    def get_reviewer_name(self, obj) -> str:
        if not obj.reviewer:
            return "System"
        return obj.reviewer.full_name or obj.reviewer.username


class StudentDocumentSerializer(serializers.ModelSerializer):
    effective_status = serializers.CharField(read_only=True)
    is_sensitive = serializers.BooleanField(read_only=True)
    download_endpoint = serializers.SerializerMethodField()
    verifications = DocumentVerificationSerializer(many=True, read_only=True)

    class Meta:
        model = StudentDocument
        fields = [
            "id",
            "category",
            "title",
            "original_name",
            "file_size",
            "content_type",
            "status",
            "effective_status",
            "rejection_reason",
            "expiration_date",
            "is_sensitive",
            "is_current",
            "download_endpoint",
            "verifications",
            "uploaded_at",
            "updated_at",
        ]
        read_only_fields = fields

    def get_download_endpoint(self, obj) -> str:
        return f"/api/v1/student-profile/documents/{obj.id}/download/"


class ProfileChangeLogSerializer(serializers.ModelSerializer):
    changed_by_name = serializers.SerializerMethodField()

    class Meta:
        model = ProfileChangeLog
        fields = ["id", "section", "summary", "changed_fields", "changed_by_name", "created_at"]
        read_only_fields = fields

    def get_changed_by_name(self, obj) -> str:
        if not obj.changed_by:
            return "System"
        return obj.changed_by.full_name or obj.changed_by.username

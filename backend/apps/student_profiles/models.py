import os
import uuid

from django.conf import settings
from django.db import models
from django.utils import timezone

from .storage import private_storage


def photo_upload_path(instance, filename):
    ext = os.path.splitext(filename)[1].lower() or ".jpg"
    return f"photos/user_{instance.user_id}/{uuid.uuid4().hex}{ext}"


def document_upload_path(instance, filename):
    ext = os.path.splitext(filename)[1].lower() or ".bin"
    return f"documents/user_{instance.user_id}/{instance.category.lower()}/{uuid.uuid4().hex}{ext}"


class StudentProfile(models.Model):
    class Gender(models.TextChoices):
        MALE = "MALE", "Male"
        FEMALE = "FEMALE", "Female"
        OTHER = "OTHER", "Other"
        PREFER_NOT_TO_SAY = "PREFER_NOT_TO_SAY", "Prefer not to say"

    class MaritalStatus(models.TextChoices):
        SINGLE = "SINGLE", "Single"
        MARRIED = "MARRIED", "Married"
        OTHER = "OTHER", "Other"

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="student_profile"
    )
    profile_photo = models.FileField(
        storage=private_storage, upload_to=photo_upload_path, max_length=500, null=True, blank=True
    )
    full_legal_name = models.CharField(max_length=180, blank=True, default="")
    first_name = models.CharField(max_length=80, blank=True, default="")
    middle_name = models.CharField(max_length=80, blank=True, default="")
    last_name = models.CharField(max_length=80, blank=True, default="")
    chinese_name = models.CharField(max_length=80, blank=True, default="")
    gender = models.CharField(max_length=24, choices=Gender.choices, blank=True, default="")
    date_of_birth = models.DateField(null=True, blank=True)
    nationality = models.CharField(max_length=100, blank=True, default="")
    country_of_birth = models.CharField(max_length=100, blank=True, default="")
    place_of_birth = models.CharField(max_length=120, blank=True, default="")
    marital_status = models.CharField(max_length=16, choices=MaritalStatus.choices, blank=True, default="")
    preferred_language = models.CharField(max_length=40, blank=True, default="English")
    alternative_email = models.EmailField(max_length=254, blank=True, default="")
    phone_country_code = models.CharField(max_length=12, blank=True, default="+86")
    primary_phone = models.CharField(max_length=40, blank=True, default="")
    alternative_phone = models.CharField(max_length=40, blank=True, default="")
    wechat_id = models.CharField(max_length=80, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "sp_student_profile"

    def __str__(self):
        return f"StudentProfile<{self.user_id}>"


class PassportInformation(models.Model):
    class PassportType(models.TextChoices):
        ORDINARY = "ORDINARY", "Ordinary"
        OFFICIAL = "OFFICIAL", "Official"
        DIPLOMATIC = "DIPLOMATIC", "Diplomatic"
        SERVICE = "SERVICE", "Service"
        OTHER = "OTHER", "Other"

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="passport_info"
    )
    passport_number = models.CharField(max_length=64, blank=True, default="")
    passport_type = models.CharField(
        max_length=20, choices=PassportType.choices, default=PassportType.ORDINARY
    )
    issuing_country = models.CharField(max_length=100, blank=True, default="")
    place_of_issue = models.CharField(max_length=120, blank=True, default="")
    issue_date = models.DateField(null=True, blank=True)
    expiration_date = models.DateField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "sp_passport_info"

    def __str__(self):
        return f"PassportInformation<{self.user_id}>"


class VisaInformation(models.Model):
    class VisaCategory(models.TextChoices):
        X1 = "X1", "X1 (Long-term Study)"
        X2 = "X2", "X2 (Short-term Study)"
        OTHER = "OTHER", "Other"

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="visa_info"
    )
    visa_category = models.CharField(max_length=16, choices=VisaCategory.choices, default=VisaCategory.X1)
    visa_number = models.CharField(max_length=64, blank=True, default="")
    visa_issue_date = models.DateField(null=True, blank=True)
    visa_expiration_date = models.DateField(null=True, blank=True)
    entry_date = models.DateField(null=True, blank=True)
    permitted_entries = models.CharField(max_length=32, blank=True, default="")
    residence_permit_number = models.CharField(max_length=64, blank=True, default="")
    residence_permit_issue_date = models.DateField(null=True, blank=True)
    residence_permit_expiration_date = models.DateField(null=True, blank=True)
    current_immigration_status = models.CharField(max_length=80, blank=True, default="")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "sp_visa_info"

    def __str__(self):
        return f"VisaInformation<{self.user_id}>"


class StudentAddress(models.Model):
    class AddressType(models.TextChoices):
        PRESENT_CHINA = "PRESENT_CHINA", "Present Address in China"
        PERMANENT_HOME = "PERMANENT_HOME", "Permanent Home Address"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="addresses"
    )
    address_type = models.CharField(max_length=24, choices=AddressType.choices)
    country = models.CharField(max_length=100, blank=True, default="")
    province_or_state = models.CharField(max_length=120, blank=True, default="")
    city = models.CharField(max_length=120, blank=True, default="")
    district = models.CharField(max_length=120, blank=True, default="")
    street = models.CharField(max_length=255, blank=True, default="")
    building_name = models.CharField(max_length=120, blank=True, default="")
    apartment_or_room = models.CharField(max_length=80, blank=True, default="")
    dormitory_name = models.CharField(max_length=120, blank=True, default="")
    postal_code = models.CharField(max_length=32, blank=True, default="")
    full_address = models.TextField(blank=True, default="")
    registration_status = models.CharField(max_length=40, blank=True, default="")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "sp_student_address"
        constraints = [
            models.UniqueConstraint(
                fields=["user", "address_type"], name="uq_sp_user_address_type"
            )
        ]

    def __str__(self):
        return f"Address<{self.user_id}:{self.address_type}>"


class EmergencyContact(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="emergency_contacts"
    )
    full_name = models.CharField(max_length=150)
    relationship = models.CharField(max_length=64)
    country = models.CharField(max_length=100, blank=True, default="")
    phone_country_code = models.CharField(max_length=12, blank=True, default="+86")
    primary_phone = models.CharField(max_length=40)
    alternative_phone = models.CharField(max_length=40, blank=True, default="")
    email = models.EmailField(max_length=254, blank=True, default="")
    full_address = models.TextField(blank=True, default="")
    is_primary = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "sp_emergency_contact"
        ordering = ["-is_primary", "id"]

    def __str__(self):
        return f"EmergencyContact<{self.user_id}:{self.full_name}>"


class AcademicInformation(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="academic_info"
    )
    university_name = models.CharField(max_length=180, blank=True, default="")
    university_student_id = models.CharField(max_length=64, blank=True, default="")
    college_or_school = models.CharField(max_length=180, blank=True, default="")
    department = models.CharField(max_length=180, blank=True, default="")
    major = models.CharField(max_length=180, blank=True, default="")
    degree_level = models.CharField(max_length=64, blank=True, default="")
    program_name = models.CharField(max_length=180, blank=True, default="")
    study_language = models.CharField(max_length=60, blank=True, default="English")
    enrollment_year = models.PositiveSmallIntegerField(null=True, blank=True)
    expected_graduation_year = models.PositiveSmallIntegerField(null=True, blank=True)
    current_academic_year = models.CharField(max_length=32, blank=True, default="")
    current_semester = models.CharField(max_length=32, blank=True, default="")
    academic_status = models.CharField(max_length=40, blank=True, default="Active")
    supervisor_name = models.CharField(max_length=150, blank=True, default="")
    supervisor_email = models.EmailField(max_length=254, blank=True, default="")
    is_verified = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "sp_academic_info"

    def __str__(self):
        return f"AcademicInformation<{self.user_id}>"


class AccommodationInformation(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="accommodation_info"
    )
    arrival_date = models.DateField(null=True, blank=True)
    arrival_airport = models.CharField(max_length=120, blank=True, default="")
    flight_number = models.CharField(max_length=40, blank=True, default="")
    arrival_time = models.CharField(max_length=40, blank=True, default="")
    accommodation_type = models.CharField(max_length=60, blank=True, default="On-Campus Dormitory")
    dorm_or_apartment_name = models.CharField(max_length=150, blank=True, default="")
    building_number = models.CharField(max_length=40, blank=True, default="")
    room_number = models.CharField(max_length=40, blank=True, default="")
    accommodation_address = models.TextField(blank=True, default="")
    check_in_date = models.DateField(null=True, blank=True)
    local_contact_number = models.CharField(max_length=40, blank=True, default="")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "sp_accommodation_info"

    def __str__(self):
        return f"AccommodationInformation<{self.user_id}>"


class InsuranceInformation(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="insurance_info"
    )
    provider = models.CharField(max_length=160, blank=True, default="")
    policy_number = models.CharField(max_length=80, blank=True, default="")
    start_date = models.DateField(null=True, blank=True)
    expiration_date = models.DateField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "sp_insurance_info"

    def __str__(self):
        return f"InsuranceInformation<{self.user_id}>"


class StudentDocument(models.Model):
    class Category(models.TextChoices):
        PROFILE_PHOTO = "PROFILE_PHOTO", "Profile Photo"
        PASSPORT = "PASSPORT", "Passport"
        VISA = "VISA", "Visa"
        RESIDENCE_PERMIT = "RESIDENCE_PERMIT", "Residence Permit"
        STUDENT_ID = "STUDENT_ID", "Student ID"
        ADMISSION_LETTER = "ADMISSION_LETTER", "Admission Letter"
        ADDRESS_REGISTRATION = "ADDRESS_REGISTRATION", "Address Registration"
        INSURANCE = "INSURANCE", "Insurance"
        OTHER = "OTHER", "Other Documents"

    class Status(models.TextChoices):
        PENDING_VERIFICATION = "PENDING_VERIFICATION", "Pending Verification"
        VERIFIED = "VERIFIED", "Verified"
        REJECTED = "REJECTED", "Rejected"
        EXPIRED = "EXPIRED", "Expired"

    SENSITIVE_CATEGORIES = {Category.PASSPORT, Category.VISA, Category.RESIDENCE_PERMIT}

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="student_documents"
    )
    category = models.CharField(max_length=32, choices=Category.choices)
    title = models.CharField(max_length=180, blank=True, default="")
    file = models.FileField(
        storage=private_storage, upload_to=document_upload_path, max_length=500
    )
    original_name = models.CharField(max_length=255)
    file_size = models.PositiveIntegerField(default=0)
    content_type = models.CharField(max_length=120, blank=True, default="")
    checksum_sha256 = models.CharField(max_length=64, blank=True, default="")
    status = models.CharField(
        max_length=24, choices=Status.choices, default=Status.PENDING_VERIFICATION
    )
    rejection_reason = models.TextField(blank=True, default="")
    expiration_date = models.DateField(null=True, blank=True)
    is_current = models.BooleanField(default=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "sp_student_document"
        ordering = ["-uploaded_at"]
        indexes = [
            models.Index(fields=["user", "category", "is_current"], name="idx_sp_doc_user_cat_cur"),
            models.Index(fields=["status"], name="idx_sp_doc_status"),
        ]

    @property
    def is_sensitive(self) -> bool:
        return self.category in self.SENSITIVE_CATEGORIES

    @property
    def effective_status(self) -> str:
        if self.expiration_date and self.expiration_date < timezone.localdate():
            return self.Status.EXPIRED
        return self.status

    def __str__(self):
        return f"StudentDocument<{self.user_id}:{self.category}:{self.status}>"


class DocumentVerification(models.Model):
    document = models.ForeignKey(
        StudentDocument, on_delete=models.CASCADE, related_name="verifications"
    )
    reviewer = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL
    )
    status = models.CharField(max_length=24, choices=StudentDocument.Status.choices)
    reason = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "sp_document_verification"
        ordering = ["-created_at"]


class ProfileChangeLog(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="profile_change_logs"
    )
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="profile_edits_made",
    )
    section = models.CharField(max_length=64)
    summary = models.CharField(max_length=255)
    changed_fields = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "sp_profile_change_log"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["user", "created_at"], name="idx_sp_changelog_user_dt"),
        ]


class ExpirationReminderLog(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="expiration_reminders"
    )
    doc_type = models.CharField(max_length=40)
    days_threshold = models.PositiveSmallIntegerField()
    expiration_date = models.DateField()
    sent_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "sp_expiration_reminder_log"
        constraints = [
            models.UniqueConstraint(
                fields=["user", "doc_type", "days_threshold", "expiration_date"],
                name="uq_sp_reminder_dedup",
            )
        ]

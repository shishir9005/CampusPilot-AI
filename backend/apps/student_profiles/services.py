"""Domain services for profile completion, audit logging & expiration reminders."""
from django.utils import timezone

from apps.notifications.services import notify_user

from .models import (
    AcademicInformation,
    AccommodationInformation,
    EmergencyContact,
    ExpirationReminderLog,
    PassportInformation,
    ProfileChangeLog,
    StudentAddress,
    StudentDocument,
    StudentProfile,
    VisaInformation,
)

REMINDER_THRESHOLDS = (90, 60, 30)


def log_profile_change(user, changed_by, section: str, summary: str, changed_fields=None):
    return ProfileChangeLog.objects.create(
        user=user,
        changed_by=changed_by,
        section=section,
        summary=summary[:255],
        changed_fields=list(changed_fields or []),
    )


def compute_profile_completion(user) -> dict:
    """Compute required-field completion % and section statuses for a student."""
    profile = StudentProfile.objects.filter(user=user).first()
    passport = PassportInformation.objects.filter(user=user).first()
    visa = VisaInformation.objects.filter(user=user).first()
    present_addr = StudentAddress.objects.filter(
        user=user, address_type=StudentAddress.AddressType.PRESENT_CHINA
    ).first()
    perm_addr = StudentAddress.objects.filter(
        user=user, address_type=StudentAddress.AddressType.PERMANENT_HOME
    ).first()
    emergency_count = EmergencyContact.objects.filter(user=user).count()
    academic = AcademicInformation.objects.filter(user=user).first()
    accommodation = AccommodationInformation.objects.filter(user=user).first()
    current_docs = list(StudentDocument.objects.filter(user=user, is_current=True))
    doc_cats = {d.category for d in current_docs}

    def _filled(*vals):
        return all(bool(v) for v in vals)

    sections = [
        {
            "key": "personal",
            "label": "Personal Information",
            "complete": bool(profile and _filled(profile.full_legal_name, profile.nationality, profile.primary_phone)),
            "required": True,
        },
        {
            "key": "passport",
            "label": "Passport Information",
            "complete": bool(passport and _filled(passport.passport_number, passport.issuing_country, passport.expiration_date)),
            "required": True,
        },
        {
            "key": "visa",
            "label": "Visa & Residence",
            "complete": bool(visa and _filled(visa.visa_category, visa.visa_expiration_date or visa.residence_permit_expiration_date)),
            "required": True,
        },
        {
            "key": "present_address",
            "label": "Present Address (China)",
            "complete": bool(present_addr and _filled(present_addr.province_or_state, present_addr.city)),
            "required": True,
        },
        {
            "key": "permanent_address",
            "label": "Permanent Home Address",
            "complete": bool(perm_addr and _filled(perm_addr.country, perm_addr.city)),
            "required": True,
        },
        {
            "key": "emergency",
            "label": "Emergency Contacts",
            "complete": emergency_count >= 1,
            "required": True,
        },
        {
            "key": "academic",
            "label": "Academic Information",
            "complete": bool(academic and _filled(academic.university_name, academic.major)),
            "required": True,
        },
        {
            "key": "accommodation",
            "label": "Arrival & Housing",
            "complete": bool(accommodation and _filled(accommodation.accommodation_type, accommodation.dorm_or_apartment_name or accommodation.accommodation_address)),
            "required": True,
        },
        {
            "key": "documents",
            "label": "Core Identity Documents",
            "complete": all(c in doc_cats for c in (StudentDocument.Category.PASSPORT, StudentDocument.Category.VISA)),
            "required": True,
        },
    ]

    completed_count = sum(1 for s in sections if s["complete"])
    percentage = round((completed_count / len(sections)) * 100) if sections else 0

    required_docs = [
        StudentDocument.Category.PASSPORT,
        StudentDocument.Category.VISA,
        StudentDocument.Category.ADMISSION_LETTER,
    ]
    missing_docs = [c for c in required_docs if c not in doc_cats]
    pending_docs = sum(1 for d in current_docs if d.effective_status == StudentDocument.Status.PENDING_VERIFICATION)

    today = timezone.localdate()
    expiring_alerts = []
    checks = [
        ("PASSPORT", "Passport", passport.expiration_date if passport else None),
        ("VISA", "Visa", visa.visa_expiration_date if visa else None),
        ("RESIDENCE_PERMIT", "Residence Permit", visa.residence_permit_expiration_date if visa else None),
    ]
    for code, label, exp in checks:
        if exp:
            days_left = (exp - today).days
            if days_left <= 90:
                expiring_alerts.append(
                    {
                        "doc_type": code,
                        "label": label,
                        "expiration_date": exp.isoformat(),
                        "days_remaining": days_left,
                        "is_expired": days_left < 0,
                    }
                )

    return {
        "percentage": percentage,
        "completed_sections": completed_count,
        "total_sections": len(sections),
        "sections": sections,
        "missing_documents": missing_docs,
        "pending_documents": pending_docs,
        "expiring_alerts": expiring_alerts,
    }


def generate_expiration_reminders(user=None, thresholds=REMINDER_THRESHOLDS) -> int:
    """Create deduplicated notifications for approaching passport/visa/permit expiry."""
    from apps.accounts.models import User

    today = timezone.localdate()
    users = [user] if user is not None else list(User.objects.filter(role=User.Role.STUDENT, is_active=True))
    sent = 0

    for u in users:
        passport = PassportInformation.objects.filter(user=u).first()
        visa = VisaInformation.objects.filter(user=u).first()
        checks = [
            ("PASSPORT", "Passport", passport.expiration_date if passport else None),
            ("VISA", "Visa", visa.visa_expiration_date if visa else None),
            ("RESIDENCE_PERMIT", "Residence Permit", visa.residence_permit_expiration_date if visa else None),
        ]
        for doc_type, label, exp_date in checks:
            if not exp_date:
                continue
            days_left = (exp_date - today).days
            for t in sorted(thresholds):
                if days_left <= t and days_left >= -30:
                    _, created = ExpirationReminderLog.objects.get_or_create(
                        user=u,
                        doc_type=doc_type,
                        days_threshold=t,
                        expiration_date=exp_date,
                    )
                    if created:
                        msg = (
                            f"Your {label} expired on {exp_date.isoformat()}. Please upload a renewed document."
                            if days_left < 0
                            else f"Your {label} expires in {days_left} day(s) ({exp_date.isoformat()}). Please prepare renewal documents."
                        )
                        notify_user(
                            recipient=u,
                            title=f"{label} Expiration Reminder",
                            message=msg,
                            notification_type="SYSTEM",
                            link_url="/student/profile",
                        )
                        sent += 1
                    break
    return sent

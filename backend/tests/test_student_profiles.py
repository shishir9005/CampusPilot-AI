from datetime import timedelta

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import AdminAuditLog, User
from apps.notifications.models import Notification
from apps.student_profiles.models import AcademicInformation, StudentDocument
from apps.student_profiles.services import generate_expiration_reminders

VALID_PNG = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"
VALID_PDF = b"%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF"


def auth_client(user):
    c = APIClient()
    c.force_authenticate(user=user)
    return c


@pytest.fixture
def student_1(db):
    return User.objects.create_user(
        username="sp_stu1",
        email="sp1@test.edu.cn",
        password="StrongPassword123!",
        full_name="Student One",
        role=User.Role.STUDENT,
    )


@pytest.fixture
def student_2(db):
    return User.objects.create_user(
        username="sp_stu2",
        email="sp2@test.edu.cn",
        password="StrongPassword123!",
        full_name="Student Two",
        role=User.Role.STUDENT,
    )


@pytest.fixture
def limited_admin(db):
    return User.objects.create_user(
        username="sp_lim_admin",
        email="lim@test.edu.cn",
        password="StrongPassword123!",
        role=User.Role.ADMIN,
        is_staff=True,
        can_access_sensitive_docs=False,
    )


@pytest.fixture
def authorized_admin(db):
    return User.objects.create_superuser(
        username="sp_auth_admin",
        email="auth@test.edu.cn",
        password="StrongPassword123!",
    )


@pytest.mark.django_db
def test_profile_photo_upload_serve_and_magic_bytes_validation(student_1, student_2):
    c1 = auth_client(student_1)
    c2 = auth_client(student_2)

    # Spoofed extension with invalid magic bytes rejected
    fake = SimpleUploadedFile("avatar.png", b"NOT_A_PNG_FILE", content_type="image/png")
    assert c1.post("/api/v1/student-profile/me/photo/", {"photo": fake}, format="multipart").status_code == 400

    # Valid PNG accepted
    good = SimpleUploadedFile("avatar.png", VALID_PNG, content_type="image/png")
    res = c1.post("/api/v1/student-profile/me/photo/", {"photo": good}, format="multipart")
    assert res.status_code == 200
    assert res.data["has_profile_photo"] is True

    # Owner can fetch; another student gets 403
    photo_resp = c1.get(f"/api/v1/student-profile/photo/{student_1.id}/")
    assert photo_resp.status_code == 200
    photo_resp.close()
    assert c2.get(f"/api/v1/student-profile/photo/{student_1.id}/").status_code == 403

    # Remove photo
    assert c1.delete("/api/v1/student-profile/me/photo/").status_code == 204


@pytest.mark.django_db
def test_sections_masking_locked_academic_and_completion(student_1):
    c1 = auth_client(student_1)
    c1.patch(
        "/api/v1/student-profile/me/personal/",
        {"full_legal_name": "Maya Rahman", "nationality": "Bangladesh", "primary_phone": "13800138000"},
        format="json",
    )
    c1.patch(
        "/api/v1/student-profile/me/passport/",
        {"passport_number": "AB123456789", "issuing_country": "Bangladesh", "expiration_date": "2030-01-01"},
        format="json",
    )
    # Default response masks passport number
    me_masked = c1.get("/api/v1/student-profile/me/")
    assert me_masked.data["passport"]["passport_number"] != "AB123456789"
    assert "*" in me_masked.data["passport"]["passport_number"]

    # Reveal flag shows full number to owner
    me_full = c1.get("/api/v1/student-profile/me/?reveal=true")
    assert me_full.data["passport"]["passport_number"] == "AB123456789"

    # Verified institutional academic fields cannot be overwritten by student
    AcademicInformation.objects.update_or_create(
        user=student_1,
        defaults={"university_name": "Official Univ", "university_student_id": "U2026", "major": "CS", "is_verified": True},
    )
    c1.patch("/api/v1/student-profile/me/academic/", {"university_student_id": "HACKED", "major": "AI"}, format="json")
    acad = AcademicInformation.objects.get(user=student_1)
    assert acad.university_student_id == "U2026"
    assert acad.major == "AI"

    # Emergency contact primary flag switching
    r1 = c1.post(
        "/api/v1/student-profile/me/emergency-contacts/",
        {"full_name": "Parent 1", "relationship": "Mother", "primary_phone": "111", "is_primary": True},
        format="json",
    )
    assert r1.status_code == 201
    r2 = c1.post(
        "/api/v1/student-profile/me/emergency-contacts/",
        {"full_name": "Parent 2", "relationship": "Father", "primary_phone": "222", "is_primary": True},
        format="json",
    )
    assert r2.status_code == 201
    me_after = c1.get("/api/v1/student-profile/me/")
    primaries = [ec for ec in me_after.data["emergency_contacts"] if ec["is_primary"]]
    assert len(primaries) == 1
    assert primaries[0]["full_name"] == "Parent 2"
    assert me_after.data["completion"]["percentage"] > 0


@pytest.mark.django_db
def test_sensitive_document_rbac_verification_and_audit(student_1, student_2, limited_admin, authorized_admin):
    c_stu = auth_client(student_1)
    c_other = auth_client(student_2)
    c_lim = auth_client(limited_admin)
    c_auth = auth_client(authorized_admin)

    pdf = SimpleUploadedFile("passport.pdf", VALID_PDF, content_type="application/pdf")
    up = c_stu.post(
        "/api/v1/student-profile/me/documents/",
        {"category": "PASSPORT", "file": pdf, "title": "Passport Scan"},
        format="multipart",
    )
    assert up.status_code == 201
    doc_id = up.data["id"]

    # Student B gets 404
    assert c_other.get(f"/api/v1/student-profile/documents/{doc_id}/download/").status_code == 404
    # Limited admin (without can_access_sensitive_docs) gets 403 on download & verify
    assert c_lim.get(f"/api/v1/student-profile/documents/{doc_id}/download/").status_code == 403
    assert c_lim.post(f"/api/v1/admin/student-documents/{doc_id}/verify/", {"status": "VERIFIED"}, format="json").status_code == 403
    # Authorized admin can download & verify, creating audit log and student notification
    assert c_auth.get(f"/api/v1/student-profile/documents/{doc_id}/download/").status_code == 200
    assert AdminAuditLog.objects.filter(action="SENSITIVE_DOC_ACCESSED", entity_id=str(doc_id)).exists()

    # Reject requires reason
    assert c_auth.post(f"/api/v1/admin/student-documents/{doc_id}/verify/", {"status": "REJECTED"}, format="json").status_code == 400
    ver = c_auth.post(f"/api/v1/admin/student-documents/{doc_id}/verify/", {"status": "VERIFIED"}, format="json")
    assert ver.status_code == 200
    assert Notification.objects.filter(recipient=student_1).count() == 1
    # Verified document cannot be deleted by student
    assert c_stu.delete(f"/api/v1/student-profile/me/documents/{doc_id}/").status_code == 403


@pytest.mark.django_db
def test_expiration_reminders_deduplicated(student_1):
    soon = (timezone.localdate() + timedelta(days=25)).isoformat()
    c1 = auth_client(student_1)
    c1.patch("/api/v1/student-profile/me/passport/", {"passport_number": "P9999999", "expiration_date": soon}, format="json")
    sent1 = generate_expiration_reminders(user=student_1)
    sent2 = generate_expiration_reminders(user=student_1)
    assert sent1 == 1
    assert sent2 == 0
    assert StudentDocument.objects.filter(user=student_1).count() == 0


@pytest.mark.django_db
def test_dashboard_summary_masking_and_search_isolation(student_1, student_2):
    from apps.requests.models import ServiceRequest
    from apps.services.models import ServiceCategory

    cat = ServiceCategory.objects.create(name="Dashboard Test Cat", slug="dash-test-cat")
    ServiceRequest.objects.create(
        student=student_1, category=cat, subject="Private Passport Secret", description="Only for student 1"
    )
    soon = (timezone.localdate() + timedelta(days=40)).isoformat()
    c1 = auth_client(student_1)
    c2 = auth_client(student_2)

    c1.patch("/api/v1/student-profile/me/passport/", {"passport_number": "ZX98765432", "expiration_date": soon}, format="json")
    dash = c1.get("/api/v1/student-profile/dashboard/")
    assert dash.status_code == 200
    assert dash.data["request_stats"]["total"] == 1
    assert "*" in dash.data["international_summary"]["passport_masked"]
    assert "ZX98765432" not in dash.data["international_summary"]["passport_masked"]
    assert any(d["category"] == "Identity" for d in dash.data["deadlines"])

    # Student 1 finds own request; Student 2 does NOT
    s1 = c1.get("/api/v1/student-profile/search/?q=Private")
    s2 = c2.get("/api/v1/student-profile/search/?q=Private")
    assert len(s1.data["requests"]) == 1
    assert len(s2.data["requests"]) == 0

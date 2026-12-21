import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.announcements.models import Announcement
from apps.knowledge_base.models import FAQ, KnowledgeArticle
from apps.notifications.models import Notification
from apps.requests.models import ServiceRequest
from apps.services.models import Service, ServiceCategory


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def admin_user(db):
    return User.objects.create_superuser(
        username="test_admin",
        email="admin@test.edu.cn",
        password="AdminPassword123!",
        full_name="Test Admin",
    )


@pytest.fixture
def student_a(db):
    return User.objects.create_user(
        username="student_a",
        email="a@test.edu.cn",
        password="StudentPassword123!",
        full_name="Alice Student",
        role=User.Role.STUDENT,
    )


@pytest.fixture
def student_b(db):
    return User.objects.create_user(
        username="student_b",
        email="b@test.edu.cn",
        password="StudentPassword123!",
        full_name="Bob Student",
        role=User.Role.STUDENT,
    )


@pytest.fixture
def sample_category(db):
    return ServiceCategory.objects.create(
        name="Visa & Residence",
        slug="visa-residence",
        description="Visa support",
        icon="shield",
    )


@pytest.fixture
def sample_service(db, sample_category, admin_user):
    return Service.objects.create(
        category=sample_category,
        title="Residence Permit Renewal",
        description="Renewal walkthrough",
        created_by=admin_user,
    )


def auth_client(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.mark.django_db
def test_health_check(api_client):
    res = api_client.get("/api/v1/health/")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


@pytest.mark.django_db
def test_register_rejects_client_supplied_role(api_client):
    res = api_client.post(
        "/api/v1/auth/register/",
        {
            "username": "hacker",
            "email": "hacker@test.edu.cn",
            "password": "StrongPassword123!",
            "role": "ADMIN",
        },
        format="json",
    )
    assert res.status_code == 400
    assert not User.objects.filter(username="hacker").exists()


@pytest.mark.django_db
def test_register_login_refresh_logout_blacklist(api_client):
    reg = api_client.post(
        "/api/v1/auth/register/",
        {
            "username": "newstudent",
            "email": "new@test.edu.cn",
            "password": "StrongPassword123!",
            "password_confirm": "StrongPassword123!",
            "full_name": "New Student",
        },
        format="json",
    )
    assert reg.status_code == 201
    assert reg.data["user"]["role"] == "STUDENT"

    login = api_client.post(
        "/api/v1/auth/login/",
        {"username": "newstudent", "password": "StrongPassword123!"},
        format="json",
    )
    assert login.status_code == 200
    access = login.data["access"]
    refresh = login.data["refresh"]

    # Me endpoint works with access token
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
    assert client.get("/api/v1/auth/me/").status_code == 200

    # Logout blacklists refresh token
    logout = client.post("/api/v1/auth/logout/", {"refresh": refresh}, format="json")
    assert logout.status_code == 204

    # Replaying revoked refresh token fails
    replay = api_client.post("/api/v1/auth/refresh/", {"refresh": refresh}, format="json")
    assert replay.status_code == 401


@pytest.mark.django_db
def test_unauthenticated_and_rbac_enforcement(api_client, student_a):
    assert api_client.get("/api/v1/requests/").status_code == 401
    assert api_client.get("/api/v1/admin/statistics/").status_code == 401

    c_student = auth_client(student_a)
    assert c_student.get("/api/v1/admin/statistics/").status_code == 403
    assert c_student.get("/api/v1/admin/users/").status_code == 403
    assert (
        c_student.post(
            "/api/v1/announcements/",
            {"title": "Fake", "body": "Body"},
            format="json",
        ).status_code
        == 403
    )


@pytest.mark.django_db
def test_request_lifecycle_isolation_and_notifications(
    admin_user, student_a, student_b, sample_category, sample_service
):
    c_a = auth_client(student_a)
    c_b = auth_client(student_b)
    c_admin = auth_client(admin_user)

    # Create request with idempotency key
    payload = {
        "category": sample_category.id,
        "service": sample_service.id,
        "subject": "Visa extension letter",
        "description": "Need stamped support letter.",
        "priority": "HIGH",
        "idempotency_key": "idem-001",
    }
    res1 = c_a.post("/api/v1/requests/", payload, format="json")
    assert res1.status_code == 201
    req_id = res1.data["id"]

    # Duplicate submit with same idempotency_key returns existing record
    res_dup = c_a.post("/api/v1/requests/", payload, format="json")
    assert res_dup.status_code == 200
    assert res_dup.data["id"] == req_id
    assert ServiceRequest.objects.count() == 1

    # Notifications sent to student & admin
    assert Notification.objects.filter(recipient=student_a).count() == 1
    assert Notification.objects.filter(recipient=admin_user).count() == 1

    # Strict ownership isolation: Student B gets 404
    assert c_b.get(f"/api/v1/requests/{req_id}/").status_code == 404

    # Admin updates status -> creates status log + notifies student
    upd = c_admin.patch(
        f"/api/v1/requests/{req_id}/",
        {"status": "UNDER_REVIEW", "admin_remarks": "Checking passport copy."},
        format="json",
    )
    assert upd.status_code == 200
    assert upd.data["status"] == "UNDER_REVIEW"
    assert len(upd.data["status_logs"]) == 2
    assert Notification.objects.filter(recipient=student_a).count() == 2

    # Student can no longer edit or delete once status != PENDING
    assert c_a.patch(f"/api/v1/requests/{req_id}/", {"subject": "Edited"}, format="json").status_code == 403
    assert c_a.delete(f"/api/v1/requests/{req_id}/").status_code == 403

    # Comments work for both owner and admin
    assert c_a.post(f"/api/v1/requests/{req_id}/comments/", {"body": "Thank you!"}, format="json").status_code == 201
    assert c_b.post(f"/api/v1/requests/{req_id}/comments/", {"body": "Intruder"}, format="json").status_code == 404


@pytest.mark.django_db
def test_announcement_visibility_and_urgent_broadcast(admin_user, student_a):
    c_admin = auth_client(admin_user)
    c_student = auth_client(student_a)

    # Draft announcement hidden from students
    c_admin.post(
        "/api/v1/announcements/",
        {"title": "Secret Draft", "body": "Draft body", "status": "DRAFT", "priority": "NORMAL"},
        format="json",
    )
    assert Announcement.objects.count() == 1
    st_list = c_student.get("/api/v1/announcements/")
    assert st_list.status_code == 200
    results = st_list.data["results"] if "results" in st_list.data else st_list.data
    assert len(results) == 0

    # Urgent published announcement broadcasts notification to students
    pub = c_admin.post(
        "/api/v1/announcements/",
        {"title": "Urgent Notice", "body": "Office closed Friday.", "status": "PUBLISHED", "priority": "URGENT"},
        format="json",
    )
    assert pub.status_code == 201
    assert Notification.objects.filter(recipient=student_a, notification_type="ANNOUNCEMENT").count() == 1


@pytest.mark.django_db
def test_faq_and_article_view_counters_and_admin_stats(admin_user, student_a, sample_category):
    faq = FAQ.objects.create(category=sample_category, question="When?", answer="30 days prior.", is_published=True)
    art = KnowledgeArticle.objects.create(
        category=sample_category,
        title="Visa Checklist",
        body="Bring passport.",
        status=KnowledgeArticle.Status.PUBLISHED,
        author=admin_user,
    )
    c_student = auth_client(student_a)
    assert c_student.get(f"/api/v1/faqs/{faq.id}/").data["view_count"] == 1
    assert c_student.get(f"/api/v1/articles/{art.id}/").data["view_count"] == 1

    c_admin = auth_client(admin_user)
    stats = c_admin.get("/api/v1/admin/statistics/")
    assert stats.status_code == 200
    assert stats.data["kpis"]["total_faqs"] == 1
    assert stats.data["kpis"]["total_articles"] == 1


@pytest.mark.django_db
def test_admin_cannot_deactivate_self(admin_user):
    c_admin = auth_client(admin_user)
    res = c_admin.patch(f"/api/v1/admin/users/{admin_user.id}/", {"is_active": False}, format="json")
    assert res.status_code == 400
    admin_user.refresh_from_db()
    assert admin_user.is_active is True


@pytest.mark.django_db
def test_csv_export_formula_injection_sanitized(admin_user, student_a, sample_category):
    ServiceRequest.objects.create(
        student=student_a,
        category=sample_category,
        subject="=HYPERLINK('http://evil.test')",
        description="Formula injection test",
    )
    c_admin = auth_client(admin_user)
    res = c_admin.get("/api/v1/requests/export-csv/")
    assert res.status_code == 200
    body = res.content.decode("utf-8")
    assert "'=HYPERLINK" in body


@pytest.mark.django_db
def test_profile_update_and_change_password(api_client, student_a):
    c_a = auth_client(student_a)
    upd = c_a.patch("/api/v1/auth/me/", {"full_name": "Alice Updated", "nationality": "Malaysia"}, format="json")
    assert upd.status_code == 200
    assert upd.data["full_name"] == "Alice Updated"

    bad = c_a.post(
        "/api/v1/auth/change-password/",
        {"current_password": "WrongPassword!", "new_password": "NewStrongPassword99!"},
        format="json",
    )
    assert bad.status_code == 400

    ok = c_a.post(
        "/api/v1/auth/change-password/",
        {
            "current_password": "StudentPassword123!",
            "new_password": "NewStrongPassword99!",
            "new_password_confirm": "NewStrongPassword99!",
        },
        format="json",
    )
    assert ok.status_code == 200
    login = api_client.post(
        "/api/v1/auth/login/",
        {"username": "student_a", "password": "NewStrongPassword99!"},
        format="json",
    )
    assert login.status_code == 200


@pytest.mark.django_db
def test_file_upload_rejects_disallowed_extension(student_a, sample_category):
    from django.core.files.uploadedfile import SimpleUploadedFile

    c_a = auth_client(student_a)
    bad_file = SimpleUploadedFile("payload.exe", b"MZ-fake", content_type="application/octet-stream")
    res = c_a.post(
        "/api/v1/requests/",
        {
            "category": sample_category.id,
            "subject": "Bad upload",
            "description": "Trying executable upload",
            "file": bad_file,
        },
        format="multipart",
    )
    assert res.status_code == 400


@pytest.mark.django_db
def test_notifications_mark_read_and_all_read(student_a):
    n1 = Notification.objects.create(recipient=student_a, title="N1", message="First")
    Notification.objects.create(recipient=student_a, title="N2", message="Second")
    c_a = auth_client(student_a)
    assert c_a.get("/api/v1/notifications/unread-count/").data["unread_count"] == 2
    assert c_a.post(f"/api/v1/notifications/{n1.id}/read/").status_code == 200
    assert c_a.get("/api/v1/notifications/unread-count/").data["unread_count"] == 1
    assert c_a.post("/api/v1/notifications/mark-all-read/").status_code == 200
    assert c_a.get("/api/v1/notifications/unread-count/").data["unread_count"] == 0


@pytest.mark.django_db
def test_audit_log_recorded_on_admin_service_create(admin_user, sample_category):
    c_admin = auth_client(admin_user)
    res = c_admin.post(
        "/api/v1/services/",
        {"category": sample_category.id, "title": "New Audit Test Service", "description": "Testing audit trail."},
        format="json",
    )
    assert res.status_code == 201
    logs = c_admin.get("/api/v1/admin/audit-logs/")
    assert logs.status_code == 200
    items = logs.data["results"] if "results" in logs.data else logs.data
    assert any(item["action"] == "SERVICE_CREATED" for item in items)


@pytest.mark.django_db
def test_support_chat_isolation_reply_and_7_day_retention(admin_user, student_a, student_b):
    from datetime import timedelta
    from django.utils import timezone
    from apps.notifications.models import SupportMessage

    c_a = auth_client(student_a)
    c_b = auth_client(student_b)
    c_admin = auth_client(admin_user)

    # Student A sends message
    r1 = c_a.post("/api/v1/support-chat/messages/", {"body": "Need help with PSB form"}, format="json")
    assert r1.status_code == 201
    # Student B sees empty thread (strict isolation)
    assert len(c_b.get("/api/v1/support-chat/messages/").data["messages"]) == 0

    # Admin sees thread & replies
    threads = c_admin.get("/api/v1/admin/support-chat/threads/")
    assert threads.status_code == 200
    assert any(t["student_id"] == student_a.id for t in threads.data)
    rep = c_admin.post(f"/api/v1/admin/support-chat/threads/{student_a.id}/", {"body": "Visit Room 108!"}, format="json")
    assert rep.status_code == 201

    # Unread count increments for Student A, then clears with mark_read=1
    assert c_a.get("/api/v1/support-chat/unread-count/").data["unread_count"] == 1
    assert len(c_a.get("/api/v1/support-chat/messages/?mark_read=1").data["messages"]) == 2
    assert c_a.get("/api/v1/support-chat/unread-count/").data["unread_count"] == 0

    # Insert an expired message (> 7 days old) and verify it is permanently purged & never returned
    SupportMessage.objects.create(
        student=student_a,
        sender=student_a,
        is_from_staff=False,
        body="Expired secret message",
        expires_at=timezone.now() - timedelta(minutes=5),
    )
    res_after = c_a.get("/api/v1/support-chat/messages/")
    bodies = [m["body"] for m in res_after.data["messages"]]
    assert "Expired secret message" not in bodies
    assert not SupportMessage.objects.filter(body="Expired secret message").exists()


@pytest.mark.django_db
def test_support_chat_rich_media_all_5_types(admin_user, student_a):
    from django.core.files.uploadedfile import SimpleUploadedFile

    c_a = auth_client(student_a)
    c_admin = auth_client(admin_user)

    # 1. text
    assert c_a.post("/api/v1/support-chat/messages/", {"body": "Hello!"}, format="json").status_code == 201
    # 2. image
    img = SimpleUploadedFile("snap.png", b"\x89PNG\r\n\x1a\nfake", content_type="image/png")
    r_img = c_a.post("/api/v1/support-chat/messages/", {"message_type": "image", "attachment": img, "body": "My photo"}, format="multipart")
    assert r_img.status_code == 201
    assert r_img.data["attachment_url"].startswith("/media/")
    # 3. file
    doc = SimpleUploadedFile("form.pdf", b"%PDF-1.4\n%%EOF", content_type="application/pdf")
    r_doc = c_a.post("/api/v1/support-chat/messages/", {"message_type": "file", "attachment": doc}, format="multipart")
    assert r_doc.status_code == 201
    assert r_doc.data["attachment_name"] == "form.pdf"
    # 4. voice
    aud = SimpleUploadedFile("note.webm", b"\x1a\x45\xdf\xa3fake", content_type="audio/webm")
    r_aud = c_admin.post(
        f"/api/v1/admin/support-chat/threads/{student_a.id}/",
        {"message_type": "voice", "attachment": aud, "voice_duration": "12"},
        format="multipart",
    )
    assert r_aud.status_code == 201
    assert r_aud.data["voice_duration"] == 12
    # 5. sticker
    r_stk = c_admin.post(
        f"/api/v1/admin/support-chat/threads/{student_a.id}/",
        {"message_type": "sticker", "sticker_id": "greet_wave"},
        format="json",
    )
    assert r_stk.status_code == 201
    assert r_stk.data["sticker_id"] == "greet_wave"

    # Disallowed extension returns 400 (never 500)
    bad = SimpleUploadedFile("bad.exe", b"MZ", content_type="application/octet-stream")
    assert c_a.post("/api/v1/support-chat/messages/", {"message_type": "file", "attachment": bad}, format="multipart").status_code == 400

    # Admin thread preview shows WhatsApp-style Sticker label
    threads = c_admin.get("/api/v1/admin/support-chat/threads/")
    match = [t for t in threads.data if t["student_id"] == student_a.id][0]
    assert "Sticker" in match["last_message_body"]


@pytest.mark.django_db
def test_webrtc_call_signaling_and_chat_log(admin_user, student_a, student_b):
    from apps.notifications.models import SupportMessage

    c_a = auth_client(student_a)
    c_b = auth_client(student_b)
    c_admin = auth_client(admin_user)

    # Student starts outgoing audio call
    started = c_a.post("/api/v1/calls/start/", {"sdp_offer": "v=0 offer"}, format="json")
    assert started.status_code == 201
    call_id = started.data["id"]

    # Admin sees incoming call; Student B does NOT
    assert c_admin.get("/api/v1/calls/active/").data["incoming_call"]["id"] == call_id
    assert c_b.get("/api/v1/calls/active/").data["incoming_call"] is None
    assert c_b.get(f"/api/v1/calls/{call_id}/").status_code == 404

    # ICE candidate exchange
    assert c_a.post(f"/api/v1/calls/{call_id}/ice/", {"candidate": {"candidate": "a=ice1"}}, format="json").status_code == 201
    assert len(c_admin.get(f"/api/v1/calls/{call_id}/").data["remote_candidates"]) == 1

    # Admin answers with SDP answer
    ans = c_admin.post(f"/api/v1/calls/{call_id}/answer/", {"sdp_answer": "v=0 answer"}, format="json")
    assert ans.status_code == 200
    assert ans.data["status"] == "accepted"

    # End call logs WhatsApp-style call bubble in SupportMessage
    ended = c_a.post(f"/api/v1/calls/{call_id}/end/", {"status": "ended", "duration_seconds": 95}, format="json")
    assert ended.status_code == 200
    assert SupportMessage.objects.filter(student=student_a, message_type="call").exists()

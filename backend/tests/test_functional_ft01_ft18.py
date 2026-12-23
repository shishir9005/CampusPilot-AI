"""Functional acceptance test suite covering FT01–FT18 for CampusPilot-AI."""
import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.knowledge_base.models import KnowledgeArticle
from apps.requests.models import ServiceRequest
from apps.services.models import Service, ServiceCategory


def _auth(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.fixture
def admin_user(db):
    return User.objects.create_superuser(
        username="ft_admin",
        email="ft_admin@test.edu.cn",
        password="AdminStrongPassword123!",
        full_name="FT Admin",
    )


@pytest.fixture
def student_a(db):
    return User.objects.create_user(
        username="ft_student_a",
        email="ft_a@test.edu.cn",
        password="StudentStrongPassword123!",
        full_name="FT Student A",
        role=User.Role.STUDENT,
    )


@pytest.fixture
def student_b(db):
    return User.objects.create_user(
        username="ft_student_b",
        email="ft_b@test.edu.cn",
        password="StudentStrongPassword123!",
        full_name="FT Student B",
        role=User.Role.STUDENT,
    )


@pytest.fixture
def category(db):
    return ServiceCategory.objects.create(
        name="FT Visa Services",
        slug="ft-visa-services",
        description="Visa guidance and residence permit services",
    )


@pytest.fixture
def service(db, category, admin_user):
    return Service.objects.create(
        category=category,
        title="FT Residence Permit Renewal",
        summary="Support letter and renewal guide",
        description="Step-by-step residence permit renewal instructions.",
        created_by=admin_user,
    )


@pytest.mark.django_db
def test_ft01_register_student_without_staff_privileges():
    client = APIClient()
    res = client.post(
        "/api/v1/auth/register/",
        {
            "username": "ft01_student",
            "email": "ft01@test.edu.cn",
            "password": "SafePassword123!",
            "password_confirm": "SafePassword123!",
            "full_name": "FT01 Student",
        },
        format="json",
    )
    assert res.status_code == 201
    user = User.objects.get(username="ft01_student")
    assert user.role == User.Role.STUDENT
    assert user.is_staff is False
    assert user.is_superuser is False


@pytest.mark.django_db
def test_ft02_register_with_supplied_admin_role_rejected():
    client = APIClient()
    res = client.post(
        "/api/v1/auth/register/",
        {
            "username": "ft02_bad",
            "email": "ft02@test.edu.cn",
            "password": "SafePassword123!",
            "role": "ADMIN",
            "is_staff": True,
        },
        format="json",
    )
    assert res.status_code == 400
    assert not User.objects.filter(username="ft02_bad").exists()


@pytest.mark.django_db
def test_ft03_login_logout_revoked_refresh_refused(student_a):
    client = APIClient()
    login = client.post(
        "/api/v1/auth/login/",
        {"username": "ft_student_a", "password": "StudentStrongPassword123!"},
        format="json",
    )
    assert login.status_code == 200
    access = login.data["access"]
    refresh = login.data["refresh"]

    authed = APIClient()
    authed.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
    logout = authed.post("/api/v1/auth/logout/", {"refresh": refresh}, format="json")
    assert logout.status_code == 204

    replay = client.post("/api/v1/auth/refresh/", {"refresh": refresh}, format="json")
    assert replay.status_code == 401


@pytest.mark.django_db
def test_ft04_protected_api_without_token_returns_401():
    client = APIClient()
    res = client.get("/api/v1/requests/")
    assert res.status_code == 401


@pytest.mark.django_db
def test_ft05_admin_api_as_student_returns_403(student_a):
    c = _auth(student_a)
    res = c.get("/api/v1/admin/statistics/")
    assert res.status_code == 403


@pytest.mark.django_db
def test_ft06_search_service_directory_returns_matches(student_a, service):
    c = _auth(student_a)
    res = c.get("/api/v1/services/?search=Residence")
    assert res.status_code == 200
    items = res.data["results"] if "results" in res.data else res.data
    assert any(item["id"] == service.id for item in items)


@pytest.mark.django_db
def test_ft07_open_service_detail_displays_content_and_category(student_a, service, category):
    c = _auth(student_a)
    res = c.get(f"/api/v1/services/{service.id}/")
    assert res.status_code == 200
    assert res.data["title"] == service.title
    assert res.data["category"] == category.id
    assert res.data["category_name"] == category.name


@pytest.mark.django_db
def test_ft08_submit_request_once_creates_one_pending_ticket(student_a, category, service):
    c = _auth(student_a)
    res = c.post(
        "/api/v1/requests/",
        {
            "category": category.id,
            "service": service.id,
            "subject": "FT08 Permit Request",
            "description": "Need visa renewal letter.",
        },
        format="json",
    )
    assert res.status_code == 201
    assert res.data["status"] == "PENDING"
    assert ServiceRequest.objects.filter(student=student_a, subject="FT08 Permit Request").count() == 1


@pytest.mark.django_db
def test_ft09_submit_same_confirmation_twice_creates_one_ticket(student_a, category):
    c = _auth(student_a)
    payload = {
        "category": category.id,
        "subject": "FT09 Duplicate Check",
        "description": "Testing idempotency key.",
        "idempotency_key": "ft09-same-key",
    }
    r1 = c.post("/api/v1/requests/", payload, format="json")
    r2 = c.post("/api/v1/requests/", payload, format="json")
    assert r1.status_code == 201
    assert r2.status_code == 200
    assert r1.data["id"] == r2.data["id"]
    assert ServiceRequest.objects.filter(student=student_a, idempotency_key="ft09-same-key").count() == 1


@pytest.mark.django_db
def test_ft10_open_another_students_ticket_returns_404(student_a, student_b, category):
    req = ServiceRequest.objects.create(
        student=student_a, category=category, subject="FT10 Private", description="Private ticket."
    )
    res = _auth(student_b).get(f"/api/v1/requests/{req.id}/")
    assert res.status_code == 404


@pytest.mark.django_db
def test_ft11_edit_pending_own_ticket_persists(student_a, category):
    req = ServiceRequest.objects.create(
        student=student_a, category=category, subject="FT11 Original", description="Original desc."
    )
    c = _auth(student_a)
    res = c.patch(f"/api/v1/requests/{req.id}/", {"subject": "FT11 Updated"}, format="json")
    assert res.status_code == 200
    req.refresh_from_db()
    assert req.subject == "FT11 Updated"


@pytest.mark.django_db
def test_ft12_edit_ticket_after_work_starts_returns_403(student_a, category):
    req = ServiceRequest.objects.create(
        student=student_a,
        category=category,
        subject="FT12 Started",
        description="In progress",
        status=ServiceRequest.Status.UNDER_REVIEW,
    )
    res = _auth(student_a).patch(f"/api/v1/requests/{req.id}/", {"subject": "Should Fail"}, format="json")
    assert res.status_code == 403


@pytest.mark.django_db
def test_ft13_admin_assigns_and_updates_ticket_student_sees_status(admin_user, student_a, category):
    req = ServiceRequest.objects.create(
        student=student_a, category=category, subject="FT13 Assign", description="Assign me"
    )
    upd = _auth(admin_user).patch(
        f"/api/v1/requests/{req.id}/",
        {"assigned_to": admin_user.id, "status": "UNDER_REVIEW", "admin_remarks": "Assigned and reviewing."},
        format="json",
    )
    assert upd.status_code == 200
    seen = _auth(student_a).get(f"/api/v1/requests/{req.id}/")
    assert seen.status_code == 200
    assert seen.data["status"] == "UNDER_REVIEW"
    assert seen.data["assigned_to"] == admin_user.id


@pytest.mark.django_db
def test_ft14_admin_replies_student_sees_after_relogin(admin_user, student_a, category):
    req = ServiceRequest.objects.create(
        student=student_a, category=category, subject="FT14 Reply", description="Need reply"
    )
    rep = _auth(admin_user).post(
        f"/api/v1/requests/{req.id}/comments/",
        {"body": "Please visit Room 204 tomorrow."},
        format="json",
    )
    assert rep.status_code == 201

    fresh = APIClient()
    login = fresh.post(
        "/api/v1/auth/login/",
        {"username": "ft_student_a", "password": "StudentStrongPassword123!"},
        format="json",
    )
    assert login.status_code == 200
    fresh.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")
    seen = fresh.get(f"/api/v1/requests/{req.id}/")
    assert seen.status_code == 200
    assert any("Room 204" in c["body"] for c in seen.data["comments"])


@pytest.mark.django_db
def test_ft15_admin_publishes_article_student_search_finds_it(admin_user, student_a, category):
    art = _auth(admin_user).post(
        "/api/v1/articles/",
        {
            "category": category.id,
            "title": "FT15 Housing Registration Guide",
            "body": "Register within 24 hours at local PSB.",
            "status": "PUBLISHED",
        },
        format="json",
    )
    assert art.status_code == 201
    res = _auth(student_a).get("/api/v1/articles/?search=FT15")
    assert res.status_code == 200
    items = res.data["results"] if "results" in res.data else res.data
    assert any(i["id"] == art.data["id"] for i in items)


@pytest.mark.django_db
def test_ft16_admin_withdraws_article_student_search_excludes_it(admin_user, student_a, category):
    art = KnowledgeArticle.objects.create(
        category=category,
        title="FT16 Withdraw Test",
        body="Temporarily published.",
        status=KnowledgeArticle.Status.PUBLISHED,
        author=admin_user,
    )
    w = _auth(admin_user).patch(f"/api/v1/articles/{art.id}/", {"status": "DRAFT"}, format="json")
    assert w.status_code == 200
    res = _auth(student_a).get("/api/v1/articles/?search=FT16")
    assert res.status_code == 200
    items = res.data["results"] if "results" in res.data else res.data
    assert not any(i["id"] == art.id for i in items)


@pytest.mark.django_db
def test_ft17_submit_request_without_ai_access_manual_path_works(student_a, category, monkeypatch):
    monkeypatch.delenv("OPENROUTER_API_KEY", raising=False)
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    res = _auth(student_a).post(
        "/api/v1/requests/",
        {
            "category": category.id,
            "subject": "FT17 Manual Offline Submission",
            "description": "Submitted without any AI provider configured.",
        },
        format="json",
    )
    assert res.status_code == 201
    assert res.data["status"] == "PENDING"


@pytest.mark.django_db
def test_ft18_ticket_and_reply_persist_across_relogin(admin_user, student_a, category):
    req = _auth(student_a).post(
        "/api/v1/requests/",
        {"category": category.id, "subject": "FT18 Persistence", "description": "Must persist."},
        format="json",
    )
    assert req.status_code == 201
    req_id = req.data["id"]
    rep = _auth(admin_user).post(
        f"/api/v1/requests/{req_id}/comments/",
        {"body": "Persisted admin response."},
        format="json",
    )
    assert rep.status_code == 201

    # Simulate fresh client / post-restart DB fetch
    assert ServiceRequest.objects.filter(pk=req_id, subject="FT18 Persistence").exists()
    fresh = _auth(student_a).get(f"/api/v1/requests/{req_id}/")
    assert fresh.status_code == 200
    assert any(c["body"] == "Persisted admin response." for c in fresh.data["comments"])

from unittest.mock import patch

import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.requests.models import ServiceRequest
from apps.services.models import ServiceCategory

URL = "/api/v1/assistant/ask/"


@pytest.mark.django_db
def test_assistant_boundaries():
    client = APIClient()
    assert client.post(URL, {"question": "hello"}).status_code == 401
    owner = User.objects.create(username="owner", email="owner@example.org")
    other = User.objects.create(username="other", email="other@example.org")
    category = ServiceCategory.objects.create(name="Housing", slug="housing")
    ticket = ServiceRequest.objects.create(student=owner, category=category, subject="AC")
    body = {"question": "status", "request_id": ticket.pk}
    client.force_authenticate(other)
    assert client.post(URL, body).status_code == 404
    client.force_authenticate(owner)
    assert client.post(URL, body).data["status"]["reference_code"] == ticket.reference_code
    assert client.post(URL, {"question": "x"*501}).status_code == 400
    client.force_authenticate(User(role="ADMIN"))
    assert client.post(URL, {"question": "broken AC", "prepare_draft": True}).status_code == 403


@pytest.mark.django_db
def test_private_draft_and_retry():
    pytest.importorskip("mcp")
    client = APIClient()
    user = User.objects.create(username="student", email="student@example.org")
    client.force_authenticate(user)
    category = ServiceCategory.objects.create(name="Housing", slug="housing")
    payload = {"category": category.pk, "subject": "AC", "description": "Broken AC"}
    with patch("apps.assistant.agent.run_turn", return_value={"draft": payload, "answer": None,
                                                              "sources": []}) as turn:
        response = client.post(URL, {"question": "Broken AC room 123", "prepare_draft": True})
        turn.assert_awaited_once_with(user, "repair")
        assert response.data["draft"] == payload
    assert not ServiceRequest.objects.exists()
    payload["idempotency_key"] = "same-confirmation"
    for code in [201, 200]:
        assert client.post("/api/v1/requests/", payload).status_code == code
    assert ServiceRequest.objects.filter(student=user).count() == 1


@pytest.mark.django_db
def test_late_model_failure_preserves_outage_notice():
    pytest.importorskip("mcp")
    client = APIClient()
    client.force_authenticate(User.objects.create(username="student", email="student@example.org"))
    failure = {"answer": None, "sources": [], "draft": None, "notice": "Assistant unavailable."}
    with patch("apps.assistant.agent.run_turn", return_value=failure), \
            patch("apps.assistant.views.search_guidance", return_value={"sources": []}):
        response = client.post(URL, {"question": "Broken AC", "prepare_draft": True})
    assert "unavailable" in response.data["notice"]
    assert "manual request form" in response.data["notice"]
    assert not response.data["draft"] and not ServiceRequest.objects.exists()

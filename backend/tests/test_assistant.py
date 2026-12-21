import asyncio
import os
import subprocess
import sys

import pytest
from django.conf import settings
from django.contrib.auth.models import AnonymousUser
from django.core.exceptions import PermissionDenied
from django.http import Http404

from apps.accounts.models import User
from apps.assistant.tools import get_request_status, prepare_request, search_guidance
from apps.knowledge_base.models import KnowledgeArticle
from apps.requests.models import ServiceRequest
from apps.services.models import ServiceCategory


@pytest.fixture
def category(db):
    return ServiceCategory.objects.create(name="Housing", slug="housing")


def test_status_scope(category):
    owner = User.objects.create(username="owner", email="owner@example.org")
    other = User.objects.create(username="other", email="other@example.org")
    ticket = ServiceRequest.objects.create(student=owner, category=category,
                                           subject="Repair", description="AC")
    expected = {"reference_code": ticket.reference_code, "status": ticket.status}
    assert get_request_status(owner, ticket.pk) == expected
    assert get_request_status(User(role="ADMIN"), ticket.pk) == expected
    with pytest.raises(Http404):
        get_request_status(other, ticket.pk)
    with pytest.raises(PermissionDenied):
        get_request_status(AnonymousUser(), ticket.pk)


def test_draft_only(category):
    assert prepare_request(category.pk, "AC", "No cooling")["requires_confirmation"]
    for subject in (" ", "X" * 181):
        with pytest.raises(ValueError):
            prepare_request(category.pk, subject, "No cooling")
    category.is_active = False
    category.save()
    with pytest.raises(ValueError):
        prepare_request(category.pk, "AC", "No cooling")
    assert not ServiceRequest.objects.exists()


def test_withdrawal(category, settings, tmp_path):
    settings.BASE_DIR = tmp_path
    article = KnowledgeArticle.objects.create(category=category, title="Cooling", body="AC repair",
                                              status="PUBLISHED")
    assert search_guidance("cooling")["sources"][0]["excerpt"] == article.body
    article.status = "DRAFT"
    article.save()
    assert not search_guidance("cooling")["sources"]


@pytest.mark.parametrize("module", ["config.settings.dev", "config.settings.prod"])
def test_real_stdio(tmp_path, monkeypatch, module):
    pytest.importorskip("mcp")
    from apps.assistant.client import tool_session

    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{tmp_path / 'tools.sqlite3'}")
    monkeypatch.setenv("DJANGO_SETTINGS_MODULE", "config.settings.dev")

    def manage(*args):
        subprocess.run([sys.executable, "manage.py", *args], cwd=settings.BASE_DIR,
                       env=os.environ.copy(), check=True, timeout=60)

    manage("migrate", "--noinput")
    manage("shell", "-c", """
from apps.services.models import ServiceCategory
from apps.knowledge_base.models import KnowledgeArticle
c = ServiceCategory.objects.create(pk=1, name="Housing", slug="housing")
KnowledgeArticle.objects.create(category=c, title="Cooling", body="AC repair", status="PUBLISHED")
""")

    async def exercise():
        async with tool_session(User(role="STUDENT")) as call:
            result = await call("search_guidance", {"query": "cooling"})
            assert result["sources"][0]["excerpt"] == "AC repair"
            draft = await call("prepare_request", dict(category_id=1, subject="AC", description="Hot"))
            assert draft["requires_confirmation"]
            with pytest.raises(PermissionDenied):
                await call("submit_request", {})
        async with tool_session(User(role="ADMIN")) as call:
            with pytest.raises(PermissionDenied):
                await call("prepare_request", {})

    monkeypatch.setenv("DJANGO_SETTINGS_MODULE", module)
    monkeypatch.delenv("DJANGO_SECRET_KEY", raising=False)
    asyncio.run(exercise())
    monkeypatch.setenv("DJANGO_SETTINGS_MODULE", "config.settings.dev")
    manage("shell", "-c", "from apps.requests.models import ServiceRequest; assert not ServiceRequest.objects.exists()")

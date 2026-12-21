import asyncio
from contextlib import asynccontextmanager
from unittest.mock import AsyncMock, patch

import pytest
from django.core.exceptions import PermissionDenied

pytest.importorskip("mcp")
from apps.accounts.models import User
from apps.assistant import agent
from apps.knowledge_base.models import KnowledgeArticle
from apps.requests.models import ServiceRequest
from apps.services.models import ServiceCategory


@pytest.fixture
def demo(transactional_db):
    row = agent.DEMOS[0]
    category = ServiceCategory.objects.create(name="Housing", slug=row["category"])
    KnowledgeArticle.objects.create(category=category, title=row["title"], body=row["body"],
                                    status="PUBLISHED")
    source = next(agent.preview())
    call = AsyncMock(side_effect=[{"mode": "test", "sources": [source]},
                                  {"requires_confirmation": True}])

    @asynccontextmanager
    async def session(user):
        yield call

    with patch.object(agent, "tool_session", session), patch.object(agent, "choose") as choose, \
            patch.object(agent, "select_quote") as quote:
        choose.side_effect = ["search_guidance", "prepare_request"]
        quote.return_value = source, source["excerpt"].splitlines()[2]
        yield choose, quote, call


def turn(topic, role="STUDENT"):
    return asyncio.run(agent.run_turn(User(role=role), topic))


def test_budget_and_confirmation(demo):
    choose, quote, call = demo
    result = turn("repair")
    assert result["actions"] == ["search_guidance", "prepare_request"]
    assert result["draft"]["requires_confirmation"]
    assert call.await_count == 2 and choose.call_count + quote.call_count == 3
    assert not ServiceRequest.objects.exists()


def test_no_draft_without_intent(demo):
    assert turn("ac")["draft"] is None
    assert demo[2].await_count == 1
    with pytest.raises(PermissionDenied):
        turn("repair", "ADMIN")
    with pytest.raises(ValueError):
        turn("unapproved personal text")


def test_no_evidence(demo):
    demo[1].return_value = None
    assert turn("price")["answer"] is None
    assert demo[2].await_count == 1


def test_provider_offline(demo):
    demo[0].side_effect = agent.Unavailable("offline")
    result = turn("repair")
    assert result["sources"] and not result["draft"] and result["notice"]
    demo[1].assert_not_called()


def test_withdrawn_during_answer(demo):
    original = demo[1].return_value

    def withdraw(*args):
        KnowledgeArticle.objects.update(status="DRAFT")
        return original

    demo[1].side_effect = withdraw
    result = turn("repair")
    assert not result["sources"] and not result["draft"] and not result["answer"]


def test_status_id_stays_local():
    with patch.object(agent, "choose", return_value="get_request_status") as choose, \
            patch.object(agent, "get_request_status", return_value={"status": "PENDING"}) as status:
        user = User(role="STUDENT")
        result = asyncio.run(agent.run_turn(user, "status", request_id=91823))
        status.assert_called_once_with(user, 91823)
        assert "91823" not in str(choose.call_args)
        assert result["status"]["status"] == "PENDING"

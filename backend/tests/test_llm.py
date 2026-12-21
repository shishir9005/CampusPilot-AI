import json
from unittest.mock import patch

import pytest

from apps.knowledge_base.llm import Unavailable, select_quote


@pytest.fixture
def provider(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "openrouter")
    monkeypatch.setenv("OPENROUTER_API_KEY", "fake")
    monkeypatch.setenv("OPENROUTER_MODEL", "example/test:free")
    with patch("apps.knowledge_base.llm.HTTPSConnection") as client:
        response = client.return_value.getresponse.return_value
        response.status = 200
        yield response


ROWS = [{"excerpt": "Contact housing.", "id": 7}]


def reply(provider, content):
    provider.read.return_value = json.dumps({"choices": [{"message": {"content": content}}]})
    return select_quote("AC?", ROWS)


def test_verified(provider):
    assert reply(provider, '{"source":1,"quote":"Contact housing."}') == (ROWS[0], "Contact housing.")
    assert reply(provider, "{}") is None


@pytest.mark.parametrize("content", ["invalid", '{"source":2,"quote":"Contact housing."}',
                                     '{"source":1,"quote":"Free repairs."}'])
def test_invalid(provider, content):
    with pytest.raises(Unavailable):
        reply(provider, content)


def test_unavailable(provider, monkeypatch):
    provider.status = 429
    with pytest.raises(Unavailable, match="429"):
        select_quote("AC?", ROWS)
    provider.status = 200
    provider.read.side_effect = TimeoutError
    with pytest.raises(Unavailable, match="Provider"):
        select_quote("AC?", ROWS)
    monkeypatch.setenv("OPENROUTER_MODEL", "example/paid")
    with pytest.raises(Unavailable, match="free model"):
        select_quote("AC?", ROWS)


@pytest.mark.django_db
def test_demo_command(provider, monkeypatch):
    from io import StringIO
    from django.core.management import call_command
    from apps.knowledge_base.models import KnowledgeArticle
    from apps.services.models import ServiceCategory

    cat = ServiceCategory.objects.create(name="Housing", slug="housing")
    from pathlib import Path
    data = json.loads((Path(__file__).parents[1] / "apps/knowledge_base/demo_articles.json").read_text())[0]
    article = KnowledgeArticle.objects.create(category=cat, title=data["title"],
                                              body=data["body"], status="PUBLISHED")

    def ask(topic):
        output = StringIO()
        call_command("ask_demo", topic, keywords=True, live=True, stdout=output)
        return output.getvalue()

    assert "No eligible" in ask("weather")
    provider.read.assert_not_called()
    quote = article.body.splitlines()[2]
    message = json.dumps({"source": 1, "quote": quote})
    provider.read.return_value = json.dumps({"choices": [{"message": {"content": message}}]})
    assert f"[Article {article.pk}] {quote}" in ask("ac")

    def withdraw(size):
        KnowledgeArticle.objects.update(status="DRAFT")
        return provider.read.return_value

    provider.read.side_effect = withdraw
    assert "Source changed" in ask("ac")
    KnowledgeArticle.objects.update(status="PUBLISHED")
    monkeypatch.delenv("OPENROUTER_API_KEY")
    assert "Local references only" in ask("ac")


@pytest.mark.parametrize("name,host,path,key,model", [
    (None, "api.groq.com", "/openai/v1/chat/completions", "g-test", "openai/gpt-oss-120b"),
    ("openrouter", "openrouter.ai", "/api/v1/chat/completions", "o-test", "example/test:free"),
])
def test_routing(monkeypatch, name, host, path, key, model):
    monkeypatch.delenv("LLM_PROVIDER", raising=False)
    if name:
        monkeypatch.setenv("LLM_PROVIDER", name)
    monkeypatch.delenv("GROQ_MODEL", raising=False)
    monkeypatch.setenv("GROQ_API_KEY", "g-test")
    monkeypatch.setenv("OPENROUTER_API_KEY", "o-test")
    monkeypatch.setenv("OPENROUTER_MODEL", "example/test:free")
    with patch("apps.knowledge_base.llm.HTTPSConnection") as client:
        connection = client.return_value
        response = connection.getresponse.return_value
        response.status = 200
        assert reply(response, '{"source":1,"quote":"Contact housing."}') == (ROWS[0], "Contact housing.")
        client.assert_called_once_with(host, timeout=15)
        method, endpoint, body, headers = connection.request.call_args.args
        assert (method, endpoint) == ("POST", path)
        assert headers["Authorization"] == "Bearer " + key
        assert json.loads(body)["model"] == model
        assert "g-test" not in body and "o-test" not in body
        if not name:
            assert json.loads(body)["reasoning_effort"] == "low"


def test_no_implicit_switch(monkeypatch):
    monkeypatch.setenv("OPENROUTER_API_KEY", "other")
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    with patch("apps.knowledge_base.llm.HTTPSConnection") as client:
        for name in ("groq", "unknown"):
            monkeypatch.setenv("LLM_PROVIDER", name)
            with pytest.raises(Unavailable):
                select_quote("AC?", ROWS)
        client.assert_not_called()


@pytest.mark.parametrize("model", ["openai/gpt-oss-20b", "openai/gpt-oss-120b", "qwen/qwen3.8-27b"])
def test_groq_options(monkeypatch, model):
    monkeypatch.setenv("LLM_PROVIDER", "groq")
    monkeypatch.setenv("GROQ_API_KEY", "g-test")
    monkeypatch.setenv("GROQ_MODEL", model)
    with patch("apps.knowledge_base.llm.HTTPSConnection") as client:
        connection = client.return_value
        response = connection.getresponse.return_value
        response.status = 200
        assert reply(response, '{"source":1,"quote":"Contact housing."}') == (ROWS[0], "Contact housing.")
        client.assert_called_once_with("api.groq.com", timeout=15)
        _, path, body, headers = connection.request.call_args.args
        assert path == "/openai/v1/chat/completions"
        assert headers["Authorization"] == "Bearer g-test"
        payload = json.loads(body)
        assert payload["model"] == model
        assert payload["reasoning_effort"] == ("none" if model.startswith("qwen/") else "low")
        assert payload["max_completion_tokens"] == (512 if model.startswith("qwen/") else 1024)
        response.status = 429
        with pytest.raises(Unavailable, match="429"):
            select_quote("AC?", ROWS)
        assert client.call_count == 2


def test_unknown_groq_model(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "groq")
    monkeypatch.setenv("GROQ_MODEL", "unknown")
    with patch("apps.knowledge_base.llm.HTTPSConnection") as client:
        with pytest.raises(Unavailable, match="Unsupported Groq"):
            select_quote("AC?", ROWS)
        client.assert_not_called()

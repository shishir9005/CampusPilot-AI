import json
from unittest.mock import patch

import pytest

from apps.knowledge_base.openrouter import Unavailable, select_quote


@pytest.fixture
def provider(monkeypatch):
    monkeypatch.setenv("OPENROUTER_API_KEY", "fake")
    monkeypatch.setenv("OPENROUTER_MODEL", "example/test:free")
    with patch("apps.knowledge_base.openrouter.HTTPSConnection") as client:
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

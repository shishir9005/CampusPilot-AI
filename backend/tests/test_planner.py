from unittest.mock import patch

import pytest

from apps.assistant.planner import ACTIONS, choose
from apps.knowledge_base.llm import Unavailable


def action(name, args="{}"):
    return {"type": "function", "function": {"name": name, "arguments": args}}


@pytest.mark.parametrize("calls", [
    [action("submit_request")], [action("prepare_request")],
    [action("search_guidance")], [action("get_request_status", '{"request_id":1}')],
    [action("get_request_status")] * 2, [{}],
])
def test_rejected_calls(calls):
    with patch("apps.assistant.planner.chat", return_value={"tool_calls": calls}):
        with pytest.raises(Unavailable):
            choose("Demo", ["search_guidance"], {"search_guidance", "get_request_status"})


def test_selection_and_stop():
    with patch("apps.assistant.planner.chat", return_value={"tool_calls": [action("search_guidance")]}) as api:
        assert choose("Demo", [], ACTIONS) == "search_guidance"
        api.return_value = {"content": "STOP"}
        assert choose("Demo", [], ACTIONS) is None

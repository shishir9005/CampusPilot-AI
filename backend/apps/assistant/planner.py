"""Select capabilities only. Django supplies the arguments locally."""
import json

from apps.knowledge_base.llm import Unavailable, chat

ACTIONS = {
    "search_guidance": "Look up published guidance for a campus question before drafting.",
    "prepare_request": "Prepare an editable draft after guidance, only if requested. Never submit.",
    "get_request_status": "Check an existing ticket's status.",
}


def choose(intent, completed, allowed):
    tools = [
        {"type": "function", "function": {
            "name": name, "description": description,
            "parameters": {"type": "object", "properties": {}, "additionalProperties": False},
        }}
        for name, description in ACTIONS.items() if name in allowed and name not in completed
    ]
    if not tools:
        return None
    message = chat([
        {"role": "system", "content": (
            "Choose one tool for the next step or reply STOP if done. "
            "For a draft search first, then prepare after successful search. "
            "Never invent arguments or call two tools. Completed: " + str(completed))},
        {"role": "user", "content": intent},
    ], tools=tools)
    calls = message.get("tool_calls")
    if not calls:
        return None
    try:
        if len(calls) != 1 or calls[0]["type"] != "function":
            raise ValueError
        fn = calls[0]["function"]
        name = fn["name"]
        if name not in ACTIONS or name not in allowed or name in completed:
            raise ValueError
        if json.loads(fn["arguments"]) != {}:
            raise ValueError
    except (KeyError, IndexError, TypeError, ValueError) as exc:
        raise Unavailable("Rejected invalid or repeated action") from exc
    return name

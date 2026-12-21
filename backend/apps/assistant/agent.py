"""Bounded turns for approved demo intents. No student text enters the remote prompt."""
import asyncio

from asgiref.sync import sync_to_async
from django.core.exceptions import PermissionDenied

from apps.knowledge_base.llm import Unavailable, select_quote
from apps.knowledge_base.guidance import DEMOS, QUESTIONS, TOPICS, approved
from apps.knowledge_base.management.commands.export_passages import preview
from apps.services.models import ServiceCategory
from .client import tool_session
from .planner import choose
from .tools import get_request_status

INTENTS = {**QUESTIONS, "repair": QUESTIONS["ac"] + " Prepare a draft for me.",
           "status": "Check the status of my existing ticket."}



@sync_to_async
def current(sources, topic):
    live = {(p["id"], p["part"]): p for p in preview()}
    valid = []
    for source in sources[:3]:
        p = live.get((source["id"], source["part"]))
        if p and p["excerpt"] == source["excerpt"] and p["title"] == source["title"]:
            if approved(p, topic):
                valid.append(p)
    return valid


async def run_turn(user, topic, *, request_id=None):
    if not user.is_authenticated or not user.is_active:
        raise PermissionDenied
    if topic not in INTENTS:
        raise ValueError("Unknown demo topic")
    student = user.role == "STUDENT" and not user.is_admin_role
    if topic == "repair" and not student:
        raise PermissionDenied
    if (topic == "status") != (request_id is not None):
        raise ValueError("Ticket ID required only for status")
    if topic == "status" and (type(request_id) is not int or request_id < 1):
        raise ValueError("Invalid ticket ID")

    done = []
    result = {"actions": done, "sources": [], "answer": None, "draft": None}
    allowed = {"search_guidance", "get_request_status"}
    if student:
        allowed.add("prepare_request")
    try:
        first = await asyncio.to_thread(choose, INTENTS[topic], done, allowed)
    except Unavailable:
        first = None
        result["notice"] = "Model unavailable. Local references only."
    if topic == "status":
        if first == "get_request_status":
            result["status"] = await sync_to_async(get_request_status)(user, request_id)
            done.append(first)
        return result
    if first != "search_guidance" and "notice" not in result:
        return result

    key = "ac" if topic == "repair" else topic
    question = QUESTIONS[key]
    try:
        async with asyncio.timeout(60), tool_session(user) as call:
            data = await call("search_guidance", {"query": question})
            done.append("search_guidance")
            result["mode"] = data["mode"]
            if key not in TOPICS:
                result["notice"] = "No published answer is available for this question."
                return result
            sources = await current(data["sources"], key)
            if not sources:
                result["notice"] = "No matching published demo guidance."
                return result
            if first is None:
                result["sources"] = sources
                return result
            answer = await asyncio.to_thread(select_quote, question, sources)
            if not answer or TOPICS[key][1] not in answer[1].casefold():
                result["notice"] = "The published guidance does not answer this question."
                return result
            passage, quote = answer
            if passage not in await current([passage], key):
                result["notice"] = "Source changed. Please try again."
                return result
            if topic == "repair" and any(
                d["body"] == passage["excerpt"] and d["category"] == "housing-psb-registration"
                for d in DEMOS
            ):
                next_action = await asyncio.to_thread(choose, INTENTS[topic], done, {"prepare_request"})
                if next_action == "prepare_request":
                    category = await ServiceCategory.objects.filter(
                        slug="housing-psb-registration", is_active=True).afirst()
                    if category:
                        result["draft"] = await call(next_action, {
                            "category_id": category.pk, "subject": "Dorm AC repair",
                            "description": "My dorm air conditioner is broken.",
                        })
                        done.append(next_action)
            if passage in await current([passage], key):
                # A category alone can obscure the need for booking confirmation.
                if key == "airport":
                    quote = passage["excerpt"].split("\n\n", 1)[-1]
                result.update(answer=quote, sources=[passage])
            else:
                result["draft"] = None
    except (TimeoutError, OSError, ExceptionGroup, Unavailable):
        result.update(draft=None, notice="Assistant unavailable. Use the portal directly.")
    return result

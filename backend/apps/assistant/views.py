import re

from asgiref.sync import async_to_sync
from rest_framework import serializers
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema

from .tools import get_request_status, search_guidance


class Question(serializers.Serializer):
    question = serializers.CharField(max_length=500)
    request_id = serializers.IntegerField(min_value=1, max_value=2**63-1, required=False)
    prepare_draft = serializers.BooleanField(default=False)


def topic_for(text):
    if re.search(r"\b(ac|air conditioner|air conditioning|cooling)\b", text):
        if re.search(r"\b(costs?|price|fees?|much|charge)\b", text):
            return "price"
        if re.search(r"\b(report|broken|repair|leak\w*|cooling|fix|maintenance|working)\b", text):
            return "ac"
    if re.search(r"\benrol+l?ment certificate\b|proof of enrol", text):
        return "enrollment"
    return None


@extend_schema(request=Question, responses={200: dict})
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def ask(request):
    form = Question(data=request.data)
    form.is_valid(raise_exception=True)
    data = form.validated_data
    question = data["question"]
    result = {"actions": [], "sources": [], "answer": None, "draft": None}
    if "request_id" in data:
        if data["prepare_draft"]:
            raise serializers.ValidationError("Choose status or draft.")
        result["status"] = get_request_status(request.user, data["request_id"])
        result["actions"] = ["get_request_status"]
        return Response(result)

    # Only approved questions can leave the server. Other queries search locally.
    topic = topic_for(question.lower())
    if data["prepare_draft"]:
        if request.user.is_admin_role:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied()
        if topic != "ac":
            raise serializers.ValidationError("Drafts currently support dorm AC repairs only.")
        topic = "repair"
    if topic:
        try:
            from .agent import run_turn
        except ModuleNotFoundError as exc:
            if exc.name != "mcp":
                raise
        else:
            result = async_to_sync(run_turn)(request.user, topic)
            if result["answer"] or result["sources"]:
                return Response(result)
            if "notice" not in result:
                result["notice"] = "No supported answer found."
            if "unavailable" not in result["notice"].lower():
                return Response(result)
    matches = search_guidance(question)
    result.update(matches, actions=["search_guidance"], draft=None, answer=None)
    result["notice"] = ("Related articles only. Check the source for your specific question."
                        if matches["sources"] else "No matching guidance found.")
    return Response(result)

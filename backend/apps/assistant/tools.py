from io import StringIO

from django.core.exceptions import PermissionDenied
from django.http import Http404

from apps.knowledge_base.management.commands.search_articles import Command as Search
from apps.knowledge_base.management.commands.export_passages import preview
from apps.requests.models import ServiceRequest
from apps.requests.serializers import ServiceRequestCreateSerializer
from apps.services.models import ServiceCategory


def search_guidance(query: str) -> dict[str, object]:
    """Find up to three current published excerpts. A match alone cannot establish a policy."""
    if not query.strip() or len(query) > 500:
        raise ValueError("Provide a question of 1 to 500 characters")
    output = StringIO()
    search = Search(stdout=output, stderr=StringIO())
    hits = next(iter(search.retrieve([query.strip()], False)))
    current = list(preview())
    return {"mode": output.getvalue().strip(),
            "sources": [p for p, _ in hits if p in current]}


def prepare_request(category_id: int, subject: str, description: str) -> dict[str, object]:
    """Validate an editable student draft. Never submit or save a request."""
    if not ServiceCategory.objects.filter(pk=category_id, is_active=True).exists():
        raise ValueError("Choose an active category")
    if len(subject) > 180 or not description.strip():
        raise ValueError("Check subject length and description")
    form = ServiceRequestCreateSerializer(data={
        "category": category_id, "subject": subject, "description": description,
    })
    if not form.is_valid():
        raise ValueError("Invalid request fields")
    return {"category": category_id, "subject": form.validated_data["subject"],
            "description": form.validated_data["description"], "requires_confirmation": True}


def get_request_status(user, request_id: int) -> dict[str, object]:
    """Django only. Pass request.user, never a model-provided identity."""
    if not user.is_authenticated or not user.is_active:
        raise PermissionDenied
    tickets = ServiceRequest.objects.all()
    if not user.is_admin_role:
        tickets = tickets.filter(student=user)
    result = tickets.filter(pk=request_id).values("reference_code", "status").first()
    if result is None:
        raise Http404
    return result

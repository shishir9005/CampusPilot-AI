import json

from django.conf import settings
from django.core.management.base import BaseCommand

from apps.knowledge_base.models import KnowledgeArticle


def passages(body, limit=800):
    remaining = body.strip()
    while len(remaining) > limit:
        for separator in ("\n## ", "\n\n", "\n", " "):
            end = remaining.rfind(separator, 1, limit + 1)
            if end > 0:
                break
        else:
            end = limit
        yield remaining[:end].rstrip()
        remaining = remaining[end:].lstrip()
    if remaining:
        yield remaining


def preview():
    articles = KnowledgeArticle.objects.filter(
        status=KnowledgeArticle.Status.PUBLISHED
    ).order_by("pk").values("id", "title", "updated_at", "body")
    for article in articles:
        body = article.pop("body")
        for number, excerpt in enumerate(passages(body), 1):
            yield {**article, "part": number, "excerpt": excerpt}


class Command(BaseCommand):
    help = "Export published knowledge passages for local embedding."

    def handle(self, **options):
        folder = settings.BASE_DIR / ".rag"
        folder.mkdir(exist_ok=True)
        rows = list(preview())
        for row in rows:
            row["updated_at"] = row["updated_at"].isoformat()
        (folder / "passages.json").write_text(json.dumps(rows), encoding="utf-8")
        self.stdout.write(f"Exported {len(rows)} passages")

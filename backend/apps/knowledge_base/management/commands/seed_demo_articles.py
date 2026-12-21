import json
from pathlib import Path

from django.core.management.base import BaseCommand
from django.db import transaction

from apps.knowledge_base.models import KnowledgeArticle
from apps.services.models import ServiceCategory


class Command(BaseCommand):
    help = "Add seven published demo articles after seed_demo_data. Preserve existing titles."

    @transaction.atomic
    def handle(self, **options):
        source = Path(__file__).resolve().parents[2] / "demo_articles.json"
        created = 0
        for fields in json.loads(source.read_text(encoding="utf-8")):
            category = ServiceCategory.objects.get(slug=fields.pop("category"), is_active=True)
            if KnowledgeArticle.objects.filter(title=fields["title"]).exists():
                continue
            KnowledgeArticle.objects.create(
                category=category, status=KnowledgeArticle.Status.PUBLISHED, **fields
            )
            created += 1
        self.stdout.write(f"Added {created} demo articles")

"""Explicit demo intents only. No student input or arbitrary database text leaves Django."""
import json
from pathlib import Path

from django.core.management.base import BaseCommand

from apps.knowledge_base.openrouter import Unavailable, select_quote
from .export_passages import preview
from .search_articles import Command as Search


QUESTIONS = {
    "ac": "How do I report a broken dorm air conditioner?",
    "price": "How much does AC repair cost?",
    "enrollment": "How do I request an enrollment certificate?",
    "weather": "What is tomorrow's weather?",
}


class Command(BaseCommand):
    help = "Retrieve demo guidance locally. Use --live to contact OpenRouter."

    def add_arguments(self, parser):
        parser.add_argument("topic", choices=QUESTIONS)
        parser.add_argument("--keywords", action="store_true")
        parser.add_argument("--live", action="store_true")

    def handle(self, topic, keywords, live, **options):
        question = QUESTIONS[topic]
        search = Search(stdout=self.stdout, stderr=self.stderr)
        hits = next(iter(search.retrieve([question], keywords)))
        source = Path(__file__).resolve().parents[2] / "demo_articles.json"
        allowed = {r["body"] for r in json.loads(source.read_text(encoding="utf-8"))}
        passages = [p for p, _ in hits if p["excerpt"] in allowed]
        if not passages:
            self.stdout.write("No eligible demo guidance found.")
            return
        if live:
            try:
                answer = select_quote(question, passages)
            except Unavailable as error:
                self.stdout.write(f"OpenRouter unavailable ({error}).")
            else:
                if answer is None:
                    self.stdout.write("No supported answer found.")
                    return
                passage, quote = answer
                if passage in preview():
                    self.stdout.write(f"[Article {passage['id']}] {quote}")
                else:
                    self.stdout.write("Source changed. Please try again.")
                return
        self.stdout.write("Local references only. No generated answer.")
        current = list(preview())
        for passage in passages:
            if passage in current:
                self.stdout.write(f"[Article {passage['id']}] {passage['title']}")

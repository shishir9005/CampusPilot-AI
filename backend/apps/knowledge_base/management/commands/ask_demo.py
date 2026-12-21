"""Explicit demo intents only. No student input or arbitrary database text leaves Django."""
from apps.knowledge_base.guidance import QUESTIONS, TOPICS, approved

from django.core.management.base import BaseCommand

from apps.knowledge_base.llm import Unavailable, select_quote
from .export_passages import preview
from .search_articles import Command as Search


class Command(BaseCommand):
    help = "Retrieve demo guidance locally. Use --live to contact the configured provider."

    def add_arguments(self, parser):
        parser.add_argument("topic", choices=QUESTIONS)
        parser.add_argument("--keywords", action="store_true")
        parser.add_argument("--live", action="store_true")

    def handle(self, topic, keywords, live, **options):
        question = QUESTIONS[topic]
        search = Search(stdout=self.stdout, stderr=self.stderr)
        hits = next(iter(search.retrieve([question], keywords)))
        passages = [p for p, _ in hits if approved(p, topic) and topic in TOPICS]
        if not passages:
            self.stdout.write("No eligible demo guidance found.")
            return
        if live:
            try:
                answer = select_quote(question, passages)
            except Unavailable as error:
                self.stdout.write(f"LLM unavailable ({error}).")
            else:
                if not answer or TOPICS[topic][1] not in answer[1].casefold():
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

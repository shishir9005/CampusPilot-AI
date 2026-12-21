from apps.knowledge_base.guidance import QUESTIONS
import json

from asgiref.sync import async_to_sync
from django.core.management.base import BaseCommand
from django.core.serializers.json import DjangoJSONEncoder


class Command(BaseCommand):
    help = "Run one live agent turn as a fictional student with no database identity."

    def add_arguments(self, parser):
        parser.add_argument("topic", choices=[*QUESTIONS, "repair"])

    def handle(self, topic, **options):
        from apps.accounts.models import User
        from apps.assistant.agent import run_turn

        result = async_to_sync(run_turn)(User(role="STUDENT"), topic)
        self.stdout.write(json.dumps(result, cls=DjangoJSONEncoder, indent=2))

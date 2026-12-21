"""Compare quote selection on identical, pinned demo evidence."""
import hashlib
import json
import os
from pathlib import Path
from time import monotonic, sleep

from django.core.management.base import BaseCommand, CommandError

from apps.knowledge_base.llm import GROQ_MODELS, Unavailable, select_quote
from .export_passages import preview


def digest(passage):
    return hashlib.sha256(passage["excerpt"].encode()).hexdigest()


class Command(BaseCommand):
    help = "Validate the demo set offline or compare three Groq models with --live."

    def add_arguments(self, parser):
        parser.add_argument("--live", action="store_true")

    def handle(self, live, **options):
        cases = json.loads((Path(__file__).resolve().parents[2] / "benchmark.json").read_text())
        sources = {digest(p): p for p in preview()}
        for case in cases:
            p = sources.get(case["sha256"])
            if not p or (case["expected"] or "") not in p["excerpt"].lower():
                raise CommandError("Missing or changed demo evidence. Check the seeded database.")
        self.stdout.write(f"Verified {len(cases)} cases across {len(set(c['sha256'] for c in cases))} articles.")
        if not live:
            return
        if not os.getenv("GROQ_API_KEY", "").strip():
            raise CommandError("Set GROQ_API_KEY in backend/.env")
        counts = dict.fromkeys(GROQ_MODELS, 0)
        last = None
        for case in cases:
            passage = sources[case["sha256"]]
            for model in GROQ_MODELS:
                if last is not None:
                    sleep(max(0, 7 - (monotonic() - last)))
                if passage not in preview():
                    raise CommandError("Source changed during benchmark.")
                usage = {}
                last = monotonic()
                try:
                    answer = select_quote(case["question"], [passage], groq_model=model, usage=usage)
                except Unavailable as exc:
                    raise CommandError(f"{model}: {exc}. Stopped to conserve quota.") from exc
                elapsed = monotonic() - last
                if passage not in preview():
                    raise CommandError("Source withdrawn during benchmark.")
                expected = case["expected"]
                quote = answer[1] if answer else ""
                passed = expected in quote.lower() if expected else answer is None
                counts[model] += int(passed)
                self.stdout.write(json.dumps(dict(model=model, question=case["question"],
                    article=passage["id"], quote=quote, passed=passed,
                    seconds=round(elapsed, 3), tokens=usage.get("tokens"))))
        for model, count in counts.items():
            self.stdout.write(f"{model} {count}/{len(cases)}")

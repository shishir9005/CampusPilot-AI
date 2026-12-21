"""Offline diagnostic search. Scores measure relevance, not answerability."""
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from .export_passages import preview


# Demo calibration only. Similarity is not evidence for specific claims.
MIN_SCORE = 0.25
MAX_GAP = 0.10


def rank(index, query_vectors, passages):
    import numpy as np

    # Match by revision as well as ID so an old index cannot expose removed text.
    live = {
        (p["id"], p["part"], p["updated_at"].isoformat(), p["title"]): p
        for p in passages
    }
    keys = zip(index["id"], index["part"], index["updated_at"], index["title"])
    valid = [(i, live[key]) for i, key in enumerate(keys) if key in live]
    if not valid:
        raise CommandError("No current passages. Rebuild the index.")
    indices, rows = zip(*valid)
    vectors = index["vectors"][list(indices)]
    if not np.allclose(np.linalg.norm(vectors, axis=1), 1, atol=1e-5):
        raise CommandError("Expected normalized article vectors. Rebuild the index.")
    scores = query_vectors @ vectors.T
    for row in scores:
        cutoff = max(MIN_SCORE, float(row.max()) - MAX_GAP)
        yield [
            (rows[i], float(row[i]))
            for i in np.argsort(-row, kind="stable")[:3]
            if row[i] >= cutoff
        ]


class Command(BaseCommand):
    help = "Show up to three published candidate passages per question."

    def add_arguments(self, parser):
        parser.add_argument("questions", nargs="+")
        parser.add_argument("--excerpts", action="store_true")

    def handle(self, questions, excerpts, **options):
        if any(not q.strip() for q in questions):
            raise CommandError("Enter a non-empty question.")
        path = settings.BASE_DIR / ".rag" / "article_vectors.npz"
        if not path.exists():
            raise CommandError("Run export_passages and embed_articles.py first.")
        import numpy as np
        from sentence_transformers import SentenceTransformer

        with np.load(path, allow_pickle=False) as index:
            name = "sentence-transformers/all-MiniLM-L6-v2"
            if index["model"].item() != name:
                raise CommandError("Unexpected embedding model. Rebuild the index.")
            model = SentenceTransformer(name, device="cpu", local_files_only=True)
            queries = model.encode(questions, normalize_embeddings=True, convert_to_numpy=True)
            for question, hits in zip(questions, rank(index, queries, preview())):
                self.stdout.write(question)
                if not hits:
                    self.stdout.write("No relevant passage found.")
                for passage, score in hits:
                    self.stdout.write(
                        f"  {score:.3f} #{passage['id']}.{passage['part']} {passage['title']}"
                    )
                    if excerpts:
                        self.stdout.write(passage["excerpt"])

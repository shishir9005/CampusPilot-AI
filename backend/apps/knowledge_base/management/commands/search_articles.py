"""Offline diagnostic search. Scores measure relevance, not answerability."""
import os
import re
from zipfile import BadZipFile

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from .export_passages import preview


# Demo calibration only. Similarity is not evidence for specific claims.
MIN_SCORE = 0.25
MAX_GAP = 0.10


def rank(index, query_vectors, passages):
    import numpy as np

    # Build-time vectors have no database IDs. Attach only exact published copies.
    if "excerpt" in index:
        live = {(p["title"], p["excerpt"]): p for p in passages}
        keys = zip(index["title"], index["excerpt"])
    else:
        live = {(p["id"], p["part"], p["updated_at"].isoformat(), p["title"]): p
                for p in passages}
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


STOP = set("a an and are ask about time at can do does for from here how i in is it me my of on or should that the to what when where who with you campus student university".split())
ALIASES = {
    "wireless": "wifi", "studying": "enrollment", "flight": "airport",
    "hospital": "medical", "moved": "moving", "register": "registration",
    "link": "binding", "renew": "renewal", "extend": "extension",
}


def terms(text):
    words = re.findall(r"[a-z0-9]+", text.lower().replace("wi-fi", "wifi"))
    return {ALIASES.get(w, w) for w in words if w not in STOP and len(w) > 1}


def keyword_search(questions, passages):
    documents = [(p, terms(p["title"]), terms(p["excerpt"])) for p in passages]
    for question in questions:
        query = terms(question)
        hits = []
        for passage, title, body in documents:
            score = 2 * len(query & title) + len(query & body)
            if score:
                hits.append((passage, score))
        yield sorted(hits, key=lambda hit: -hit[1])[:3]


class Command(BaseCommand):
    help = "Show up to three published candidate passages per question."

    def add_arguments(self, parser):
        parser.add_argument("questions", nargs="+")
        parser.add_argument("--excerpts", action="store_true")

        parser.add_argument("--keywords", action="store_true", help="Force offline keyword search")

    def handle(self, questions, excerpts, keywords, **options):
        if any(not q.strip() for q in questions):
            raise CommandError("Enter a non-empty question.")
        results = self.retrieve(questions, keywords)
        for question, hits in zip(questions, results):
            self.stdout.write(question)
            if not hits:
                self.stdout.write("No relevant passage found.")
            for passage, score in hits:
                self.stdout.write(
                    f"  {score:.3g} #{passage['id']}.{passage['part']} {passage['title']}"
                )
                if excerpts:
                    self.stdout.write(passage["excerpt"])

    def retrieve(self, questions, keywords):
        passages = list(preview())
        if not keywords:
            try:
                results = self.semantic(questions, passages)
            except (ImportError, OSError, ValueError, RuntimeError, KeyError,
                    IndexError, BadZipFile, EOFError, CommandError) as error:
                self.stderr.write(f"Embeddings unavailable ({type(error).__name__}).")
                keywords = True
        if keywords:
            self.stdout.write("Keyword fallback (offline, weighted word matches)")
            results = keyword_search(questions, passages)
        else:
            self.stdout.write("Semantic search (cosine similarity)")
        return results

    def semantic(self, questions, passages):
        if os.getenv("ENABLE_EMBEDDINGS") == "0":
            raise CommandError("Embeddings disabled.")
        reviewed = os.getenv("REVIEWED_INDEX_ONLY") == "1"
        path = settings.BASE_DIR / ".rag" / ("reviewed_vectors.npz" if reviewed else "article_vectors.npz")
        if not path.exists():
            raise CommandError("Run export_passages and embed_articles.py first.")
        import numpy as np

        with np.load(path, allow_pickle=False) as index:
            name = "sentence-transformers/all-MiniLM-L6-v2"
            if index["model"].item() != name:
                raise CommandError("Unexpected embedding model. Rebuild the index.")
            # A fresh MCP process can rank fixed questions without loading PyTorch.
            known = index["questions"].tolist() if "questions" in index else []
            if "query_vectors" in index and all(q in known for q in questions):
                queries = index["query_vectors"][[known.index(q) for q in questions]]
            else:
                if reviewed:
                    raise CommandError("Question outside the reviewed index.")
                from sentence_transformers import SentenceTransformer
                model = SentenceTransformer(name, device="cpu", local_files_only=True)
                queries = model.encode(questions, normalize_embeddings=True, convert_to_numpy=True)
            return list(rank(index, queries, passages))

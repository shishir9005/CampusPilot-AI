"""Encode the exported demo articles locally and verify the saved index."""
import argparse
import json
from pathlib import Path
import numpy as np
from sentence_transformers import SentenceTransformer

from apps.knowledge_base.guidance import TOPICS, DEMOS

folder = Path(__file__).resolve().parent / ".rag"
folder.mkdir(exist_ok=True)
parser = argparse.ArgumentParser()
parser.add_argument("--download", action="store_true", help="Allow model download")
parser.add_argument("--reviewed", action="store_true", help="Build from reviewed guides without database access")
args = parser.parse_args()
if args.reviewed:
    rows = [{"title": d["title"], "excerpt": d["body"]} for d in DEMOS]
else:
    rows = json.loads((folder / "passages.json").read_text())
if not rows:
    raise SystemExit("No passages to index.")
texts = [r["title"] + "\n" + r["excerpt"] for r in rows]
name = "sentence-transformers/all-MiniLM-L6-v2"
model = SentenceTransformer(name, device="cpu", local_files_only=not args.download)
lengths = [len(model.tokenizer(t, truncation=False)["input_ids"]) for t in texts]
print("Longest input / model limit", max(lengths), model.max_seq_length)
if max(lengths) > model.max_seq_length:
    raise ValueError("Shorten passages before embedding to avoid truncation")

vectors = model.encode(texts, normalize_embeddings=True, convert_to_numpy=True)
assert vectors.shape == (len(rows), 384) and np.isfinite(vectors).all()
# The agent sends exactly these reviewed questions through MCP.
questions = [question for question, _ in TOPICS.values()]
query_vectors = model.encode(questions, normalize_embeddings=True, convert_to_numpy=True)
assert query_vectors.shape == (len(questions), 384) and np.isfinite(query_vectors).all()
keys = ("title", "excerpt") if args.reviewed else ("id", "part", "updated_at", "title")
metadata = {key: np.array([r[key] for r in rows]) for key in keys}
path = folder / ("reviewed_vectors.npz" if args.reviewed else "article_vectors.npz")
temporary = path.with_suffix(".tmp.npz")
np.savez_compressed(temporary, vectors=vectors, model=name, questions=questions,
                    query_vectors=query_vectors, **metadata)
with np.load(temporary, allow_pickle=False) as saved:
    assert saved["model"].item() == name
    for key, values in metadata.items():
        np.testing.assert_array_equal(saved[key], values)
    np.testing.assert_array_equal(saved["query_vectors"], query_vectors)
    np.testing.assert_array_equal(saved["questions"], questions)
    restored = saved["vectors"]
    np.testing.assert_array_equal(restored, vectors)
    np.testing.assert_allclose(np.linalg.norm(restored, axis=1), 1, atol=1e-5)
    print(len(rows), restored.shape, restored.dtype)
temporary.replace(path)
print("Verified", path.name, path.stat().st_size, "bytes")

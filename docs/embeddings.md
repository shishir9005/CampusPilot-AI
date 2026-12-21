# Local knowledge index

Run from `backend/` in a Python 3.12 environment with the backend requirements installed. Use a fresh local demo database only. The seed commands publish sample guidance. Review university policies before real use.

```sh
export DB_ENGINE=sqlite
python manage.py migrate
python manage.py seed_demo_data
python manage.py seed_demo_articles
python manage.py export_passages
python -m pip install -r requirements-ai.txt
python embed_articles.py --download
```

The first embedding run can download all-MiniLM-L6-v2. With the model cached, omit `--download` for local operation. AI dependencies are optional for the web server.

The seven additional articles supplement the three original examples. Matching titles are skipped so edits and drafts are preserved. The exporter reads published articles only, splitting long bodies at section or word boundaries where possible. Each title and passage is encoded together. The script stops if a passage exceeds the model token limit.

Expect 10 passages and a (10, 384) float32 matrix on a fresh demo database. The script checks unit lengths and reloads the compressed NumPy file to verify vectors and metadata. Database IDs may vary.

Keep `.rag/passages.json` and `.rag/article_vectors.npz` local. After edits, deletions or visibility changes, rerun the export and embedding commands before using the index. Discard stale files if a rebuild fails. Future retrieval must recheck publication status and revision against Django before quoting a passage. This step builds the index only.

## Check semantic relevance

Run `python manage.py search_articles "My room isn't cooling properly" --excerpts`.
The local demo keeps up to three passages scoring at least 0.25 and within 0.10 of the best cosine score. These provisional cutoffs separate the initial weather and library examples from the ten topic queries. Re-evaluate them with new questions before deployment.

A result is a candidate source only. The repair guide matches an AC price question but provides no price. An answer must cite actual evidence or acknowledge missing information.

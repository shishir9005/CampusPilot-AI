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

The index also stores normalized MiniLM vectors for the ten fixed questions in `guidance.py`. Run `python embed_articles.py` again after updating those questions or upgrading from an older index. For exact matches, MCP skips loading the encoder and still ranks current published passages by cosine similarity. Other queries and older indexes use the local encoder when available. Student questions and generated answers are never saved in the index.

The seven additional articles supplement the three original examples. Matching titles are skipped so edits and drafts are preserved. The exporter reads published articles only, splitting long bodies at section or word boundaries where possible. Each title and passage is encoded together. The script stops if a passage exceeds the model token limit.

Expect 10 passages and a (10, 384) float32 matrix on a fresh demo database. The script checks unit lengths and reloads the compressed NumPy file to verify vectors and metadata. Database IDs may vary.

Keep `.rag/passages.json` and `.rag/article_vectors.npz` local. After edits, deletions or visibility changes, rerun the export and embedding commands before using the index. Discard stale files if a rebuild fails. Future retrieval must recheck publication status and revision against Django before quoting a passage. This step builds the index only.

## Check semantic relevance

Run `python manage.py search_articles "My room isn't cooling properly" --excerpts`.
The local demo keeps up to three passages scoring at least 0.25 and within 0.10 of the best cosine score. These provisional cutoffs separate the initial weather and library examples from the ten topic queries. Re-evaluate them with new questions before deployment.

A result is a candidate source only. The repair guide matches an AC price question but provides no price. An answer must cite actual evidence or acknowledge missing information.

## Check offline keyword fallback

Run `python manage.py search_articles --keywords "My room isn't cooling properly"` to force keyword mode. Missing AI packages, a missing model or an unavailable index also trigger this mode. It reads published passages from Django without loading an embedding model. A successful semantic search with no relevant hits stays empty.

The command labels the mode. English keyword matching ignores common words and maps a small set of synonyms. Each distinct matched term earns two points in the title and one in the body. These points are separate from cosine scores. Test new phrasing because keyword overlap can miss paraphrases or return incidental matches.

This command runs on the portal server. A browser still needs access to that server. The student UI will need to display the fallback label when search is connected.

## Groq and OpenRouter demo

From the configured backend, run `python manage.py ask_demo ac` for local references or add `--keywords` to skip the embedding model. The other fixed topics are `enrollment`, `price` and `weather`.

Choose one provider in the ignored `backend/.env`. Set only its key. Never commit credentials. Existing OpenRouter installations must explicitly select OpenRouter.

| Setting | Groq (default) | OpenRouter |
|---|---|---|
| LLM_PROVIDER | groq | openrouter |
| Key variable | GROQ_API_KEY | OPENROUTER_API_KEY |
| Model | GROQ_MODEL=openai/gpt-oss-120b | OPENROUTER_MODEL=z-ai/glm-5.3:free |

For GPT-OSS 20B, keep `LLM_PROVIDER=groq` and change only `GROQ_MODEL=openai/gpt-oss-20b`. It uses the same Groq key. Use `GROQ_MODEL=qwen/qwen3.8-27b` for Qwen. GPT-OSS uses low reasoning effort with a 1,024-token completion budget. Qwen uses direct answers with a 512-token budget.

Check Groq account limits before live use. The Groq model ID does not enforce a free billing plan. OpenRouter accepts only explicit :free IDs. There is no automatic provider switching.

Run `python manage.py ask_demo ac --live` to send the fixed question and up to three matching demo passages to the selected service and its inference provider. Only reviewed title and body pairs from starter_articles.json and demo_articles.json qualify. Adding `--keywords` changes local retrieval only. Remove `--live` for an offline run.

One request asks for an exact quote or an empty object. Django checks the quote against the cited source and checks the current published revision again. These checks verify provenance, not relevance. For price, check that the model declines instead of quoting unrelated guidance. Provider errors return local references only. This command does not perform tool selection or create tickets.

## Compare three Groq models

1. Create a project key at [GroqCloud](https://console.groq.com/keys). Put it after `GROQ_API_KEY=` in the ignored `backend/.env`. Keep GPT-OSS 120B as default. To try a single alternative, set `GROQ_MODEL` to `openai/gpt-oss-20b` or `qwen/qwen3.8-27b`. OpenRouter stays an explicit secondary provider.
2. In the seeded backend with the same database settings as above, run `python manage.py benchmark_groq`. The offline check verifies matching published article bodies by SHA-256 and checks expected phrases. No key is needed.
3. Run `python manage.py benchmark_groq --live` to send 33 requests to Groq. It overrides provider and model for each call without changing your settings. Allow about four minutes and check your account limits first. A provider or validation error stops the run.
4. Review the quotes, elapsed seconds and reported total tokens per response. Each model gets the same ten single-passage questions and one unsupported price question. A point means the verified quote contains the expected phrase or the model declined the price question. Inspect relevance manually. This isolates quote selection from retrieval and tool calling. A perfect phrase score alone does not prove factual accuracy.

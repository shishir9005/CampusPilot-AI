#!/usr/bin/env bash
set -euo pipefail

export DJANGO_SETTINGS_MODULE=config.settings.prod
export HF_HOME="$PWD/.hf-cache"
python -m pip install -r requirements.txt -r requirements-mcp.txt
if [[ "${ENABLE_EMBEDDINGS:-1}" == 1 ]]; then
  python -m pip install torch --index-url https://download.pytorch.org/whl/cpu
  python -m pip install -r requirements-ai.txt
  if [[ "${REVIEWED_INDEX_ONLY:-0}" == 1 ]]; then
    python embed_articles.py --reviewed --download
  else
    python -c 'from sentence_transformers import SentenceTransformer; SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2", device="cpu")'
  fi
fi
python manage.py collectstatic --no-input

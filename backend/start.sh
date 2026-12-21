#!/usr/bin/env bash
set -euo pipefail

export DJANGO_SETTINGS_MODULE=config.settings.prod
export HF_HOME="$PWD/.hf-cache"
: "${DATABASE_URL:?Set a persistent database URL}"
: "${DJANGO_SECRET_KEY:?Set a private Django secret}"
: "${DJANGO_ALLOWED_HOSTS:?Set the backend hostname}"
if [[ "${SEED_DEMO:-0}" == 1 ]]; then
  : "${INIT_ADMIN_PASSWORD:?Set a private initial administrator password}"
  : "${DEMO_STUDENT_PASSWORD:?Set a private demo student password}"
  if [[ "$INIT_ADMIN_PASSWORD" == "$DEMO_STUDENT_PASSWORD" || "$INIT_ADMIN_PASSWORD" == "AdminPass2026!" || "$INIT_ADMIN_PASSWORD" == replace-* || "$DEMO_STUDENT_PASSWORD" == "StudentPass2026!" ]]; then
    echo "Set distinct private passwords for demo accounts." >&2
    exit 1
  fi
fi
python manage.py migrate --no-input
if [[ "${SEED_DEMO:-0}" == 1 ]]; then
  python manage.py init_admin
  python manage.py seed_demo_data
  python manage.py seed_demo_articles
fi
if [[ "${ENABLE_EMBEDDINGS:-1}" == 1 && "${REVIEWED_INDEX_ONLY:-0}" != 1 ]]; then
  python manage.py export_passages
  if python -c 'import json,sys; sys.exit(not json.load(open(".rag/passages.json")))'; then
    python embed_articles.py
  fi
fi
exec python -m gunicorn config.wsgi:application --bind "0.0.0.0:${PORT:-8000}" --workers "${WEB_CONCURRENCY:-1}" --timeout 105

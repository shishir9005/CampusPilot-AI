# Deployment Guide — International Student Service Platform

## Architecture Overview
- **Frontend (`frontend/`):** React 18 + Vite static build hosted on **Vercel** (`frontend/vercel.json` handles SPA routing).
- **Backend (`backend/`):** Django 5 + DRF served via **Gunicorn** + **WhiteNoise** hosted on **Render** or **Railway**.
- **Database:** **MySQL 8.0** (managed cloud instance such as Aiven / Railway MySQL / PlanetScale-compatible MySQL 8.0).
- **Media Storage:** S3-compatible object storage (Cloudflare R2 or AWS S3) configured via `MEDIA_STORAGE_BACKEND=s3`.

## 1. Local Quick Start

### Backend (Windows PowerShell)
```powershell
cd backend
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
# Use DB_ENGINE=mysql with MySQL 8.0, or DB_ENGINE=sqlite for offline preview
$env:DB_ENGINE="sqlite"
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py init_admin
.\.venv\Scripts\python.exe manage.py seed_demo_data
.\.venv\Scripts\python.exe manage.py seed_demo_articles
.\.venv\Scripts\python.exe manage.py runserver 8000
```

### Frontend
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Default seeded demo credentials (local development only — rotate immediately in production!):
- **Admin:** `admin` / `AdminPass2026!`
- **Student:** `student_demo` / `StudentPass2026!`

## 2. Production Environment Variables

Configure the backend variables from `.env.example`:
- `DJANGO_ENV=prod`
- `DJANGO_SECRET_KEY=<strong-random-key>`
- `DJANGO_ALLOWED_HOSTS=<your-backend-domain>`
- `CORS_ALLOWED_ORIGINS=https://<your-frontend-domain>`
- `CSRF_TRUSTED_ORIGINS=https://<your-frontend-domain>`
- `DATABASE_URL=mysql://user:pass@host:3306/issp_db` (or `DB_ENGINE=mysql` + `DB_NAME/USER/PASSWORD/HOST/PORT`)
- `MEDIA_STORAGE_BACKEND=s3` + `AWS_*` keys for persistent file uploads
- `INIT_ADMIN_USERNAME`, `INIT_ADMIN_EMAIL`, `INIT_ADMIN_PASSWORD`

Configure the frontend variable on Vercel:
- `VITE_API_BASE_URL=https://<your-backend-domain>/api/v1`

### MySQL sandbox

Store the connection URI in the backend environment only. It overrides DB_ENGINE. For local tests with SQLite, set DATABASE_URL to an empty string in the process environment. Run migrations against an empty database. The standalone SQL script targets a separate schema and must not be imported over migrated data.

Ordinary MySQL URLs use CA and DNS verification. The FreeDB demo host uses a certificate without a DNS name. Supply its dashboard CA as a private file, set MYSQL_CA_FILE to the absolute path on the host and set MYSQL_SERVER_SHA256 to the SHA-256 fingerprint of the verified server certificate in hexadecimal. Django and its MCP worker verify the CA and that specific certificate. If the certificate changes, verify the replacement independently before updating the fingerprint. Never copy a local filesystem path into a remote service.

Use fictional data only. Export a private backup before the temporary sandbox expires. Keep SEED_DEMO disabled for a database that is already initialized.

## 3. Cloud Build & Start Commands (Backend)
- Included deployment manifests: [backend/Procfile](../backend/Procfile) and [render.yaml](../render.yaml) (with `/api/v1/health/` health check).
- **Root Directory:** `backend`
- **Build Command** — `bash build.sh`
- **Start Command** — `bash start.sh`

Use a single backend instance with a persistent database. Set the backend hostname without a scheme in DJANGO_ALLOWED_HOSTS. Set the frontend HTTPS origin in both origin lists. Configure the frontend with the backend HTTPS URL ending in /api/v1. Set the Groq key only on the backend.

The Render blueprint selects the free plan, one Gunicorn worker, Groq GPT-OSS 120B and REVIEWED_INDEX_ONLY=1. The build embeds the ten reviewed guides and fixed queries with MiniLM. Keep .rag/reviewed_vectors.npz in the build output. The server matches vectors to exact published titles and passages. Edited or withdrawn copies cannot supply an AI answer. Rebuild after changing the reviewed guides. On an empty database, seed the demo records before testing answers.

Unrecognized questions use local keyword retrieval in this mode. A missing model key permits local references and manual submission. Missing vectors trigger keyword retrieval. Set ENABLE_EMBEDDINGS=0 at both build and runtime for keyword search only. For a larger host, REVIEWED_INDEX_ONLY=0 restores startup indexing of all published passages and on-demand encoding. Keep both settings consistent between build and startup.

Before release, verify /api/v1/health/ over HTTPS and test a cited answer, draft, cancellation and confirmed submission on the hosted site. Inspect memory during concurrent requests and after a cold start. Check persistence after restart using an external database and private object storage.

For the first launch on an empty fictional demo database, set SEED_DEMO=1 and supply distinct private INIT_ADMIN_PASSWORD and DEMO_STUDENT_PASSWORD values. This creates student_demo and disables password login for the second sample student. Switch SEED_DEMO back to 0 after initialization to preserve later edits. Existing passwords are not reset by seeding. Keep credentials in the hosting environment.

Before sharing the URL, verify sign-in, assistant retrieval mode, draft cancellation and confirmation, staff reply and persistence after restart from a second device. Review uploaded files and access controls separately.

## Upload privacy and launch checks

Use a dedicated private S3-compatible bucket. Disable anonymous reads and public custom domains at the storage provider. Configure the backend with the bucket name, HTTPS service endpoint, region and credentials restricted to that bucket. Keep all secrets out of frontend variables.

- Request and support chat attachments use signed URLs valid for five minutes. Anyone holding a valid link can use it until expiry. Reload the ticket or conversation to obtain a fresh link.
- Profile photos and student documents use the private_media prefix. Django authenticates and authorizes each download. Direct storage URLs are disabled for these files.
- Development uploads remain on disk. For a fresh demo use fictional files only. Switching storage backends does not transfer existing files.

Before launch, use a fictional attachment to verify anonymous object access fails, its owner can retrieve it and another student cannot get it from the API. Repeat after a backend restart. Check that the signed link expires. Never include links containing signatures in screenshots or logs.

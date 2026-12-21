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

## 3. Cloud Build & Start Commands (Backend)
- Included deployment manifests: [backend/Procfile](../backend/Procfile) and [render.yaml](../render.yaml) (with `/api/v1/health/` health check).
- **Root Directory:** `backend`
- **Build Command:** `./build.sh`
- **Start Command:** `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT --workers 2`

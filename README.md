# CampusPilot AI · International Student Service Platform

**Official Title:** Design and Implementation of the Service Platform for International Students in China  
**Edition:** iOS 27-Inspired Liquid Glass Full-Stack Web Application

International students studying in China must navigate fragmented information across university offices, municipal bureaus, and messaging apps. **CampusPilot AI** unifies essential life, academic, and administrative services into a single translucent optical-glass web platform backed by a genuine three-tier architecture.

## Tech Stack
- **Frontend (`frontend/`):** React 18, Vite 6, Tailwind CSS, React Router v6, Axios (with JWT refresh queue), Recharts, Lucide React
- **Backend (`backend/`):** Python 3.12, Django 5.2, Django REST Framework 3.16, SimpleJWT (rotation + logout blacklisting), BCrypt password hashing, drf-spectacular (OpenAPI / Swagger)
- **Database (`database/`):** MySQL 8.0 normalized 3NF relational schema ([database/schema.sql](database/schema.sql)) synchronized with Django migrations

## Key Features
- **Authentication & RBAC:** Student self-registration (rejecting client-supplied privileged roles), JWT access/refresh rotation, logout blacklisting, separate Student & Admin login flows, profile editing & password change.
- **10 China-Specific Service Categories:** Visa & Residence Permit, Housing & 24-Hour PSB Registration, Banking & Alipay/WeChat Pay, Healthcare & Insurance, SIM Cards & Campus Network, Transit & Railway 12306, Academic & Registration Affairs, HSK & Language Support, Daily Life & Halal Dining, Emergency & Legal Assistance.
- **Service Request Workflow:** Multipart file upload attachments (10 MB limit), idempotency key deduplication, status lifecycle (`PENDING` → `UNDER_REVIEW` → `APPROVED` | `REJECTED` → `COMPLETED`), chronological status history timeline, comment threads, strict student ownership isolation (`404` for other students), and Admin CSV export.
- **Announcements & Event-Driven Notifications:** Priority levels (`NORMAL`, `IMPORTANT`, `URGENT`), pinned notices, draft/published visibility, automatic notifications on request events & urgent announcements, live unread counter & mark read/all-read.
- **FAQ & Knowledge Base:** Categorized FAQs and articles with keyword search and atomic view counters.
- **Admin Console:** Executive KPI dashboard, live status/category/monthly charts, full CRUD for services/categories/announcements/FAQs/articles, user activation/deactivation, administrative audit logs, and platform settings.
- **Liquid Glass Design System:** Four modular stylesheets (`tokens.css`, `light-theme.css`, `dark-theme.css`, `liquid-glass.css`), zero-FOUC theme bootstrap (`light` / `dark` / `system`), `@supports` fallbacks, reduced-motion support, and 15 reusable `Glass*` primitives.

## Local Quick Start

### Backend
```powershell
cd backend
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
# Use DB_ENGINE=mysql for MySQL 8.0, or DB_ENGINE=sqlite for offline preview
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

### Demo Credentials (Local Development Only)
- **Administrator:** `admin` / `AdminPass2026!` (at `/admin/login`)
- **Student:** `student_demo` / `StudentPass2026!` (at `/login`)

## Deliverables & Documentation
- **D-1 SRS & Requirements:** [docs/SRS.md](docs/SRS.md)
- **D-2 System Design & Diagrams:** [docs/system-design.md](docs/system-design.md) · [architecture.svg](docs/architecture.svg) · [er.svg](docs/er.svg) · [use-cases.svg](docs/use-cases.svg) · [wireframes.svg](docs/wireframes.svg)
- **API Reference:** [docs/api-documentation.md](docs/api-documentation.md) (live Swagger UI at `/api/docs/`)
- **D-3 Test Report:** [docs/test-report.md](docs/test-report.md)
- **Cloud Deployment Guide:** [docs/deployment-guide.md](docs/deployment-guide.md)
- **Team Plan:** [docs/team.md](docs/team.md)

## Collaboration Workflow
1. **SHISHIR** — Project lead and AI engineer. Works on `main` and reviews pull requests.
2. **Mohammad Shakib** — Frontend, backend and database. Opens pull requests from task branches based on current `main`.

## License
Released under the [MIT License](LICENSE).
# GitHub Pages frontend

The React frontend can be previewed on GitHub Pages at
`https://shishir9005.github.io/CampusPilot-AI/` after the `Deploy frontend to GitHub Pages`
workflow succeeds and Pages is enabled with **GitHub Actions** as its build source.

GitHub Pages hosts only the static frontend. Authentication, API requests, database-backed
content and AI features require the Django backend to be deployed separately. The frontend
uses `/api/v1` by default; set `VITE_API_BASE_URL` in the Pages workflow build environment
once a backend URL is available, and configure the backend's CORS/CSRF origins for the
Pages site.

# Test & Security Verification Report — CampusPilot AI (D-3)

**Date:** 2026-12-23  
**Environment:** Windows · Python 3.12.10 · Django 5.2.20 · DRF 3.16.1 · Node.js v26.13.1 · Vite 6.4.6  
**Database Verification Note:** Local automated tests ran with SQLite (`DB_ENGINE=sqlite` via local `.env`) because no local `mysqld` binary is installed on this machine. The documented MySQL 8.0 DDL includes tables, indexes, foreign keys and constraints in [database/schema.sql](../database/schema.sql).

## 1. Functional Acceptance Tests (FT01–FT18)

Executed via:
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest tests/test_functional_ft01_ft18.py tests/test_mysql_tls.py -v
```

Result: **`20 passed, 18 warnings in 11.45s`** (FT01–FT18: **18/18 local test cases passed**; `test_mysql_tls.py`: **2/2 PASS**). FT18 checks a fresh authenticated client and persisted database records, rather than stopping and restarting the actual server. The service-restart component of N08 remains pending.

| ID | Requirement | Status | Verified Evidence |
|---|---|---|---|
| FT01 | Register a student; account is created without staff privileges | PASS | `POST /api/v1/auth/register/` → `201`; `role=STUDENT`, `is_staff=False`, `is_superuser=False` |
| FT02 | Register with a supplied admin role; request is rejected | PASS | `POST /api/v1/auth/register/` with `role="ADMIN", is_staff=True` → `400`; user not created |
| FT03 | Log in and log out; a revoked refresh token is refused | PASS | Login `200`, logout `204`, refresh replay with revoked token → `401` |
| FT04 | Open a protected API without a token; receive 401 | PASS | `GET /api/v1/requests/` without auth header → `401` |
| FT05 | Open an admin API as a student; receive 403 | PASS | `GET /api/v1/admin/statistics/` as `STUDENT` → `403` |
| FT06 | Search the service directory; matching items appear | PASS | `GET /api/v1/services/?search=Residence` → `200`, matching service returned |
| FT07 | Open a service detail; its content and category display | PASS | `GET /api/v1/services/{id}/` → `200`, `title`, `category`, and `category_name` verified |
| FT08 | Submit a request once; one pending ticket appears | PASS | `POST /api/v1/requests/` → `201`, `status=PENDING`, DB count `1` |
| FT09 | Submit the same confirmation twice; one ticket appears | PASS | Repeated POST with same `idempotency_key` → `201` then `200`, same ticket ID, DB count `1` |
| FT10 | Open another student's ticket ID; receive 404 | PASS | Student B `GET /api/v1/requests/{student_a_id}/` → `404` |
| FT11 | Edit a pending own ticket; changes persist | PASS | `PATCH /api/v1/requests/{id}/` on `PENDING` ticket → `200`, persisted in DB |
| FT12 | Edit a ticket after work starts; receive 403 | PASS | `PATCH /api/v1/requests/{id}/` when `UNDER_REVIEW` → `403` |
| FT13 | Admin assigns and updates a ticket; student sees the new status | PASS | Admin `PATCH` sets `assigned_to` + `UNDER_REVIEW` (`200`); student `GET` sees updated status & assignee |
| FT14 | Admin replies; student sees the reply after signing in again | PASS | Admin `POST .../comments/` (`201`); fresh login `GET` returns comment text |
| FT15 | Admin publishes an article; student search finds it | PASS | Admin `POST /api/v1/articles/` (`PUBLISHED`, `201`); student `?search=FT15` finds article |
| FT16 | Admin withdraws an article; student search no longer finds it | PASS | Admin `PATCH` to `DRAFT` (`200`); student `?search=FT16` excludes article |
| FT17 | Submit a request without AI access; manual path still works | PASS | Cleared `OPENROUTER_API_KEY` & `GROQ_API_KEY`; `POST /api/v1/requests/` → `201` (`PENDING`) |
| FT18 | Ticket and reply remain stored across re-login; service restart is a separate deployment check | PASS (local re-login) | Verified persisted `ServiceRequest` and admin reply via DB + fresh authenticated client fetch. No actual server restart was performed. |

## 2. Full Backend Suite & Security Checks
- **Django check (`dev`):** `System check identified no issues (0 silenced).`
- **Django security deploy check (`config.settings.prod`):** `System check identified no issues (0 silenced).`
- **Full `pytest -v` suite:** **`101 passed, 8 skipped, 42 warnings in 45.41s`** (`0 failed`).

## 3. Frontend Production Build (B01 Resolved)
- Implemented route-based **`React.lazy()` + `Suspense`** in [AppRoutes.jsx](../frontend/src/routes/AppRoutes.jsx) and Vite **`manualChunks`** in [vite.config.js](../frontend/vite.config.js) (`vendor-react`, `vendor-charts`, `vendor-icons`, `vendor-http`).
- Main app entry chunk dropped from **`914.32 kB` → `76.72 kB`** (`21.68 kB` gzip) — **91.6% reduction**, **zero Vite chunk-size warnings**.
- `vendor-charts` (`428.06 kB`, `115.40 kB` gzip) loads only on Admin analytics/dashboard views.

## 4. Cross-Device Responsive Verification (`1280px` & `390px`)
Checked `/`, `/login`, `/register`, `/student/dashboard`, `/student/profile`, `/admin/dashboard`, and `/admin/support-chat` in Chromium at both `1280×800` and `390×844`:
- **Horizontal overflow (`scrollWidth <= innerWidth`):** **PASS** on all 7 routes at both widths.
- **Console errors:** **PASS** (`0` console errors).
- **Mobile bugs found & fixed:**
  1. `GlassStatCard.jsx` — Tightened mobile padding, icon orb size, and truncated title so `ANNOUNCEMENTS` never overlaps the icon badge at `390px`.
  2. `AdminSupportChatPage.jsx` — Adjusted mobile card height (`h-[calc(100vh-13.5rem)] md:h-[calc(100vh-8.5rem)]`) so the chat composer clears the fixed mobile bottom dock.
  - Historical note: Two old demo media files (`/media/support_chat/student_5/*.jpeg|.webm`) returned `404` locally because they were absent from disk.

## 5. Bug Record (B01–B03)

| ID | Severity | Finding | Status | Evidence |
|---|---|---|---|---|
| B01 | Medium | Frontend bundle exceeded Vite's 500 kB warning (`914.32 kB`). | **PASS** | Split via `React.lazy()` + `manualChunks`; entry chunk **`76.72 kB`**, zero warnings. |
| B02 | High | Backend suite previously lacked a recorded run. | **PASS** | Installed `certifi` & `psycopg2-binary` in Python 3.12 venv; **`101 passed, 8 skipped, 0 failed`** (`FT01–FT18`: 18/18 local cases, `test_mysql_tls`: 2/2 configuration cases). |
| B03 | High | Public deployment (Vercel + Render + Supabase) & restart persistence. | **PENDING** | Render instance (`campuspilot-backend-nqt0.onrender.com`) timed out during probe; Supabase `hqdtvclxlladplrlrwrn` has `0` tables pending `build.sh` boot; Vercel `campuspilot-ai` has `VITE_API_BASE_URL` set with `0` deployments yet. |

## 6. Remaining External Checks
- Live **MySQL 8.0** server migration and separate empty-schema `database/schema.sql` import verification. The TLS tests verify configuration, not a live MySQL connection.
- Live **Render + Supabase PostgreSQL + Vercel** production deployment and restart persistence smoke test. Confirm the backend revision, create a fictional ticket and staff reply, restart the actual service, sign in from a fresh client, and verify both records. Record the deployment URL, revision, date and observed result before marking N08 complete.

## 7. Final demo rehearsal checklist (pending observation)

- [ ] Start the local backend and frontend with a fictional demo database; verify both student and administrator sign-in.
- [ ] Ask about a broken dorm AC; inspect published citations, prepare a draft, cancel it, and confirm that no ticket was saved.
- [ ] Prepare and confirm a new draft; retry the same submission and check that exactly one ticket is created.
- [ ] Have staff assign the request and reply; sign in again as the student and verify the status and reply.
- [ ] Ask an unsupported question and demonstrate keyword/manual fallback without sending private data to a model.
- [ ] Check the live UI at 390 px and 1280 px through the complete student/staff journey. Capture only fictional demo records.

Record the observed results and date separately from the existing automated test run. Do not report a hosted service restart or successful production deployment until the external checks above pass.

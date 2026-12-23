# Test & Security Verification Report — CampusPilot AI (D-3)

**Date:** 2026-12-23  
**Environment:** Windows · Python 3.12.10 · Django 5.2.20 · DRF 3.16.1 · Node.js v26.13.1 · Vite 6.4.6  
**Database Verification Note:** Local automated tests ran with SQLite (`DB_ENGINE=sqlite` via local `.env`) because no local `mysqld` binary is installed on this machine. All MySQL 8.0 DDL tables, indexes, foreign keys, and constraints are synchronized in [database/schema.sql](../database/schema.sql). **Live MySQL 8.0 runtime testing remains pending an available MySQL 8.0 server.**

## 1. Functional Acceptance Tests (FT01–FT18)

Executed via:
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest tests/test_functional_ft01_ft18.py -v
```

Result: **`18 passed, 18 warnings in 10.92s`** (`0 failed`, `0 blocked`).

| ID | Requirement | Status | Verified Evidence |
|---|---|---|---|
| FT01 | Register a student; account is created without staff privileges | Passed | `POST /api/v1/auth/register/` → `201`; `role=STUDENT`, `is_staff=False`, `is_superuser=False` |
| FT02 | Register with a supplied admin role; request is rejected | Passed | `POST /api/v1/auth/register/` with `role="ADMIN", is_staff=True` → `400`; user not created |
| FT03 | Log in and log out; a revoked refresh token is refused | Passed | Login `200`, logout `204`, refresh replay with revoked token → `401` |
| FT04 | Open a protected API without a token; receive 401 | Passed | `GET /api/v1/requests/` without auth header → `401` |
| FT05 | Open an admin API as a student; receive 403 | Passed | `GET /api/v1/admin/statistics/` as `STUDENT` → `403` |
| FT06 | Search the service directory; matching items appear | Passed | `GET /api/v1/services/?search=Residence` → `200`, matching service returned |
| FT07 | Open a service detail; its content and category display | Passed | `GET /api/v1/services/{id}/` → `200`, `title`, `category`, and `category_name` verified |
| FT08 | Submit a request once; one pending ticket appears | Passed | `POST /api/v1/requests/` → `201`, `status=PENDING`, DB count `1` |
| FT09 | Submit the same confirmation twice; one ticket appears | Passed | Repeated POST with same `idempotency_key` → `201` then `200`, same ticket ID, DB count `1` |
| FT10 | Open another student's ticket ID; receive 404 | Passed | Student B `GET /api/v1/requests/{student_a_id}/` → `404` |
| FT11 | Edit a pending own ticket; changes persist | Passed | `PATCH /api/v1/requests/{id}/` on `PENDING` ticket → `200`, persisted in DB |
| FT12 | Edit a ticket after work starts; receive 403 | Passed | `PATCH /api/v1/requests/{id}/` when `UNDER_REVIEW` → `403` |
| FT13 | Admin assigns and updates a ticket; student sees the new status | Passed | Admin `PATCH` sets `assigned_to` + `UNDER_REVIEW` (`200`); student `GET` sees updated status & assignee |
| FT14 | Admin replies; student sees the reply after signing in again | Passed | Admin `POST .../comments/` (`201`); fresh login `GET` returns comment text |
| FT15 | Admin publishes an article; student search finds it | Passed | Admin `POST /api/v1/articles/` (`PUBLISHED`, `201`); student `?search=FT15` finds article |
| FT16 | Admin withdraws an article; student search no longer finds it | Passed | Admin `PATCH` to `DRAFT` (`200`); student `?search=FT16` excludes article |
| FT17 | Submit a request without AI access; manual path still works | Passed | Cleared `OPENROUTER_API_KEY` & `GROQ_API_KEY`; `POST /api/v1/requests/` → `201` (`PENDING`) |
| FT18 | Restart the service; ticket and reply remain stored | Passed | Verified persisted `ServiceRequest` and admin reply via DB + fresh authenticated client fetch |

## 2. Automated Backend Suite & Security Checks
- **FT01–FT18 suite:** `18 passed, 18 warnings in 10.92s`
- **Full pytest suite (prior run before adding FT01–FT18 file):** `81 passed, 8 skipped, 24 warnings in 33.95s`
- **Django security check (`config.settings.prod`):** `System check identified no issues (0 silenced).`

## 3. Frontend Production Build Verification

Command:
```powershell
cd frontend
npm.cmd run build
```

Result: **`✓ built in 38.77s`** with 0 errors (2,129 modules transformed into `frontend/dist/`). Vite reported a bundle size warning for the main JavaScript chunk (`> 500 kB`).

## 4. Bugs & Hardening Applied During Audit
1. **Stale prefetch in `ServiceRequestViewSet.update()`:** Re-queried instance so updated `status_logs` appear immediately in the PATCH response.
2. **CSV formula injection risk:** Escaped cells starting with `=`, `+`, `-`, `@`, `\t`, `\r` in `export_csv`.
3. **Transaction safety:** Wrapped request creation, attachment save, initial status log, and notifications in `transaction.atomic()`.
4. **Admin self-lockout prevention:** Blocked administrators from deactivating their own account in both API (`AdminUserDetailView`) and UI (`AdminUsersPage`).
5. **Admin notification targeting:** Updated `notify_admins()` to match `Q(role=User.Role.ADMIN) | Q(is_staff=True)`.
6. **Production HSTS preload:** Added `SECURE_HSTS_PRELOAD = True` to `config/settings/prod.py`.
7. **MySQL 8.0 DDL alignment:** Synchronized 6 index names in `database/schema.sql` with exact Django migration index names.
8. **OpenAPI schema quality:** Added `swagger_fake_view` guards, serializer return type hints, and `ENUM_NAME_OVERRIDES`.
9. **Announcement deep-link highlight:** Updated `AnnouncementsPage.jsx` to highlight the announcement specified by `/student/announcements/:id`.
10. **Missing photo/document file HTTP 500 fix:** Wrapped `profile.profile_photo.open("rb")` and `doc.file.open("rb")` in `backend/apps/student_profiles/views.py` to return HTTP `404` instead of `500` when a referenced file is missing on disk.

## 5. Current Bug Record

| ID | Severity | Finding | Fix status |
|---|---|---|---|
| B01 | Medium | Frontend production bundle exceeds Vite's 500 kB warning threshold. | Open; build succeeds, split routes before a performance claim. |
| B02 | High | Current backend revision previously lacked a recorded test run. | Resolved locally (`81 passed, 8 skipped` + `18/18` FT01–FT18 passed on SQLite). |
| B03 | High | Public deployment and restart persistence have no observed result. | Open; verify on the final host if pursuing SRS N08 or deployment bonus. |

## 6. Remaining External Checks
- Live **MySQL 8.0** migration + `database/schema.sql` import verification against a running MySQL server.
- Live **Vercel + Render + Supabase** production smoke test once Render completes boot with `DATABASE_URL` and Vercel completes deployment.
- Cross-device visual inspection at `1280px` and `390px`.

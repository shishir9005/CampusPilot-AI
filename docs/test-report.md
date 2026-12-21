# Test & Security Verification Report — CampusPilot AI (D-3)

**Date:** 2026-12-21  
**Environment:** Windows · Python 3.12.10 · Django 5.2.20 · DRF 3.16.1 · Node.js v26.13.1 · Vite 6.4.6  
**Database Verification Note:** Local automated tests ran with `DB_ENGINE=sqlite` because no local `mysqld` binary is installed on this machine. All MySQL 8.0 DDL index names, foreign keys, and check constraints were statically audited and synchronized with Django migrations in [database/schema.sql](../database/schema.sql). **Live MySQL 8.0 runtime testing remains pending an available MySQL 8.0 server.**

## 1. Automated Backend Test Suite (`pytest`)

Command:
```powershell
$env:DB_ENGINE="sqlite"
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

Result: **`13 passed, 13 warnings in 7.94s`** (warnings are benign WhiteNoise `staticfiles/` directory notices in dev test mode).

| # | Test Function | Status | Verified Behavior |
|---|---|---|---|
| 1 | `test_health_check` | PASS | `/api/v1/health/` returns HTTP `200` `{status: "ok"}` |
| 2 | `test_register_rejects_client_supplied_role` | PASS | Client-supplied `role: "ADMIN"` rejected with HTTP `400` |
| 3 | `test_register_login_refresh_logout_blacklist` | PASS | Full JWT lifecycle including logout blacklisting (`204`) and refresh replay rejection (`401`) |
| 4 | `test_unauthenticated_and_rbac_enforcement` | PASS | Unauthenticated returns `401`; Student on Admin endpoints returns `403` |
| 5 | `test_request_lifecycle_isolation_and_notifications` | PASS | Idempotency dedup, Student B `404` isolation, Admin status update logs & alerts, post-`PENDING` edit/delete blocked (`403`), comment permissions |
| 6 | `test_announcement_visibility_and_urgent_broadcast` | PASS | Drafts hidden from students; urgent published notices broadcast notifications |
| 7 | `test_faq_and_article_view_counters_and_admin_stats` | PASS | Atomic `view_count` increments; `/admin/statistics/` returns live KPIs |
| 8 | `test_admin_cannot_deactivate_self` | PASS | Self-deactivation blocked with HTTP `400` |
| 9 | `test_csv_export_formula_injection_sanitized` | PASS | Leading `=` escaped to `'=` in CSV export |
| 10 | `test_profile_update_and_change_password` | PASS | Profile PATCH persists; wrong password rejected; new password authenticates |
| 11 | `test_file_upload_rejects_disallowed_extension` | PASS | `.exe` upload rejected with HTTP `400` |
| 12 | `test_notifications_mark_read_and_all_read` | PASS | Unread counter, single mark-read, and mark-all-read |
| 13 | `test_audit_log_recorded_on_admin_service_create` | PASS | Admin mutations recorded in `AdminAuditLog` |

## 2. Django Security Deployment Check

Command:
```powershell
$env:DJANGO_SETTINGS_MODULE="config.settings.prod"
.\.venv\Scripts\python.exe manage.py check --deploy --tag security
```

Result: **`System check identified no issues (0 silenced).`**

## 3. Frontend Production Build Verification

Command:
```powershell
cd frontend
npm.cmd run build
```

Result: **`✓ built`** with 0 errors (2,117 modules transformed into `frontend/dist/`).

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

## 5. Remaining External Checks
- Live MySQL 8.0 migration + `database/schema.sql` import verification against a running MySQL 8.0 server.
- Cloud deployment smoke test on Vercel + Render/Railway + managed MySQL + S3/R2.
- Cross-device visual inspection at `1280px` and `390px`.

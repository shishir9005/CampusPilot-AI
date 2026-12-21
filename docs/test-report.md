# Test Report — International Student Service Platform (D-3)

**Date:** 2026-12-21
**Environment:** Windows (Python 3.12.10, Django 5.2.20, DRF 3.16.1, Node.js v26.13.1, Vite 6.4.6)
**Test Database Note:** Local automated tests ran with `DB_ENGINE=sqlite` because no local `mysqld` binary is installed on this workstation. Production DDL is provided in `database/schema.sql` for MySQL 8.0.

## 1. Automated Backend Test Suite (`pytest`)

Command:
```powershell
$env:DB_ENGINE="sqlite"
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

Result: **`7 passed, 7 warnings in 4.78s`** (warnings are benign WhiteNoise `staticfiles/` directory notices during dev test runs).

| Test Function | Status | What Was Verified |
|---|---|---|
| `test_health_check` | PASS | `/api/v1/health/` returns HTTP 200 `{status: "ok"}` |
| `test_register_rejects_client_supplied_role` | PASS | Self-registration with `role: "ADMIN"` rejected with HTTP 400 |
| `test_register_login_refresh_logout_blacklist` | PASS | Registration, login, `/auth/me/`, logout blacklisting (`204`), and refresh replay rejection (`401`) |
| `test_unauthenticated_and_rbac_enforcement` | PASS | Unauthenticated requests return `401`; Student hitting Admin endpoints returns `403` |
| `test_request_lifecycle_isolation_and_notifications` | PASS | Request creation, idempotency dedup, Student B `404` isolation, Admin status update creates `RequestStatusLog` + notification, Student edit/delete blocked after `PENDING` (`403`), comments enforced |
| `test_announcement_visibility_and_urgent_broadcast` | PASS | Draft announcements hidden from students; urgent published announcement creates student notification |
| `test_faq_and_article_view_counters_and_admin_stats` | PASS | FAQ & article `view_count` increments atomically; `/admin/statistics/` returns live KPI counts |

### Defect Found & Fixed During Testing
- **Issue:** `ServiceRequestViewSet.update()` serialized the stale prefetched `status_logs` relation immediately after creating a new `RequestStatusLog` record (`len == 1` instead of `2`).
- **Fix:** Re-queried `updated = self.get_queryset().get(pk=updated.pk)` before serializing in `backend/apps/requests/views.py`. Re-ran `pytest -v` → **all 7 tests pass**.

## 2. Frontend Production Build Verification

Command:
```powershell
cd frontend
npm.cmd run build
```

Result: **`✓ built in 9.02s`** (2,117 modules transformed, 0 errors).
- `dist/index.html` (1.21 kB)
- `dist/assets/index-B3azmrOK.css` (26.94 kB)
- `dist/assets/index-BNdihQWD.js` (794.31 kB)

## 3. Pending External Checks (Requires User / Cloud Credentials)
- Live MySQL 8.0 migration + `database/schema.sql` import verification on managed cloud MySQL.
- Public HTTPS deployment smoke test (Vercel frontend + Render/Railway backend).
- Cross-device screenshot capture at `1280px` and `390px` viewports.

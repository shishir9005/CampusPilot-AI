# Test & Security Verification Report — CampusPilot AI (D-3)

**Date:** 2026-12-23  
**Historical environment:** Windows · Python 3.12.10 · Django 5.2.20 · DRF 3.16.1 · Node.js v26.13.1 · Vite 6.4.6  
**Database Verification Note:** Local automated tests ran with SQLite (`DB_ENGINE=sqlite` via local `.env`) because no local `mysqld` binary is installed on this machine. The documented MySQL 8.0 DDL includes tables, indexes, foreign keys and constraints in [database/schema.sql](../database/schema.sql).

## 1. Test Plan

**Objective:** Verify that the international student service portal meets the SRS and course assessment criteria, including role separation, consistent ticket handling, safe AI guidance and usable layouts.

| Area | Coverage and method | Pass criteria |
|---|---|---|
| Functional acceptance | Pytest/Django REST Framework API clients; registration, login/logout, service directory, ticket CRUD/state transitions, staff replies and published articles | At least 15 individually recorded functional cases; expected HTTP status, role and database assertions match |
| Unit verification | Isolated planner, LLM adapter, guidance constraints and TLS configuration tests; mocked provider calls | At least 5 separately identified unit tests; all selected assertions pass |
| Security and resilience | Negative authorisation tests, duplicate submissions, fabricated citations, instruction overrides, provider timeouts and manual fallback | Unauthorised actions are refused; fabricated evidence is rejected; manual ticket creation remains available |
| UI/build | Production build and Chromium checks at 1280×800 and 390×844 | Build completes, required routes render without horizontal overflow or console errors |
| Deployment (separate) | Live database migration/import and an actual hosted service restart with a fictional ticket | Record confirmed endpoint, revision and persistence; otherwise mark pending |

**Environment and test data:** Historical Windows development run described above; current independent Linux/Python 3.12.16, Django 5.2.20, DRF 3.16.1, pytest 8.4.2, pytest-django 4.10.0 and SQLite 3.55.0 rerun against commit `db46923ab6124bd2f479308417344056081be67c`. Use synthetic users, tickets and guide excerpts in an isolated test database; never use real identity documents or production credentials. AI provider calls are mocked for unit cases and API keys are cleared for the functional rerun.

**Method and reporting:** Run cases against the checked-out source, compare expected and observed results, record Pass/Fail and test identifiers, and classify defects by severity. Log skipped/deselected cases explicitly. Retest fixes before closing defects. Course documentation exit criteria: documented plan, ≥15 functional cases, ≥5 unit cases and a severity/fix-status defect table. Live database/restart and final demo rehearsal are separate from local results.

## 2. Functional Acceptance Tests (FT01–FT18)

**Fresh independent rerun (Linux, same source revision):** `18 passed, 18 warnings in 12.05s`, 0 failed; [per-case functional test evidence](test-evidence/d3-functional-2026-12-23.txt). The warnings concern the absent collected-static-files directory in the isolated test checkout; they are not failed API assertions.

```bash
cd backend
DB_ENGINE=sqlite GROQ_API_KEY= OPENROUTER_API_KEY= python -m pytest -o addopts='' -v tests/test_functional_ft01_ft18.py
```

Original Windows run, retained for traceability:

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

## 3. Unit Test Results (fresh independent run)

The following **53 unit cases across 15 distinct test functions** were executed using the unchanged application source at the revision above, with no live model requests. One database-dependent test (`test_demo_command`) was deliberately deselected from this unit-only run; it is not counted as a pass.

```bash
cd backend
DB_ENGINE=sqlite GROQ_API_KEY= OPENROUTER_API_KEY= python -m pytest -o addopts='' -v \
  tests/test_planner.py tests/test_llm.py tests/test_guidance_boundaries.py tests/test_mysql_tls.py -m 'not django_db'
```

**Observed:** `53 passed, 1 deselected in 0.13s`; 0 failed. Full per-case output: [unit test evidence](test-evidence/d3-unit-2026-12-23.txt).

| ID | Test source and function | Expected behaviour / verified assertion | Cases passed | Status |
|---|---|---|---:|---|
| UT01 | `test_planner.py::test_rejected_calls` | Reject forbidden, repeated or malformed tool selections | 6/6 | PASS |
| UT02 | `test_planner.py::test_selection_and_stop` | Select permitted guidance action; stop when asked | 1/1 | PASS |
| UT03 | `test_llm.py::test_verified` | Accept an exact source excerpt; empty result returns no answer | 1/1 | PASS |
| UT04 | `test_llm.py::test_invalid` | Reject invalid JSON, nonexistent source and invented quotation | 3/3 | PASS |
| UT05 | `test_llm.py::test_unavailable` | Handle rate limit, timeout and disallowed model without fabricated response | 1/1 | PASS |
| UT06 | `test_llm.py::test_routing` | Use selected provider, endpoint and model; keep credentials out of body | 2/2 | PASS |
| UT07 | `test_llm.py::test_no_implicit_switch` | Do not silently switch providers when configuration is absent or invalid | 1/1 | PASS |
| UT08 | `test_llm.py::test_groq_options` | Apply supported model options and handle rate limits | 3/3 | PASS |
| UT09 | `test_llm.py::test_unknown_groq_model` | Reject unsupported model before request | 1/1 | PASS |
| UT10 | `test_guidance_boundaries.py::test_variations_and_missing_facts` | Recognise supported phrasings and reject missing facts across ten guides | 10/10 | PASS |
| UT11 | `test_guidance_boundaries.py::test_instructions_and_false_quotes` | Block injected instructions, modified passages and false quotations | 10/10 | PASS |
| UT12 | `test_guidance_boundaries.py::test_override_variants` | Reject instruction override variants | 6/6 | PASS |
| UT13 | `test_guidance_boundaries.py::test_ambiguous_or_unknown_details` | Reject ambiguous or unsupported questions | 6/6 | PASS |
| UT14 | `test_mysql_tls.py::test_normal_mysql_keeps_hostname_verification` | Certificate and hostname verification remain enabled | 1/1 | PASS |
| UT15 | `test_mysql_tls.py::test_sandbox_requires_ca_and_exact_leaf` | Accept approved certificate; reject changed leaf and close socket | 1/1 | PASS |
| **Total** | **15 distinct test functions** | | **53/53** | **PASS** |

The TLS results verify configuration and mocked certificate handling, not connectivity to an actual MySQL server.

## 4. Historical Full Backend Suite & Security Checks (Windows)
- **Django check (`dev`):** `System check identified no issues (0 silenced).`
- **Django security deploy check (`config.settings.prod`):** `System check identified no issues (0 silenced).`
- **Full `pytest -v` suite:** **`101 passed, 8 skipped, 42 warnings in 45.41s`** (`0 failed`).

## 5. Frontend Production Build (B01 Resolved)
- Implemented route-based **`React.lazy()` + `Suspense`** in [AppRoutes.jsx](../frontend/src/routes/AppRoutes.jsx) and Vite **`manualChunks`** in [vite.config.js](../frontend/vite.config.js) (`vendor-react`, `vendor-charts`, `vendor-icons`, `vendor-http`).
- Main app entry chunk dropped from **`914.32 kB` → `76.72 kB`** (`21.68 kB` gzip) — **91.6% reduction**, **zero Vite chunk-size warnings**.
- `vendor-charts` (`428.06 kB`, `115.40 kB` gzip) loads only on Admin analytics/dashboard views.

## 6. Cross-Device Responsive Verification (`1280px` & `390px`)
Checked `/`, `/login`, `/register`, `/student/dashboard`, `/student/profile`, `/admin/dashboard`, and `/admin/support-chat` in Chromium at both `1280×800` and `390×844`:
- **Horizontal overflow (`scrollWidth <= innerWidth`):** **PASS** on all 7 routes at both widths.
- **Console errors:** **PASS** (`0` console errors).
- **Mobile bugs found & fixed:**
  1. `GlassStatCard.jsx` — Tightened mobile padding, icon orb size, and truncated title so `ANNOUNCEMENTS` never overlaps the icon badge at `390px`.
  2. `AdminSupportChatPage.jsx` — Adjusted mobile card height (`h-[calc(100vh-13.5rem)] md:h-[calc(100vh-8.5rem)]`) so the chat composer clears the fixed mobile bottom dock.
  - Historical note: Two old demo media files (`/media/support_chat/student_5/*.jpeg|.webm`) returned `404` locally because they were absent from disk.

## 7. Bug Record (B01–B06)

| ID | Severity | Finding | Status | Evidence |
|---|---|---|---|---|
| B01 | Medium | Frontend bundle exceeded Vite's 500 kB warning (`914.32 kB`). | **FIXED** | Split via `React.lazy()` + `manualChunks`; entry chunk **`76.72 kB`**, zero warnings. |
| B02 | High | Backend suite previously lacked a recorded run. | **FIXED** | Installed `certifi` & `psycopg2-binary` in Python 3.12 venv; **`101 passed, 8 skipped, 0 failed`** (`FT01–FT18`: 18/18 local cases, `test_mysql_tls`: 2/2 configuration cases). |
| B03 | High | Public deployment (Vercel + Render + Supabase) & restart persistence. | **PENDING** | Render instance (`campuspilot-backend-nqt0.onrender.com`) timed out during probe; Supabase `hqdtvclxlladplrlrwrn` has `0` tables pending `build.sh` boot; Vercel `campuspilot-ai` has `VITE_API_BASE_URL` set with `0` deployments yet. |
| B04 | Medium | Mobile stats-card text overlapped the icon badge. | **FIXED** | Mobile padding, icon size and title truncation adjusted; historical responsive checks passed. |
| B05 | Medium | Mobile admin chat composer overlapped the bottom dock. | **FIXED** | Responsive card height adjusted; historical responsive checks passed. |
| B06 | Low | Two historical demo media files were absent locally (404). | **OPEN** | Use freshly uploaded fictional demo media; do not claim missing old files were restored. |

## 8. Remaining External Checks
- Live **MySQL 8.0** server migration and separate empty-schema `database/schema.sql` import verification. The TLS tests verify configuration, not a live MySQL connection.
- Live **Render + Supabase PostgreSQL + Vercel** production deployment and restart persistence smoke test. Confirm the backend revision, create a fictional ticket and staff reply, restart the actual service, sign in from a fresh client, and verify both records. Record the deployment URL, revision, date and observed result before marking N08 complete.

**D-3 course deliverable status:** Complete against the four required documentation sections: test plan, 18 functional Pass/Fail cases, 53 recorded unit cases (15 distinct functions), and defect severity/fix records. This does not certify the pending deployment, restart check or live presentation.

## 9. Final demo rehearsal checklist (pending observation)

- [ ] Start the local backend and frontend with a fictional demo database; verify both student and administrator sign-in.
- [ ] Ask about a broken dorm AC; inspect published citations, prepare a draft, cancel it, and confirm that no ticket was saved.
- [ ] Prepare and confirm a new draft; retry the same submission and check that exactly one ticket is created.
- [ ] Have staff assign the request and reply; sign in again as the student and verify the status and reply.
- [ ] Ask an unsupported question and demonstrate keyword/manual fallback without sending private data to a model.
- [ ] Check the live UI at 390 px and 1280 px through the complete student/staff journey. Capture only fictional demo records.

Record the observed results and date separately from the existing automated test run. Do not report a hosted service restart or successful production deployment until the external checks above pass.

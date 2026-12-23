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

**Method and reporting:** Run cases against the checked-out source, compare expected and observed results, record Pass/Fail and test identifiers, and classify defects by severity. Log skipped/deselected cases explicitly. Use equivalence classes (valid/invalid inputs), role and state boundaries (unauthenticated, owner, another student, staff; pending versus under review), and scenario-based flows. Retest fixes before closing defects. Course documentation exit criteria: documented plan, ≥15 functional cases, ≥5 unit cases and a severity/fix-status defect table. Live database/restart and final demo rehearsal are separate from local results.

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

| Case ID | Preconditions | Steps (API-level scenario) | Expected result | Actual result (23 Dec 2026) | Pass / Fail |
|---|---|---|---|---|---|
| FT01 | No account with fixture username; anonymous client. | POST `auth/register/` with valid fictional username, email, password and confirmation; query stored user. | 201 and STUDENT role; neither staff nor superuser. | 201; stored role STUDENT, `is_staff=False`, `is_superuser=False`. | **PASS** |
| FT02 | Anonymous client; attempted username not registered. | POST `auth/register/` with valid basic fields and supplied `role=ADMIN`, `is_staff=true`; query account table. | 400; no privileged account created. | 400; matching username absent. | **PASS** |
| FT03 | Seeded student account; anonymous login client. | POST `auth/login/`; use returned access JWT to POST `auth/logout/` with refresh; replay refresh at `auth/refresh/`. | Login 200; logout 204; revoked refresh rejected with 401. | 200, 204, 401 respectively. | **PASS** |
| FT04 | Unauthenticated API client. | GET `requests/` without token. | 401; no protected data returned. | 401. | **PASS** |
| FT05 | Authenticated student A (DRF force-authenticated client). | GET `admin/statistics/`. | 403, staff-only data cannot be accessed. | 403. | **PASS** |
| FT06 | Student A authenticated; a Residence Permit service fixture exists. | GET `services/?search=Residence`; inspect resulting list. | 200; matching service ID appears. | 200; expected service ID found. | **PASS** |
| FT07 | Student A authenticated; service and category fixtures exist. | GET `services/{id}/`; compare title, category ID and name. | 200 with expected title and category values. | 200; all three values matched. | **PASS** |
| FT08 | Student A authenticated, active category and service fixture. | POST `requests/` with category, service, subject and description; count matching tickets. | 201; one PENDING ticket owned by student. | 201 PENDING; exactly one matching row. | **PASS** |
| FT09 | Authenticated student A and category fixture. | POST `requests/` twice with same subject, description and idempotency key; compare IDs and count rows. | 201 first; 200 on repeat; identical ID, exactly one row. | 201 then 200; same ID; count 1. | **PASS** |
| FT10 | Private request owned by student A; authenticated student B. | GET `requests/{student_a_id}/` as student B. | 404; private ticket is hidden. | 404. | **PASS** |
| FT11 | Authenticated student A owns PENDING request. | PATCH `requests/{id}/` with new subject; refresh request from DB. | 200; updated subject persists. | 200; refreshed DB subject matched. | **PASS** |
| FT12 | Authenticated student A owns UNDER_REVIEW request. | PATCH `requests/{id}/` with attempted subject change. | 403; edit denied after work begins. | 403. | **PASS** |
| FT13 | Admin and student A fixtures; pending ticket. | Admin PATCH `requests/{id}/` with assigned_to, UNDER_REVIEW, remarks; student GET same ID. | Both 200; student sees new status and assigned admin ID. | Both 200; status UNDER_REVIEW and expected assignee ID. | **PASS** |
| FT14 | Admin and student A fixtures; pending ticket. | Admin POST `requests/{id}/comments/`; new API client logs in with student credentials; GET ticket. | Comment 201; login and GET 200; response includes staff comment. | 201, 200, 200; expected Room 204 comment present. | **PASS** |
| FT15 | Admin, student A and category fixtures. | Admin POST published article; student GET `articles/?search=FT15`. | 201 create, 200 search; published article present. | 201, 200; article ID found. | **PASS** |
| FT16 | Previously published article; admin and student fixtures. | Admin PATCH `articles/{id}/` setting status DRAFT; student GET `articles/?search=FT16`. | 200 update and search; withdrawn ID absent. | Both 200; article excluded. | **PASS** |
| FT17 | Student A authenticated, category fixture; model API keys removed in test. | POST manual `requests/` with category, subject and description. | 201 and PENDING despite absent model keys. | 201, PENDING. | **PASS** |
| FT18 | Student A and administrator authenticated; category fixture. | Student POST request; admin POST comment; confirm stored row; fetch using newly authenticated client. | 201 both creates; stored ticket and reply visible on fresh client (no actual process restart). | 201, 201; persisted row found; new client GET 200 and expected reply present. | **PASS** |

All steps are derived from the executed [functional test source](../backend/tests/test_functional_ft01_ft18.py). Paths are relative to `/api/v1/`. Fixture-authenticated tests use DRF's `force_authenticate` for controlled API acceptance; FT03 and FT14 exercise actual JWT login. A browser rehearsal is separate from these API-level scenarios.

**Functional results:** 18 executed, 18 passed, 0 failed (100% of executed cases). Includes valid, invalid, authorisation-boundary and state-transition scenarios. See the per-case log above.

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

## 4. Full Backend Regression & Security Checks

**Final regression (Linux, 23 Dec 2026):** `114 passed, 45 warnings in 47.64s`, 0 failed, 0 skipped. The full suite includes real MCP stdio tests, vector tests with mock encoder, profile/privacy, API, agent and functional coverage. Tested source revision `d26f9464dbad3cdf54cfe0ed1fdd45a3ccf04c50`; the only later application change is the restored frontend assistant route (B08). Core and MCP dependencies plus NumPy were installed; no live model credential was supplied.

```bash
cd backend
unset ENABLE_EMBEDDINGS
DB_ENGINE=sqlite DATABASE_URL='' GROQ_API_KEY= OPENROUTER_API_KEY= python -m pytest -o addopts='' -v -rs
```

[Full per-case regression log](test-evidence/d3-regression-2026-12-23.txt). An initial run with `ENABLE_EMBEDDINGS=0` intentionally disabled the function exercised by one vector test (113 passed, 1 failed with `Embeddings disabled`). Removing that environment override and rerunning the identical suite produced 114/114 passes without changing backend code. Warnings concerned the missing collected static-files directory. No live model or database deployment is implied.

**Historical Windows run:**
- **Django check (`dev`):** `System check identified no issues (0 silenced).`
- **Django security deploy check (`config.settings.prod`):** `System check identified no issues (0 silenced).`
- **Full `pytest -v` suite:** **`101 passed, 8 skipped, 42 warnings in 45.41s`** (`0 failed`).

## 5. Frontend Production Build (B01 Resolved)
- Implemented route-based **`React.lazy()` + `Suspense`** in [AppRoutes.jsx](../frontend/src/routes/AppRoutes.jsx) and Vite **`manualChunks`** in [vite.config.js](../frontend/vite.config.js) (`vendor-react`, `vendor-charts`, `vendor-icons`, `vendor-http`).
- Main app entry chunk dropped from **`914.32 kB` → `76.72 kB`** (`21.68 kB` gzip) — **91.6% reduction**, **zero Vite chunk-size warnings**.
- `vendor-charts` (`428.06 kB`, `115.40 kB` gzip) loads only on Admin analytics/dashboard views.

**Final frontend regression after restoring the assistant route (B08):** `npm run build` succeeded in 8.17 seconds; emitted a separate `AssistantPage` chunk (3.77 kB / 1.67 kB gzip), and main entry is 76.91 kB / 21.75 kB gzip. [Final frontend build output](test-evidence/d3-final-frontend-build-2026-12-23.txt). The earlier 76.72 kB measurement is retained above for traceability. Full interactive browser verification of the restored route is pending the local rehearsal.

## 6. Cross-Device Responsive Verification (`1280px` & `390px`)
Checked `/`, `/login`, `/register`, `/student/dashboard`, `/student/profile`, `/admin/dashboard`, and `/admin/support-chat` in Chromium at both `1280×800` and `390×844`:
- **Horizontal overflow (`scrollWidth <= innerWidth`):** **PASS** on all 7 routes at both widths.
- **Console errors:** **PASS** (`0` console errors).
- **Mobile bugs found & fixed:**
  1. `GlassStatCard.jsx` — Tightened mobile padding, icon orb size, and truncated title so `ANNOUNCEMENTS` never overlaps the icon badge at `390px`.
  2. `AdminSupportChatPage.jsx` — Adjusted mobile card height (`h-[calc(100vh-13.5rem)] md:h-[calc(100vh-8.5rem)]`) so the chat composer clears the fixed mobile bottom dock.
  - Historical note: Two old demo media files (`/media/support_chat/student_5/*.jpeg|.webm`) returned `404` locally because they were absent from disk.

## 7. Bug record (B01–B08)

| Bug ID / title | Reproduction steps | Expected | Observed | Severity / scope | Fix and verification status |
|---|---|---|---|---|---|
| B01 — Oversized frontend entry | Run `npm run build` from frontend and inspect entry size/warnings. | Build without chunk-size warnings. | Original entry 914.32 kB exceeded warning threshold. | Major (performance) | **VERIFIED FIXED:** route loading and vendor splitting reduced entry to 76.72 kB; build succeeded without size warnings. |
| B02 — Unrecorded regression suite | Attempt full backend pytest with the earlier incomplete dependency setup; inspect the recorded test output. | Complete reproducible regression run with evidence. | Earlier run/evidence missing (dependency setup required). | Major (verification) | **VERIFIED FIXED:** dependency setup completed; historical 101 pass/8 skip; fresh functional and unit logs above. |
| B03 — Hosted backend and restart | Probe Render `/api/v1/health/`; then exercise hosted ticket/reply and restart against persistent DB only once health responds. | Healthy backend and persistent records after restart. | Render health timed out, no backend response on 23 Dec; hosted DB/restart not verified. Vercel HTML and JS asset did respond. | Major, optional cloud deployment | **PENDING:** no full hosted success claimed. Local SQLite acceptance and course live demo are independent; use local setup. |
| B04 — Overlapping mobile stats-card label | Open student dashboard at 390×844 and inspect ANNOUNCEMENTS label versus icon badge. | Label remains legible without overlap. | Earlier mobile label intersected badge. | Minor (UI) | **VERIFIED FIXED (historical responsive check):** adjusted padding, icon size and title truncation. |
| B05 — Mobile chat composer overlap | Open admin support chat at 390×844; inspect composer and bottom dock. | Composer clears navigation dock. | Earlier composer overlapped fixed dock. | Minor (UI) | **VERIFIED FIXED (historical responsive check):** responsive card height adjusted; seven-route checks recorded. |
| B06 — Missing older demo media | Load historical sample chat containing absent local JPEG/WebM media. | Existing attachment displays; absent file handled gracefully. | Two absent files returned 404. | Minor (demo fixtures) | **OPEN (historical content):** use newly uploaded fictional media; old files were not restored. |
| B07 — GitHub Pages asset base path | Open published GitHub Pages HTML; request its root-relative entry JS URL. | Entry script loads from the repository subpath. | Page returned 200, but referenced root asset returned 404; repository-subpath asset returned 200. | Minor, optional hosting preview | **OPEN:** base-path correction deferred; use the tested local demo. Vercel entry asset responded 200 on 23 Dec. |
| B08 — Assistant route omitted during lazy-loading refactor | Compare the student navigation link `/student/assistant` with the route registrations in `frontend/src/routes/AppRoutes.jsx`. | Protected student route renders the existing AssistantPage and reaches its existing backend endpoint. | The path and component import were absent; the wildcard route would redirect instead of rendering the assistant. | Major (core AI demo) | **FIXED IN SOURCE / BUILD:** restored named lazy import and protected child route; production build emits the assistant chunk. Full authenticated UI click-through remains a rehearsal check. |

The final backend regression has no failed tests, and B08 is corrected in source with a successful frontend build; outstanding optional hosting and fixture issues are recorded, not falsely closed.

## 8. API coverage and remaining checks

The [API reference](api-documentation.md) documents 95 method/path combinations. The automated functional scenarios and full backend suite verify core auth, CRUD, RBAC and assistant security cases, including valid and invalid inputs. The course requests valid/invalid testing for every endpoint; no exhaustive 95-operation positive/negative matrix has been executed, so this report does not claim complete endpoint-by-endpoint coverage. Test the remaining individual endpoint combinations separately if required.

- Live **MySQL 8.0** server migration and separate empty-schema `database/schema.sql` import verification. The TLS tests verify configuration, not a live MySQL connection.
- Live **Render + Supabase PostgreSQL + Vercel** production deployment and restart persistence smoke test. Confirm the backend revision, create a fictional ticket and staff reply, restart the actual service, sign in from a fresh client, and verify both records. Record the deployment URL, revision, date and observed result before marking N08 complete.

**D-3 course deliverable status:** The minimum documentation sections are complete: test plan, 18 six-field functional cases, 53 recorded unit cases (15 distinct functions), and defect reproduction, severity, expected/actual and fix/verification records. This does not certify the pending deployment, restart check or live presentation.

## 9. Code freeze and final demo rehearsal

The application source is frozen after the B08 route restoration; the final backend regression and frontend build passed. The final revision is designated by Git tag [`v1.0-test`](https://github.com/shishir9005/CampusPilot-AI/tree/v1.0-test). Keep further work to presentation and submission packaging; if a genuine blocking defect is discovered, fix it, rerun affected cases and document a new revision rather than silently moving the freeze tag.

**Final demo rehearsal (pending observation):**

- [ ] Start the local backend and frontend with a fictional demo database; verify both student and administrator sign-in.
- [ ] Ask about a broken dorm AC; inspect published citations, prepare a draft, cancel it, and confirm that no ticket was saved.
- [ ] Prepare and confirm a new draft; retry the same submission and check that exactly one ticket is created.
- [ ] Have staff assign the request and reply; sign in again as the student and verify the status and reply.
- [ ] Ask an unsupported question and demonstrate keyword/manual fallback without sending private data to a model.
- [ ] Check the live UI at 390 px and 1280 px through the complete student/staff journey. Capture only fictional demo records.

Record the observed results and date separately from the existing automated test run. Do not report a hosted service restart or successful production deployment until the external checks above pass.

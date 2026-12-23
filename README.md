# CampusPilot AI · International Student Service Platform

**Official course project:** Design and Implementation of the Service Platform for International Students in China (T-01)  
**Group leader and AI engineer:** SHISHIR MD SHIFAT HOSSAIN ([shishir9005](https://github.com/shishir9005))  
**Full-stack developer:** RAHMAN MD SHAKIBUR ([Mohammad-Shakib-2004](https://github.com/Mohammad-Shakib-2004))

CampusPilot AI addresses fragmented campus-service information for international students in China. It combines an authenticated student portal, administrative service management, and a grounded agentic AI assistant in a three-tier, responsive web application with a Liquid Glass-inspired interface.

**Recommended demonstration:** run the complete application locally using the SQLite quick start below. Public frontend hosting is configured, but the hosted backend is not verified.

## 1. Features

- **Role-based access:** student registration and login, separate staff login, JWT rotation and logout blacklisting, in-memory browser tokens, profile editing and password changes. Privileged roles cannot be set through public registration.
- **Service directory and request management:** ten China-specific service categories; search, details, attachments, edits to pending own tickets, idempotent confirmation, staff assignment, status history, replies, notifications and staff-only CSV export.
- **Announcements, FAQ and knowledge base:** searchable published guides, staff content management, pinning, priority and event-driven notifications.
- **Agentic AI assistant:** authenticated `POST /api/v1/assistant/ask/`; bounded model-directed tool selection, local MCP tools for retrieving published guidance and preparing a draft, trusted Django status lookup, verified exact-source quotations, editable draft and explicit student confirmation. The assistant cannot submit tickets itself. Unsupported questions and model outages retain local guidance and manual submission.
- **Student Profile Centre:** personal, academic, immigration, accommodation, emergency contacts and document metadata, private document verification and authenticated downloads.
- **Staff console:** dashboards, statistics, user activation, audit records and platform settings; instant support chat with seven-day message retention and WebRTC audio-call signalling.
- **Responsive UI:** light/dark/system themes, reusable glass components, accessible reduced-motion support and student/staff layouts.

The sample guidance and records are fictional demonstrations, not authoritative immigration or university policy. Real deployment requires reviewed institutional content, private storage, operational security and verified hosting.

## 2. Architecture and technology

![CampusPilot AI three-tier architecture](docs/architecture.svg)

| Layer | Technologies and role |
|---|---|
| Presentation | React 18, Vite 6, Tailwind CSS, React Router 6, Axios, Recharts, Lucide |
| Application | Python 3.12, Django 5.2, DRF 3.16, SimpleJWT, BCrypt password hashing, drf-spectacular/OpenAPI |
| AI / tools | Official Python MCP SDK over local stdio, reviewed guidance retrieval, MiniLM (384-dimensional vectors), NumPy, Groq GPT-OSS 120B by default, optional explicit OpenRouter free-model configuration |
| Data | MySQL 8.0 design and standalone [schema](database/schema.sql); Django migrations with SQLite for reproducible local testing; external PostgreSQL is also supported through DATABASE_URL |
| Deployment | Vite static frontend, Gunicorn/WhiteNoise backend, optional private S3-compatible object storage |

Django validates user identity and authorisation before data access. The model receives only reviewed demo guidance and safe intent information; private tickets and student documents stay within the authenticated application. Exact-source verification establishes quotation provenance, not guaranteed factual accuracy.

## 3. Local quick start (recommended for the course defence)

**Prerequisites:** Git, Python 3.12, Node.js 22+ with npm, two terminal windows, and internet access for the initial dependency installation. No cloud database or real model key is necessary to demonstrate the portal and manual request workflow.

Clone the repository:

```sh
git clone https://github.com/shishir9005/CampusPilot-AI.git
cd CampusPilot-AI
```

### Backend — macOS / Linux

Run from the cloned project root:

```sh
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt -r requirements-mcp.txt
export DJANGO_SETTINGS_MODULE=config.settings.dev DB_ENGINE=sqlite DATABASE_URL=""
export ENABLE_EMBEDDINGS=0 GROQ_API_KEY="" OPENROUTER_API_KEY=""
export INIT_ADMIN_PASSWORD='AdminPass2026!' DEMO_STUDENT_PASSWORD='StudentPass2026!'
python manage.py migrate --noinput
python manage.py init_admin
python manage.py seed_demo_data
python manage.py seed_demo_articles
python manage.py runserver 8000
```

### Backend — Windows PowerShell

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt -r requirements-mcp.txt
$env:DJANGO_SETTINGS_MODULE="config.settings.dev"
$env:DB_ENGINE="sqlite"
$env:DATABASE_URL=""
$env:ENABLE_EMBEDDINGS="0"
$env:GROQ_API_KEY=""
$env:OPENROUTER_API_KEY=""
$env:INIT_ADMIN_PASSWORD="AdminPass2026!"
$env:DEMO_STUDENT_PASSWORD="StudentPass2026!"
.\.venv\Scripts\python.exe manage.py migrate --noinput
.\.venv\Scripts\python.exe manage.py init_admin
.\.venv\Scripts\python.exe manage.py seed_demo_data
.\.venv\Scripts\python.exe manage.py seed_demo_articles
.\.venv\Scripts\python.exe manage.py runserver 8000
```

### Frontend — second terminal (all platforms)

From the project root:

```sh
cd frontend
npm ci
npm run dev
```

Open **http://localhost:5173/**. Vite proxies `/api` and `/media` to Django at port 8000. API health: http://127.0.0.1:8000/api/v1/health/; Swagger: http://127.0.0.1:8000/api/docs/.

**Local demonstration credentials (fresh fictional database only):**

| Role | Username | Password | Login |
|---|---|---|---|
| Administrator | admin | AdminPass2026! | /admin/login |
| Student | student_demo | StudentPass2026! | /login |

These are public sample credentials, never production credentials. Seeding does not reset passwords on existing accounts. If using an existing database, use its configured accounts. Do not upload real passports, private files or personal records for the course demo.

### Optional live AI and semantic retrieval

The initial quick start intentionally has no external inference key and uses local keyword guidance. To demonstrate live model-directed actions, put the selected provider key in the ignored `backend/.env`, remove the empty key override from the shell environment (`unset GROQ_API_KEY` / `unset OPENROUTER_API_KEY` on macOS/Linux, or `Remove-Item Env:GROQ_API_KEY` / `Remove-Item Env:OPENROUTER_API_KEY` on PowerShell for the chosen provider), and restart the backend. Never place an API key in Vite variables or commit it. See [MCP integration](docs/mcp.md) and [model/index setup](docs/embeddings.md). Set `ENABLE_EMBEDDINGS=1` and follow the documented optional embedding setup if semantic retrieval is required. Model access, quotas and network availability are not guaranteed. Review all output before confirming any request.

### Database choices

SQLite is used by the verified local acceptance tests. For MySQL 8.0, configure `DB_ENGINE=mysql` and the appropriate private `DB_*` settings or `DATABASE_URL`. An external PostgreSQL URL takes precedence over `DB_ENGINE`. Apply Django migrations to an empty database; the standalone MySQL DDL is an alternative schema reference/import for a separate empty database, not a script to run over an already migrated database. See [.env.example](.env.example) and [deployment instructions](docs/deployment-guide.md).

## 4. Course deliverables and evidence

| Deliverable | Status / file |
|---|---|
| D-1: Software Requirements Specification | [SRS](docs/SRS.md), [use cases](docs/use-cases.svg), [data dictionary](docs/data-dictionary.md) |
| D-2: System design and development | [Design report](docs/system-design.md), [architecture](docs/architecture.svg), [ER diagram](docs/er.svg), [wireframes](docs/wireframes.svg), [95-operation API reference](docs/api-documentation.md) |
| D-3: Test report | [Test plan, 18 functional cases, 53 unit cases, bug records](docs/test-report.md); [functional log](docs/test-evidence/d3-functional-2026-12-23.txt), [unit log](docs/test-evidence/d3-unit-2026-12-23.txt) |
| D-4: Presentation | Separate course presentation file, included with final submission after approval |
| D-5: README and full source | This README; [backend](backend/), [frontend](frontend/), [database/schema.sql](database/schema.sql) |

Additional documentation: [team plan](docs/team.md), [MCP](docs/mcp.md), [embeddings and model evaluation](docs/embeddings.md), [deployment guide](docs/deployment-guide.md).

## 5. Verification and demonstration

**Recorded test results (23 December 2026):**
- Functional acceptance rerun: **18/18 passed**, 0 failed (SQLite).
- Unit rerun: **53/53 passed**, across 15 distinct test functions, 0 failed; one database-dependent test deselected from the unit-only run.
- Final full backend regression: **114 passed, 0 failed, 0 skipped**, 45 warnings, in 47.64 seconds. Earlier full local suite: **101 passed, 8 skipped, 0 failed**. Runs are separate; do not add counts together. [Final regression log](docs/test-evidence/d3-regression-2026-12-23.txt).
- Fresh checkout setup: core and MCP dependencies installed, SQLite migrations and demo seeds succeeded, Django check reported zero issues, health and both demo login API requests returned HTTP 200. Tested source revision `d91795b18eedf236fe540aac750851611da45ebc`.
- Final production frontend build: Vite succeeded in 8.17 seconds after restoring the protected assistant route; entry JS 76.91 kB (21.75 kB gzip) and assistant chunk 3.77 kB. Historical optimised entry was 76.72 kB, originally 914.32 kB. Historical Chromium testing found no horizontal overflow or console errors on seven routes at 390 and 1280 px.
- Full hosted deployment, live MySQL migration and actual server-restart persistence remain unverified.

From the backend activated environment (as above):

```sh
python manage.py check
python -m pytest -v tests/test_functional_ft01_ft18.py
python -m pytest -v tests/test_planner.py tests/test_llm.py tests/test_guidance_boundaries.py tests/test_mysql_tls.py -m 'not django_db'
```

From the frontend: `npm run build`. See [D-3 test report](docs/test-report.md) for exact test conditions, outcomes, warnings and remaining checks.

**Ten-minute live defence suggested flow:** student signs in → browses guide → uses assistant to prepare an editable draft (if live inference is available) → cancels without creating a ticket → explicitly confirms a new ticket → staff assigns/answers → student sees reply and status. If inference is unavailable, use local guidance and manual request creation. Use fictional data, check both logins and practise the sequence before submission.

## 6. Public frontend links and deployment status

- [Vercel frontend](https://campuspilot-ai.vercel.app/) — page and entry asset returned HTTP 200 on 23 December; authenticated end-to-end operation is not verified.
- [GitHub Pages](https://shishir9005.github.io/CampusPilot-AI/) — [successful Pages workflow](https://github.com/shishir9005/CampusPilot-AI/actions/runs/51279229750), but deployed HTML currently references a root-relative entry asset which returns 404 outside the repository subpath. Treat this URL as a hosting preview requiring base-path correction, not a working demo.
- [Render backend health](https://campuspilot-backend-nqt0.onrender.com/api/v1/health/) — no response within a 30-second probe; hosted backend is not verified.

The deployment configuration is present in [render.yaml](render.yaml), [build.sh](backend/build.sh), [start.sh](backend/start.sh), [Vercel rewrite rules](frontend/vercel.json) and the [Pages workflow](.github/workflows/deploy-pages.yml). Deploy only with private environment variables, a persistent external database, suitable storage and the correct frontend origin. Use `VITE_API_BASE_URL` for the hosted backend URL ending in `/api/v1`. See the [cloud deployment guide](docs/deployment-guide.md) for configuration and verification. Public hosting is an optional course bonus; the local demo is the submission-ready path.

## 7. Repository layout and collaboration

```text
backend/
  apps/                Django domain apps and authenticated assistant
  config/              Settings, API routes and permissions
  tests/               Functional, unit and security checks
  requirements*.txt    Core, MCP and optional AI dependencies
database/schema.sql    MySQL relational design
frontend/
  src/                 React pages, routes, components and API services
  package-lock.json    Reproducible npm dependencies
docs/                  Requirements, designs, API, test evidence and team plan
render.yaml            Optional Render deployment configuration
```

### Core development contributions

- **SHISHIR MD SHIFAT HOSSAIN — Group Leader / AI Engineer:** project planning and requirements; system architecture and integration; LLM provider integration/evaluation; agentic RAG over ten reviewed guides; MCP server and tool-calling orchestration; database-backed authenticated assistant and status lookup; assistant UI and explicit-confirmation flow; privacy safeguards, injection/citation tests, deployment configuration, integration verification and final documentation. Repository evidence: [agent](backend/apps/assistant/agent.py), [MCP implementation](docs/mcp.md), [assistant UI](frontend/src/pages/student/AssistantPage.jsx), [retrieval and tool integration](https://github.com/shishir9005/CampusPilot-AI/commit/735d55b), [production MCP and reviewed vectors](https://github.com/shishir9005/CampusPilot-AI/commit/74e9e29), [security boundary tests](https://github.com/shishir9005/CampusPilot-AI/commit/77d5cee).
- **RAHMAN MD SHAKIBUR — Full-Stack Developer:** student and staff portal, responsive React UI, Django REST implementation, relational data models, authentication, profiles, dashboards, service requests, support chat and signalling, and functional verification. Evidence: [full-stack implementation](https://github.com/shishir9005/CampusPilot-AI/commit/34388ac), [support calling](https://github.com/shishir9005/CampusPilot-AI/commit/046174a), [functional test cases](https://github.com/shishir9005/CampusPilot-AI/commit/cd90ea5).

SHISHIR leads integration and reviews pull requests; Shakib develops on task branches and opens PRs. Both contribute to review, testing, documentation and the defence. See the [team plan](docs/team.md) and actual [commit history](https://github.com/shishir9005/CampusPilot-AI/commits/main/). AI-assisted coding and documentation were used; the team is responsible for verifying, understanding and explaining the delivered implementation.

## 8. Third-party libraries and acknowledgement

The project uses open-source packages and publicly documented frameworks: [Django](https://github.com/django/django), [Django REST Framework](https://github.com/encode/django-rest-framework), [React](https://github.com/facebook/react), [Vite](https://github.com/vitejs/vite), [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss), [Axios](https://github.com/axios/axios), [MCP Python SDK](https://github.com/modelcontextprotocol/python-sdk), [Sentence Transformers](https://github.com/UKPLab/sentence-transformers), [MiniLM model](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) and [NumPy](https://github.com/numpy/numpy). Complete dependency declarations are in `backend/requirements*.txt`, `frontend/package.json` and the lockfile. External model providers and models have their own terms and limits.

CampusPilot AI project code is released under the [MIT License](LICENSE). Third-party software retains its respective licences.

## 9. Final submission checklist

- [x] D-1 requirements, diagrams and data dictionary
- [x] D-2 architecture, ER diagram, wireframes and API reference
- [x] D-3 test plan, functional and unit results, defect records
- [x] D-5 README, dependency installation, demo accounts and source code
- [x] Code freeze baseline: [`v1.0-test`](https://github.com/shishir9005/CampusPilot-AI/tree/v1.0-test).
- [ ] Export the final D-4 presentation; add the final course report and source to the required submission ZIP.
- [ ] Rehearse the complete local student-to-staff workflow and verify all demo screens.
- [ ] Follow the teacher's specified ZIP filename and confirm the roster/ID convention for a four-person group before uploading.
- [ ] Optional: verify the public deployment end to end for the cloud bonus.

Do not include `.env`, credentials, virtual environments, generated dependencies, local databases, private uploads or real identity details in the submitted archive.

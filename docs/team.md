# Team plan and contribution log

Target 21–23 December 2026. The course allocates four academic hours to requirements and twelve to development. Use 24 December for critical fixes and defence if available. Confirm T-01 registration, the four-member arrangement and final ZIP naming with the instructor. The printed template assumes pairs.

|No.|Owner|Phase 1 branch|Phase 1 deliverable|Later responsibility|
|---|---|---|---|---|
|1|SHISHIR (@shishir9005) · Project leader and AI engineer|`main`|[Review requirements, AI acceptance criteria and API agreement](tasks/leader.md) · [Issue #3](https://github.com/shishir9005/CampusPilot-AI/issues/3)|Architecture, shared frontend/src/api.js, backend/assistant/, frontend/src/features/assistant/, integration and release|
|2|Mehedi (@mdmehedih148) · Frontend and UI|`docs/frontend-review`|[Review screens and forms](tasks/frontend.md) · [Issue #1](https://github.com/shishir9005/CampusPilot-AI/issues/1)|React portal, routing, forms, accessibility and responsive layout|
|3|Shakib (@Mohammad-Shakib-2004) · Backend and database|`docs/backend-review`|[Review data and permissions](tasks/backend.md) · [Issue #2](https://github.com/shishir9005/CampusPilot-AI/issues/2)|Django accounts, portal API, migrations, database/schema.sql, seeds and backend tests|
|4|QA and documentation member|`docs/test-plan`|Review the use cases against the SRS and open a PR for docs/test-plan.md with at least 15 expected outcomes|Fictional data review, independent testing, evidence, bug log and presentation|

## Milestones

SHISHIR and Shakib own cloud deployment. Mehedi and QA own mobile responsiveness.

- Day 1. Confirm each person can clone and push a branch. Review the two roles, ownership rules, six use cases and dictionary. SHISHIR commits directly to `main` and reviews teammate pull requests. Each teammate pushes their own branch and opens a documentation PR into `main`. SHISHIR records decisions and freezes API v1 after agreement. Keep implementation for the design and development sessions.
- Day 2. Review ER relationships, architecture and wireframes. Integrate login and one announcement read first. Then add content and ticket CRUD. SHISHIR owns Sentence Transformers, NumPy retrieval, OpenRouter free-model tool selection, local MCP, orchestration, validation and evaluation. Keep the ordinary portal runnable without an AI key.
- Day 3. Finish integration within the first two hours. Freeze features, verify both roles, run at least five unit tests and 15 functional cases, review ten answerable and three unsupported questions, rehearse the 10-minute demo and five-minute Q&A.

## Integration agreements to review

Frontend uses Vite on port 5173 with /api proxied to Django on port 8001. SHISHIR owns the shared Fetch helper and token refresh. Backend owns the Django URL configuration and will mount the assistant route when ready. Frontend owns the route and navigation for the assistant screen. SHISHIR supplies the component. Coordinate changes to those shared boundaries in the PR.

For 20 meaningful changes, plan work around real outputs. Examples include requirements review, permissions matrix, form specifications, test plan, API agreement, schema, seed data, registration, login, announcements, articles, requests, comments, navigation, search, ticket forms, assistant UI, retrieval, MCP, tool validation, evaluation and regression fixes.

## Actual contributions

Add a row after each reviewed change. Record only completed work. Each member should be able to explain the schema, API, interface and assistant.

|Contributor|Date|PR or commit|Work verified|AI assistance used|
|---|---|---|---|---|

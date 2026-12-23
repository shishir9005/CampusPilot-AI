# System Design — International Student Service Platform (D-2)

**Project:** Design and Implementation of the Service Platform for International Students in China (CampusPilot AI · Liquid Glass Edition)

## Deliverable checklist

| Required design artifact | Repository evidence |
|---|---|
| Three-tier architecture | Diagram below and [architecture.svg](architecture.svg) |
| ER diagram and schema | Section 2, [er.svg](er.svg), [database/schema.sql](../database/schema.sql), [field-by-field data dictionary](data-dictionary.md) |
| API endpoint table (method, path, parameters, response, permissions and errors) | [Final API specification](api-documentation.md), with concrete JSON examples and Swagger/OpenAPI |
| UI wireframes (minimum five screens) | [wireframes.svg](wireframes.svg), eight screens: sign-in, registration, dashboard, announcements, knowledge centre, requests, assistant and administration |

## 1. Three-Tier Architecture

```mermaid
flowchart LR
  subgraph Client["Presentation tier (React 18 + Vite)"]
    UI["Student and admin portals"]
    AssistUI["AI assistant and draft review"]
    SupportUI["Support messenger and audio calls"]
    API["Axios API client, JWT refresh"]
  end

  subgraph Server["Application tier (Django 5 + DRF)"]
    Auth["Accounts, JWT, RBAC, audit"]
    Svc["Services and categories"]
    Req["Service requests, attachments, status, comments"]
    Ann["Announcements"]
    Notif["Notifications and support messaging / call signaling"]
    KB["Knowledge base and published guides"]
    Profile["Student profiles and private documents"]
    AI["Authenticated assistant endpoint"]
    Agent["Agent orchestration and evidence checks"]
    MCP["Local MCP: search_guidance, prepare_request"]
  end

  subgraph Data["Persistence tier"]
    DB[("Relational DB: SQLite local tests; MySQL 8.0 schema; PostgreSQL deployment target")]
    Media[("Private media: local storage or S3-compatible bucket")]
    Index[("Local reviewed-guide MiniLM index")]
  end
  Provider["Configured LLM provider (Groq / optional OpenRouter)"]

  UI --> API
  AssistUI --> API
  SupportUI --> API
  API -- "HTTPS JSON / multipart" --> Server
  Auth & Svc & Req & Ann & Notif & KB & Profile --> DB
  Req & Notif & Profile --> Media
  AI --> Agent
  Agent --> MCP
  MCP --> KB
  MCP --> Index
  Agent -- "Reviewed public content / fixed safe intent only" --> Provider
  Agent -- "Draft only; no ticket creation" --> AssistUI
  AssistUI -- "Explicit confirmation via normal request endpoint" --> API
```

The assistant is exposed at `POST /api/v1/assistant/ask/` and requires authentication. For supported topics, Django orchestrates a bounded turn with up to two tool calls and three model requests. The local MCP server runs through stdio, retrieves published guidance, and can prepare an editable dorm AC repair draft. The model does not receive private records or the student's raw ticket ID. Django verifies quotations against the current published evidence. Request status lookup is local and limited to the authenticated user's permissions. The normal ticket endpoint handles explicit student confirmation and idempotency. A cancelled draft creates no ticket.

The semantic index uses ten reviewed guides with MiniLM embeddings (384 dimensions). Local keyword retrieval and manual submission remain available without model access. Student profile files use authenticated download endpoints. Support chat and WebRTC call signaling are handled by the notifications module, with role checks at the API boundary.

**Verification boundary:** The D-3 report records local SQLite tests. The MySQL schema is a supported design target; live MySQL migration, cloud PostgreSQL deployment and actual restart persistence are separate checks, not verified by local tests.

See [API documentation](api-documentation.md), [MCP tools](mcp.md), [knowledge index and model setup](embeddings.md), [current test evidence](test-report.md), and [deployment guide](deployment-guide.md).

## 2. Database Entity Relationships (3NF)

```mermaid
erDiagram
  accounts_user ||--o{ requests_service_request : submits
  accounts_user |o--o{ requests_service_request : assigned_to
  accounts_user ||--o{ notifications_notification : receives
  accounts_user |o--o{ announcements_announcement : authors
  accounts_user |o--o{ accounts_admin_audit_log : performs
  services_category ||--o{ services_service : groups
  services_category ||--o{ requests_service_request : classifies
  services_category ||--o{ kb_faq : categorizes
  services_category ||--o{ kb_article : categorizes
  services_service |o--o{ requests_service_request : referenced_by
  requests_service_request ||--o{ requests_attachment : has
  requests_service_request ||--o{ requests_status_log : tracks
  requests_service_request ||--o{ requests_comment : contains
  accounts_user ||--o| sp_student_profile : has
  accounts_user ||--o{ sp_student_document : owns
  sp_student_document ||--o{ sp_document_verification : reviewed_in
  accounts_user ||--o{ notifications_support_message : student_thread
  accounts_user ||--o{ notifications_call_session : call_student
  notifications_call_session ||--o{ notifications_call_ice : candidates
```

The diagram shows representative relationships rather than every table and foreign key. Profile, document verification and support-message relationships are taken from the SQL schema; the call-session and ICE-candidate relationships are defined in Django notifications migration 0004. The local AI index does not store student questions.

The MySQL 8.0 reference DDL lives in [database/schema.sql](../database/schema.sql). Django migrations under `backend/apps/*/migrations/` define runtime database creation. Validate the standalone DDL and migrations on separate empty schemas before claiming live MySQL verification.

## 3. Liquid Glass Design System

Styling is modularized into four stylesheets imported from `frontend/src/main.jsx`:
- `frontend/src/styles/tokens.css` — Typography scale, radii (`8px`–`9999px`), spacing, z-index layers, spring motion curves.
- `frontend/src/styles/light-theme.css` — Soft sky/cyan/pearl mesh canvas, high-legibility translucent white glass tokens, `#007AFF` accent.
- `frontend/src/styles/dark-theme.css` — Deep slate ambient mesh (`#070B14`), controlled luminous glass surfaces, `#38BDF8` accent.
- `frontend/src/styles/liquid-glass.css` — GPU-friendly `backdrop-filter` rules on primary & floating containers only, `@supports` fallback, reduced-motion overrides, zero-FOUC bootstrap script in `frontend/index.html`.

All screens compose 15 standardized primitives in `frontend/src/components/glass/`:
`GlassCard`, `GlassButton`, `GlassInput`, `GlassSearchBar`, `GlassModal`, `GlassSidebar`, `GlassNavbar`, `GlassDropdown`, `GlassTabBar`, `GlassBadge`, `GlassNotification`, `GlassTable`, `GlassStatCard`, `GlassProfileCard`, `GlassLoadingIndicator`.


## 4. Student and staff navigation flow

The eight [wireframes](wireframes.svg) define the main screen layout. This flow maps those screens and the concrete React routes, including the restored assistant route.

```mermaid
flowchart TD
    Landing["Landing /"] --> Login["Student sign-in /login"]
    Landing --> Register["Register /register"] --> Login
    Login --> Dashboard["Dashboard /student/dashboard"]
    Dashboard --> Directory["Service list /student/services"] --> Detail["Service detail /student/services/:id"] --> Form["New request /student/requests/new"]
    Dashboard --> Guide["Knowledge centre /student/knowledge-base"]
    Dashboard --> AI["Assistant /student/assistant"] --> Review["Review editable draft"]
    Review -->|Cancel| AI
    Review -->|Explicit confirmation| Embedded["Submit embedded NewRequestPage form"]
    Embedded --> List
    Form --> List["My requests /student/requests"] --> Ticket["Request detail /student/requests/:id"]
    Dashboard --> Notices["Announcements /student/announcements"]
    Landing --> AdminLogin["Staff sign-in /admin/login"] --> Admin["Management /admin/dashboard"] --> Queue["Request queue /admin/requests"] --> Work["Assign and reply /admin/requests/:id"]
    Work --> Ticket
```

Separate login routes and protected route guards keep student and admin workflows distinct. The assistant route prepares a draft; the existing NewRequestPage component embedded in the assistant submits only after explicit user confirmation. A student can return from the request detail to the refreshed list after editing a pending ticket. Loading, empty and validation states belong to each screen flow; the final demonstration should exercise them.

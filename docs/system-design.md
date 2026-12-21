# System Design — International Student Service Platform (D-2)

**Project:** Design and Implementation of the Service Platform for International Students in China (CampusPilot AI · Liquid Glass Edition)

## 1. Three-Tier Architecture

```mermaid
flowchart LR
  subgraph Client["Presentation Tier (React 18 + Vite)"]
    UI["Liquid Glass UI (15 Primitives)"]
    Router["Role-Guarded Routes"]
    API["Axios Client + JWT Refresh Queue"]
  end

  subgraph Server["Application Tier (Django 5 + DRF)"]
    Auth["accounts (JWT, RBAC, Audit)"]
    Svc["services (10 Categories, CRUD)"]
    Req["requests (Workflow, Uploads, Logs)"]
    Ann["announcements (Priority, Broadcast)"]
    Notif["notifications (Event-Driven)"]
    KB["knowledge_base (FAQs, Articles, Stats)"]
  end

  subgraph Data["Persistence Tier (MySQL 8.0 3NF)"]
    DB[("issp_db (InnoDB, utf8mb4)")]
    Media[("Local / S3 / R2 Media Storage")]
  end

  UI --> Router --> API
  API -- "HTTPS JSON / Multipart" --> Server
  Auth & Svc & Req & Ann & Notif & KB --> DB
  Req --> Media
```

## 2. Database Entity Relationships (3NF)

```mermaid
erDiagram
  accounts_user ||--o{ requests_service_request : submits
  accounts_user ||--o{ requests_service_request : assigned_to
  accounts_user ||--o{ notifications_notification : receives
  accounts_user ||--o{ announcements_announcement : authors
  accounts_user ||--o{ accounts_admin_audit_log : performs
  services_category ||--o{ services_service : groups
  services_category ||--o{ requests_service_request : classifies
  services_category ||--o{ kb_faq : categorizes
  services_category ||--o{ kb_article : categorizes
  services_service ||--o{ requests_service_request : referenced_by
  requests_service_request ||--o{ requests_attachment : has
  requests_service_request ||--o{ requests_status_log : tracks
  requests_service_request ||--o{ requests_comment : contains
```

The authoritative MySQL 8.0 DDL lives in [database/schema.sql](../database/schema.sql) and stays synchronized with Django migrations under `backend/apps/*/migrations/`.

## 3. Liquid Glass Design System

Styling is modularized into four stylesheets imported from `frontend/src/main.jsx`:
- `frontend/src/styles/tokens.css` — Typography scale, radii (`8px`–`9999px`), spacing, z-index layers, spring motion curves.
- `frontend/src/styles/light-theme.css` — Soft sky/cyan/pearl mesh canvas, high-legibility translucent white glass tokens, `#007AFF` accent.
- `frontend/src/styles/dark-theme.css` — Deep slate ambient mesh (`#070B14`), controlled luminous glass surfaces, `#38BDF8` accent.
- `frontend/src/styles/liquid-glass.css` — GPU-friendly `backdrop-filter` rules on primary & floating containers only, `@supports` fallback, reduced-motion overrides, zero-FOUC bootstrap script in `frontend/index.html`.

All screens compose 15 standardized primitives in `frontend/src/components/glass/`:
`GlassCard`, `GlassButton`, `GlassInput`, `GlassSearchBar`, `GlassModal`, `GlassSidebar`, `GlassNavbar`, `GlassDropdown`, `GlassTabBar`, `GlassBadge`, `GlassNotification`, `GlassTable`, `GlassStatCard`, `GlassProfileCard`, `GlassLoadingIndicator`.

# API Documentation (v1)

Base URL (local dev): `http://127.0.0.1:8000/api/v1/`
Interactive OpenAPI / Swagger UI: `/api/docs/` · ReDoc: `/api/redoc/` · Raw Schema: `/api/schema/`

Authentication uses `Authorization: Bearer <access_jwt>` with automatic refresh rotation and logout blacklisting.

| Area | Method & Endpoint | Permission | Purpose |
|---|---|---|---|
| Health | `GET /api/v1/health/` | Public | Liveness check |
| Auth | `POST /api/v1/auth/register/` | Public | Register `STUDENT` (rejects client-supplied `role`/`is_staff`) |
| Auth | `POST /api/v1/auth/login/` | Public | Issue JWT access & refresh pair + user profile |
| Auth | `POST /api/v1/auth/refresh/` | Public | Rotate JWT refresh & issue new access token |
| Auth | `POST /api/v1/auth/logout/` | Authenticated | Blacklist submitted refresh token (`204`) |
| Auth | `GET, PATCH /api/v1/auth/me/` | Authenticated | Read or update current user profile |
| Auth | `POST /api/v1/auth/change-password/` | Authenticated | Verify current password and set new one |
| Directory | `GET /api/v1/categories/` | Public | List active service categories |
| Directory | `POST, PATCH, DELETE /api/v1/categories/{id}/` | Admin | Manage service categories |
| Directory | `GET /api/v1/services/` | Public | Search/filter active services (`?category=&search=&is_featured=`) |
| Directory | `POST, PATCH, DELETE /api/v1/services/{id}/` | Admin | Full service directory CRUD |
| Requests | `GET /api/v1/requests/` | Owner / Admin | List own requests (Student) or all requests (Admin) |
| Requests | `POST /api/v1/requests/` | Student | Submit request (multipart file upload + `idempotency_key`) |
| Requests | `GET /api/v1/requests/{id}/` | Owner / Admin | Full detail with attachments, status logs & comments (`404` for other students) |
| Requests | `PATCH /api/v1/requests/{id}/` | Pending Owner / Admin | Student edits while `PENDING`; Admin updates workflow status & remarks |
| Requests | `DELETE /api/v1/requests/{id}/` | Pending Owner / Admin | Delete pending request (Student) or any request (Admin) |
| Requests | `POST /api/v1/requests/{id}/attachments/` | Owner / Admin | Upload additional attachment (max 10 MB) |
| Requests | `POST /api/v1/requests/{id}/comments/` | Owner / Admin | Append reply & trigger notification |
| Requests | `GET /api/v1/requests/export-csv/` | Admin | Download filtered requests CSV export |
| Notices | `GET /api/v1/announcements/` | Public | Published notices (Student/Public) or all incl. drafts (Admin) |
| Notices | `POST, PATCH, DELETE /api/v1/announcements/{id}/` | Admin | Manage notices; urgent/important broadcasts notify students |
| Alerts | `GET /api/v1/notifications/` | Authenticated | User notification feed (`?unread=true`) |
| Alerts | `GET /api/v1/notifications/unread-count/` | Authenticated | Fast unread badge counter |
| Alerts | `POST /api/v1/notifications/{id}/read/` | Authenticated | Mark single notification as read |
| Alerts | `POST /api/v1/notifications/mark-all-read/` | Authenticated | Mark all user notifications as read |
| KB | `GET, POST, PATCH, DELETE /api/v1/faqs/` | Public R / Admin W | Categorized FAQs with view counter |
| KB | `GET, POST, PATCH, DELETE /api/v1/articles/` | Public R / Admin W | Knowledge base articles with view counter |
| Admin | `GET /api/v1/admin/statistics/` | Admin | Live KPIs, status distribution, category & monthly charts |
| Admin | `GET, PATCH /api/v1/admin/users/` | Admin | Search users and activate/deactivate accounts |
| Admin | `GET /api/v1/admin/audit-logs/` | Admin | Chronological administrative audit trail |
| Admin | `GET, PATCH /api/v1/settings/{key}/` | Public R / Admin W | Platform configuration settings |

## Unified Error Format

```json
{
  "error": {
    "detail": "Administrator privileges are required for this action.",
    "status": 403
  }
}
```

## CampusPilot AI

The student page at `/student/assistant` calls `POST /api/v1/assistant/ask/` with the signed-in user's bearer token. Send a question of 1–500 characters. Choose one operation per call.

| Input | Behavior |
|---|---|
| `{"question":"How do I report a broken dorm AC?"}` | Search published guidance. Expand a citation to read the excerpt. |
| `{"question":"Broken dorm AC","prepare_draft":true}` | Students can request an editable AC repair draft. |
| `{"question":"Check status","request_id":7}` | Fetch the current reference and status in Django. Students can access only their own requests. |

The response contains actions, sources, nullable answer and nullable draft. Optional mode, notice and status describe the outcome. An empty answer with related sources means the student should check the cited material. Invalid inputs return 400, missing authentication 401, forbidden drafting 403 and hidden or missing tickets 404.

Each of the ten demo guides has one standard model question. Unrecognized or ambiguous questions search locally and return a notice with up to three related sources. Only AC repair supports drafting. Install the [MCP dependencies](mcp.md) and follow the [index and provider setup](embeddings.md) for model assistance. The basic web install supports local search and ticket status.

Cancel discards the editable draft. Confirm sends the reviewed fields to `POST /api/v1/requests/` with a single idempotency key reused on retry. The assistant endpoint never submits a request.

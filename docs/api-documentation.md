# API Documentation (v1) — D-2 Final Contract

**Revision:** 2026-12-23 (complete route inventory). This reference describes the implemented Django REST API, not the initial proposed contract. Base URL: `http://127.0.0.1:8000/api/v1/`. Interactive API schema: `/api/docs/` (Swagger), `/api/redoc/` and `/api/schema/`.

## Conventions

- All paths in the tables are relative to `/api/v1/` and use a trailing slash. JSON is the default request and response format. Uploads use `multipart/form-data`; CSV and authorized file downloads are non-JSON responses.
- Protected operations require `Authorization: Bearer <access_jwt>`. Students cannot set privileged roles or act on another student's private ticket. Staff access is enforced in Django, not just hidden in the UI.
- The default JWT lifetime is 30 minutes for access and 24 hours for refresh (configurable via `JWT_ACCESS_MINUTES`, `JWT_REFRESH_HOURS`). Refresh rotates the token and blacklists the previous refresh token. Logout blacklists the submitted refresh token. Browser tokens remain in memory.
- Paginated list endpoints return `{"count": N, "next": URL|null, "previous": URL|null, "results": [...]}`. Optional `page` and `page_size` (default 20, maximum 100) apply to DRF paginated collections; other single-operation endpoints may return arrays or objects, as listed.
- For the tables, fields in parentheses are optional or filter parameters unless stated otherwise. Models and serializers define the complete validation rules. IDs are positive integers; date/time strings use ISO 8601 as appropriate.
- Success: 200 returned object / list, 201 created, 204 no body. Errors: 400 invalid input, 401 missing/expired/invalid credentials, 403 forbidden role/action, 404 hidden or missing record, 405 unsupported method. Unexpected exceptions are not assumed to have a JSON envelope. DRF errors are wrapped by the configured handler; some explicit validation responses omit the status field.

## 1. Authentication and account management

| Method | Path | Who | Request / parameters | Response / errors |
|---|---|---|---|---|
| GET | `health/` | Public | None | 200 `{status:"ok",service:"issp-backend"}` (liveness only) |
| POST | `auth/register/` | Public | `username,password` (password_confirm,email,full_name,student_id,nationality,university,phone); password ≥8 and Django validation | 201 `{user:User,access,refresh}`; 400 duplicate or invalid fields, forbidden privilege fields |
| POST | `auth/login/` | Public | `username,password` | 200 `{access,refresh,user:User}`; 401 invalid credentials |
| POST | `auth/refresh/` | Public | `refresh` | 200 `{access,refresh}`; 400 missing, 401 revoked/invalid token |
| POST | `auth/logout/` | Signed in | `refresh` | 204; 400 missing or revoked/invalid refresh, 401 unauthenticated |
| GET | `auth/me/` | Signed in | None | 200 User; 401 |
| PATCH | `auth/me/` | Signed in | Any of full_name,email,nationality,university,phone,avatar_url,bio | 200 User; 400 validation, 401 |
| POST | `auth/change-password/` | Signed in | current_password,new_password,(new_password_confirm) | 200 `{detail}`; 400 incorrect current password, mismatch or policy; 401 |
| GET | `admin/users/` | Admin | Query: role,is_active,search,page,page_size | 200 Paginated<User>; 401/403 |
| GET | `admin/users/{id}/` | Admin | Path: id | 200 User; 401/403/404 |
| PATCH | `admin/users/{id}/` | Admin | Path: id; any of is_active,full_name,nationality,university,phone | 200 User; 400 self-deactivation/validation, 401/403/404 |
| GET | `admin/audit-logs/` | Admin | Query: action,entity_type,search,page,page_size | 200 Paginated<AuditLog>; 401/403 |

**User:** id, username, email, full_name, student_id, nationality, university, phone, role, avatar_url, bio, can_access_sensitive_docs, is_active, is_staff, date_joined, last_login. Passwords and hashes never appear in this serializer. **AuditLog:** id, actor, actor_username, action, entity_type, entity_id, description, ip_address, metadata, created_at (staff only).

## 2. Service directory (complete CRUD)

| Method | Path | Who | Request / parameters | Response / errors |
|---|---|---|---|---|
| GET | `categories/` | Public read | Query: is_active,search,ordering,page,page_size | 200 Paginated<Category>; non-admin sees active categories |
| POST | `categories/` | Admin | name; optional slug,description,icon,sort_order,is_active | 201 Category; 400 validation, 401/403 |
| GET | `categories/{id}/` | Public read | Path: id | 200 Category; 404 hidden/missing |
| PATCH / PUT | `categories/{id}/` | Admin | Path: id; Category writable fields (PATCH partial) | 200 Category; 400/401/403/404 |
| DELETE | `categories/{id}/` | Admin | Path: id | 204 if deletable; 401/403/404; referenced categories are subject to FK restrictions |
| GET | `services/` | Public read | Query: category,category_slug,is_featured,is_active,search,ordering,page,page_size | 200 Paginated<Service>; non-admin sees active services in active categories |
| POST | `services/` | Admin | category,title,description; optional slug,summary,eligibility,required_documents,office_location,contact_email,contact_phone,availability_hours,processing_time,external_url,cover_image_url,is_featured,is_active | 201 Service; 400 invalid fields/FK, 401/403 |
| GET | `services/{id}/` | Public read | Path: id | 200 Service; 404 hidden/missing |
| PATCH / PUT | `services/{id}/` | Admin | Path: id; Service writable fields (PATCH partial) | 200 Service; 400/401/403/404 |
| DELETE | `services/{id}/` | Admin | Path: id | 204; 401/403/404 |

**Category:** id, name, slug, description, icon, sort_order, is_active, service_count, created_at. **Service:** id, category, category_name, category_slug, category_icon, title, slug, summary, description, eligibility, required_documents, office_location, contact_email, contact_phone, availability_hours, processing_time, external_url, cover_image_url, is_featured, is_active, created_by, created_at, updated_at. IDs and creator/timestamps are server-assigned.

## 3. Service requests (complete CRUD, ownership and status)

| Method | Path | Who | Request / parameters | Response / errors |
|---|---|---|---|---|
| GET | `requests/` | Student own / Admin all | Query: status,priority,category,search,ordering,page,page_size | 200 Paginated<TicketSummary>; 401 |
| POST | `requests/` | Student | category,subject,description; optional service,priority,idempotency_key,file (≤10 MiB, allowed extensions); reuse idempotency key on retry | 201 TicketDetail; 200 same existing ticket on duplicate key; 400 invalid upload/fields, 401/403 |
| GET | `requests/{id}/` | Owner / Admin | Path: id | 200 TicketDetail; 401/404 other student's record |
| PATCH / PUT | `requests/{id}/` | Pending owner / Admin | Path: id. Student: subject,description,priority. Admin: status,priority,assigned_to,admin_remarks,remark | 200 TicketDetail; 400 invalid assignee/fields, 401/403 non-pending edit, 404 |
| DELETE | `requests/{id}/` | Pending owner / Admin | Path: id | 204; 401/403 non-pending delete, 404 |
| POST | `requests/{id}/attachments/` | Owner / Admin | Path: id; multipart file ≤10 MiB, allowed extensions | 201 Attachment; 400 missing/invalid file, 401/404 |
| POST | `requests/{id}/comments/` | Owner / Admin | Path: id; body | 201 Comment; 400 empty/invalid, 401/404; notifies relevant party |
| GET | `requests/export-csv/` | Admin | Query: same filters/search/order as ticket list | 200 text/csv export (formula-like values sanitised); 401/403 |

**TicketSummary:** id, reference_code, student, student_name, student_email, student_university, service, service_title, category, category_name, assigned_to, assigned_to_name, subject, priority, status, admin_remarks, attachment_count, created_at, updated_at. **TicketDetail:** TicketSummary plus description, submitted_via, attachments[], status_logs[], comments[]. **Attachment:** id, original_name, file_size, content_type, file_url, created_at. **StatusLog:** id, from_status, to_status, remark, changed_by, changed_by_name, created_at. **Comment:** id, body, author, author_name, author_role, created_at.

Ticket status values: PENDING, UNDER_REVIEW, APPROVED, REJECTED, COMPLETED. Priority: LOW, NORMAL, HIGH, URGENT. The server sets student identity and PENDING status on creation. The assistant prepares a draft only; confirmation invokes this normal endpoint.

## 4. Announcements and knowledge base (complete CRUD)

| Method | Path | Who | Request / parameters | Response / errors |
|---|---|---|---|---|
| GET | `announcements/` | Public read | Query: search,priority,status,is_pinned,ordering,page,page_size | 200 Paginated<Notice>; public sees published, currently available notices |
| POST | `announcements/` | Admin | title,body; optional summary,priority,status,is_pinned,publish_at | 201 Notice; 400/401/403 |
| GET | `announcements/{id}/` | Public read | Path: id | 200 Notice; 404 hidden/missing |
| PATCH / PUT | `announcements/{id}/` | Admin | Path: id; writable Notice fields (PATCH partial) | 200 Notice; 400/401/403/404 |
| DELETE | `announcements/{id}/` | Admin | Path: id | 204; 401/403/404 |
| GET | `articles/` | Public read | Query: category,status,search,ordering,page,page_size | 200 Paginated<Article>; non-admin sees published only |
| POST | `articles/` | Admin | category,title,body; optional slug,summary,tags,status | 201 Article; 400/401/403 |
| GET | `articles/{id}/` | Public read | Path: id | 200 Article, increments views; 404 hidden/missing |
| PATCH / PUT | `articles/{id}/` | Admin | Path: id; writable Article fields (PATCH partial) | 200 Article; 400/401/403/404 |
| DELETE | `articles/{id}/` | Admin | Path: id | 204; 401/403/404 |
| GET | `faqs/` | Public read | Query: category,is_published,search,ordering,page,page_size | 200 Paginated<FAQ>; non-admin sees published only |
| POST | `faqs/` | Admin | category,question,answer; optional sort_order,is_published | 201 FAQ; 400/401/403 |
| GET | `faqs/{id}/` | Public read | Path: id | 200 FAQ; increments view count; 404 hidden/missing |
| PATCH / PUT | `faqs/{id}/` | Admin | Path: id; writable FAQ fields (PATCH partial) | 200 FAQ; 400/401/403/404 |
| DELETE | `faqs/{id}/` | Admin | Path: id | 204; 401/403/404 |

**Notice:** id, title, summary, body, priority, status, is_pinned, publish_at, author, author_name, created_at, updated_at. **Article:** id, category, category_name, title, slug, summary, body, tags, status, view_count, author, author_name, created_at, updated_at. **FAQ:** id, category, category_name, question, answer, sort_order, is_published, view_count, created_at, updated_at. DRAFT/PUBLISHED are the notice and article statuses; author and timestamps are server-assigned.

## 5. AI assistant, notifications and administration

| Method | Path | Who | Request / parameters | Response / errors |
|---|---|---|---|---|
| POST | `assistant/ask/` | Signed in (draft: student) | question (1–500 characters); optional request_id **or** prepare_draft, never both | 200 AssistantResult; 400 invalid/unsupported draft, 401, 403 staff draft, 404 hidden ticket |
| GET | `notifications/` | Signed in, own | Query: unread=true/1,page,page_size | 200 Paginated<Notification>; 401 |
| GET | `notifications/unread-count/` | Signed in, own | None | 200 `{unread_count}`; 401 |
| POST | `notifications/{id}/read/` | Signed in, own | Path: id | 200 Notification; 401/404 |
| POST | `notifications/mark-all-read/` | Signed in, own | None | 200 `{marked_read}`; 401 |
| GET | `admin/statistics/` | Admin | None | 200 `{kpis,requests_by_status,requests_by_category,requests_by_month}`; 401/403 |
| GET | `settings/` or `settings/{key}/` | Public read | Query page/page_size for list; optional key path | 200 Paginated<Setting> or Setting; public only sees is_public; 404 |
| POST | `settings/` | Admin | key (unique, max 100 chars); optional value,description,is_public | 201 Setting; 400 duplicate/invalid key, 401/403 |
| PATCH / PUT | `settings/{key}/` | Admin | key path; writable key,value,description,is_public (PATCH partial; key required for full PUT) | 200 Setting; 400/401/403/404 |
| DELETE | `settings/{key}/` | Admin | Path key | 204; 401/403/404 |

**AssistantResult:** actions[], sources[], nullable answer, nullable draft; optional mode, notice and status. Sources have IDs, titles and excerpts; the exact citation payload is defined by [assistant source](../backend/apps/assistant/views.py) and [tools](../backend/apps/assistant/tools.py). The status operation returns reference_code and status from an authenticated local lookup. Draft flow currently supports the reviewed dorm AC repair topic. Unsupported queries can return related local sources without invented answers. If inference is unavailable, use local guidance and normal manual submission. See [MCP](mcp.md) and [embeddings](embeddings.md).

**Notification:** id, title, message, notification_type, link_url, is_read, read_at, created_at. **Setting:** id, key, value, description, is_public, updated_at. Statistics contains counts and distributions rather than personal records.

## 6. Implemented extension endpoints

The tables above already exceed the required 12 documented operations. The following additional routes cover the implemented student dashboard, profile, support and WebRTC signalling modules. The linked serializers remain the detailed field reference for nested profile sections.

| Method | Path | Who | Request / parameters | Response / errors |
|---|---|---|---|---|
| GET | `student-profile/dashboard/` | Signed in, own | None | 200 DashboardSummary; 401 |
| GET | `student-profile/search/` | Signed in, own requests | Query q (trimmed; fewer than 2 characters gives empty results) | 200 SearchResult (up to 5 matches per group); 401 |
| GET | `student-profile/me/` | Signed in, own | Query reveal=true optional; defaults masked | 200 Profile payload (user, personal, passport, visa, addresses, emergency_contacts, academic, accommodation, insurance, documents, completion, change_logs, can_view_sensitive); 401 |
| PATCH | `student-profile/me/{section}/` | Signed in, own | Section: personal, passport, visa, present-address, permanent-address, academic, accommodation or insurance; permitted section fields (see serializers) | 200 updated section; 400/401/404 unknown section |
| POST | `student-profile/me/photo/` | Signed in, own | Multipart photo or file; JPG/JPEG/PNG/WebP ≤5 MiB; content signature validation | 200 {has_profile_photo,photo_endpoint,content_type}; 400 missing/invalid file, 401 |
| DELETE | `student-profile/me/photo/` | Signed in, own | None | 204 (also clears avatar); 401 |
| GET | `student-profile/photo/{user_id}/` | Owner / Admin | Path user_id; optional cache-buster v is ignored by the view | 200 private image stream (no-store); 401/403 other user, 404 absent photo/user |
| GET | `student-profile/me/emergency-contacts/` | Signed in, own | None | 200 EmergencyContact[] (unpaginated); 401 |
| POST | `student-profile/me/emergency-contacts/` | Signed in, own | full_name,relationship,primary_phone; optional country,phone_country_code,alternative_phone,email,full_address,is_primary | 201 EmergencyContact; 400 validation, 401 |
| PATCH | `student-profile/me/emergency-contacts/{id}/` | Owner | Path id; writable EmergencyContact fields (partial) | 200 EmergencyContact; 400/401/404 |
| DELETE | `student-profile/me/emergency-contacts/{id}/` | Owner | Path id | 204; 401/404 |
| GET / POST | `student-profile/me/documents/` | Signed in, own | GET none; POST multipart file,category,(title,expiration_date) | 200 array or 201 Document; 400 validation, 401 |
| GET | `student-profile/documents/{id}/download/` | Owner / permitted admin | Path id, query download=1 for attachment (otherwise inline) | 200 private file response; 401, 403 admin lacks sensitive-document privilege, 404 hidden/missing |
| DELETE | `student-profile/me/documents/{id}/` | Owner | Path id | 204; 403 verified document cannot be deleted, 401/404 |
| GET | `admin/student-profiles/` | Admin | Query: search,nationality,department,academic_status | 200 profile summary array; 401/403 |
| GET | `admin/student-profiles/{user_id}/` | Admin | Path user_id; reveal=true requires sensitive access for unmasking | 200 Profile payload (masked without privilege); 401/403/404 |
| PATCH | `admin/student-profiles/{user_id}/` | Admin | Path user_id; AcademicInformation writable fields; optional boolean is_verified sets institution verification lock | 200 AcademicInformation; 400/401/403/404 |
| POST | `admin/student-documents/{id}/verify/` | Admin (sensitive documents require extra privilege) | Path id; status VERIFIED or REJECTED; reason mandatory for rejection | 200 Document; creates verification record and notifies student; 400/401/403/404 |
| POST | `admin/student-profiles/run-reminders/` | Admin | None | 200 {reminders_sent}; 401/403 |
| GET | `support-chat/messages/` | Signed in, own thread | Query mark_read=1 | 200 `{messages,unread_count,retention_days:7}`; 401 |
| POST | `support-chat/messages/` | Signed in, own thread | body or content; optional message_type,attachment/file,voice_duration,sticker_id according to type | 201 SupportMessage; 400 invalid/oversized file or content, 401 |
| GET | `support-chat/unread-count/` | Signed in, own | None | 200 {unread_count}; 401 |
| GET | `admin/support-chat/threads/` | Admin | None | 200 SupportThread[] ordered by latest message (unpaginated); 401/403 |
| GET | `admin/support-chat/threads/{student_id}/` | Admin | Path student_id | 200 {student,messages:SupportMessage[]}; marks incoming unread messages read; 401/403/404 |
| POST | `admin/support-chat/threads/{student_id}/` | Admin | Path student_id; same SupportMessage inputs as student chat (JSON or multipart) | 201 SupportMessage; notifies recipient; 400/401/403/404 |
| GET | `calls/active/` | Signed in | None | 200 {incoming_call:Call or null}; expires ringing calls older than 60 seconds; 401 |
| POST | `calls/start/` | Signed in, authorised caller | sdp_offer; staff specifies target_student_id | 201 Call; 400 missing SDP offer or invalid target, 401 |
| GET | `calls/{id}/` | Authorised participants | Path id | 200 Call; 401/404 hidden/missing |
| POST | `calls/{id}/answer/` | Authorised participant | Path id; sdp_answer | 200 Call; 400 invalid input/state, 401/404 |
| POST | `calls/{id}/ice/` | Authorised participants | Path id; candidate | 201 `{ok:true}`; 400/401/404 |
| POST | `calls/{id}/end/` | Authorised participants | Path id; optional status,duration_seconds | 200 Call; 401/404 |

**DashboardSummary:** identity, request_stats, document_stats, notification_stats, completion, international_summary, immigration_items, accommodation, deadlines[], recent_requests[], recent_notifications[], recent_announcements[], featured_services[]. Ticket and document statistics are scoped to the authenticated user; deadline dates are derived from stored records rather than invented. **SearchResult:** services[], faqs[], articles[], announcements[], requests[]; each match has id, title, subtitle, url. Requests are strictly scoped to the user.

**EmergencyContact:** id, full_name, relationship, country, phone_country_code, primary_phone, alternative_phone, email, full_address, is_primary, updated_at. Setting is_primary=true clears the user's other primary contacts. **AcademicInformation:** university_name, university_student_id, college_or_school, department, major, degree_level, program_name, study_language, enrollment_year, expected_graduation_year, current_academic_year, current_semester, academic_status, supervisor_name, supervisor_email, is_verified, updated_at. Verified institution fields cannot be changed by an ordinary student. Administrative verification and sensitive access are logged. 

**SupportThread:** student_id, student__username, student__full_name, student__email, student__student_id, student__avatar_url, last_message_at, unread_count, last_message_body, last_message_type, last_message_from_staff. Support messages expire after seven days; JSON text messages require body/content (≤2,000 characters); image, file and voice messages require an attachment (helper limit 15 MiB, subject to server request limits and extension allowlists); sticker messages require sticker_id. A staff reply creates a student notification.

**SupportMessage:** id, student, sender, sender_name, is_from_staff, message_type, body, attachment_url, attachment_name, attachment_size, mime_type, voice_duration, sticker_id, is_read, created_at, expires_at. **Call:** id, student_id, caller_id, caller_name, caller_avatar, caller_is_staff, callee_id, peer_name, peer_avatar, status, sdp_offer, sdp_answer, duration_seconds, started_at, answered_at, ended_at, remote_candidates. Profile field reference: [student-profile serializers](../backend/apps/student_profiles/serializers.py); support and notification field reference: [notification serializers](../backend/apps/notifications/serializers.py). Refer to the actual [call views](../backend/apps/notifications/call_views.py) for state-specific conflicts. Real audio quality and cross-network connection remain separate from backend signalling verification.

## 7. Representative request and response examples (fictional)

**Create and confirm a student ticket**: signed in as a fictional student, submit `POST /api/v1/requests/`:

```json
{"category":1,"subject":"Dorm AC repair","description":"Demo residence; AC not cooling.","idempotency_key":"demo-ac-001"}
```

Expected new response HTTP 201 returns TicketDetail (abbreviated):

```json
{"id":7,"reference_code":"ISSP-DEMO0001","student":2,"category":1,"subject":"Dorm AC repair","status":"PENDING","description":"Demo residence; AC not cooling.","attachments":[],"comments":[]}
```

Symbols and IDs illustrate the response shape, not a captured live record. Repeating the same authorised request with the same key returns HTTP 200 and the existing ticket ID (FT09). A different student's ticket returns 404 (FT10).

**Check ticket status with the AI endpoint**: `POST /api/v1/assistant/ask/`

```json
{"question":"Check status","request_id":7}
```

Expected result shape:

```json
{"answer":null,"sources":[],"actions":["get_request_status"],"status":{"reference_code":"ISSP-DEMO0001","status":"PENDING"},"draft":null}
```

**Forbidden example:** student opens `GET /api/v1/admin/statistics/` → 403, e.g. `{"error":{"detail":"Permission denied.","status":403}}`. Some direct validation responses use `{"error":{"field":["message"]}}`; use HTTP status as the authoritative result.

## 8. Design and verification references

- API routes are defined in [config/urls.py](../backend/config/urls.py). The domain views and serializers are the source for path, permission, parameters and response fields. [Pagination](../backend/config/pagination.py) and [error handler](../backend/config/exceptions.py) define common response conventions.
- See [D-1 SRS and traceability](SRS.md), [complete data dictionary](data-dictionary.md), [D-2 system design](system-design.md) and [D-3 test report](test-report.md).
- All **95 distinct business method/path combinations**, represented in **86 table rows**, under `/api/v1/` are covered, including custom router actions; implicit HTTP HEAD/OPTIONS, format-suffix aliases, Django admin UI and schema pages are not counted as separate business operations. Route registration and method implementations were checked against the source revision `cbd44c9980b4d801d2b7d390bd8c63a36488ecb3`. Core API documentation and code inspection do not prove live cloud operation. The latest recorded suite ran locally on SQLite; external database and deployment verification remain separately pending.

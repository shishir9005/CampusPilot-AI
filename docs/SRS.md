# T-01 · CampusPilot AI | Software requirements specification (D-1 Final)

**Revision:** 2026-12-23. This document retains the original course acceptance requirements (F01–F09 and N01–N09) and records implemented extensions separately. Implementation and verification status are distinct; see [D-3 verification report](test-report.md).

## Project overview and scope

CampusPilot AI is a web portal where international students can find campus announcements and guidance, submit private service requests and track their progress. Administrators maintain campus information and respond to requests.

The AI assistant answers questions using published guidance, cites its sources, prepares editable request drafts and looks up request statuses within the signed-in user's permissions. Students can also fill in the request form manually. **Every submission requires the student's explicit confirmation.** Asking a question, preparing a draft or cancelling creates no ticket.

The core project includes authentication, role-based access, service directory, announcements, knowledge centre and service-request management. The AI work covers retrieval-augmented generation (RAG), bounded tool selection by a single agent, Model Context Protocol (MCP) integration, orchestration and evaluation. The final implementation also includes student profiles and private documents, event-driven notifications, administrator analytics and audit logs, and student-to-staff support messaging and WebRTC audio call signalling. These extensions supplement the original course scope.

CampusPilot targets a public HTTPS deployment with a responsive interface for desktop and mobile devices. Local verification is recorded in D-3; the live production deployment and server-restart persistence remain unverified. The classroom and hosted demos use fictional records. Payments, social networking, automatic web scraping, model training or fine-tuning, multiple autonomous agents, paid inference and unrelated campus modules are outside the scope.

## Roles and permissions

Visitors can view the public landing page and published service information, register as students or sign in. Only a trusted administrator can provision staff access. Django enforces the following permissions on every protected request, including assistant tools.

|Action|Student|Administrator|
|---|---|---|
|Read announcements and articles|Published only|All, including drafts|
|Create, edit, publish, withdraw or delete content|Denied|Allowed|
|Ask for guidance|Published sources only|Published sources only|
|Prepare and confirm a new ticket|Own request only|Denied|
|Read status, view replies or comment|Own tickets only|Any ticket|
|Edit or delete a ticket|Own pending tickets only|Any ticket, including resolved tickets|
|Assign a handler or change status|Denied|Allowed|
|Browse active services and notifications|Published directory; own notifications|Manage directory; own notifications|
|Read or edit student profile and documents|Own records only; sensitive numbers masked by default|Authorised profile access; additional permission required for sensitive document access or unmasked identity fields|
|Send support messages and participate in calls|Own student thread and authorised call participants|Student support threads and authorised call participants|
|View administrative audit logs and export ticket records|Denied|Allowed|

An unauthenticated protected call returns 401. A student attempting a staff action or editing their own resolved ticket receives 403. Another student's ticket and a nonexistent ticket both return 404, including through the assistant.

## Actors and use cases
![Student and administrator goals](use-cases.svg)

|ID|Actor and starting point|Successful path|Exception|
|---|---|---|---|
|UC1|Visitor without account|Register as student, sign in, reach dashboard|Duplicate username or invalid credentials show an error|
|UC2|Signed-in student|Filter guidance by topic, read a matching published article|Show an empty result for no matches|
|UC3|Student with broken AC|Check the cited guidance, complete the draft, review it and confirm submission to create one pending ticket|Cancelling creates no ticket. If AI is unavailable, complete the form manually and confirm submission.|
|UC4|Student with a ticket|Edit or delete while pending, otherwise read status and replies|Another student's ID reveals nothing|
|UC5|Administrator signed in|Create a notice or article, preview, edit, publish, withdraw or delete|Reject empty text|
|UC6|Administrator with a queue|Open a ticket, reply, assign and change status|Reject assignment to a student|
|UC7 (extension)|Visitor or signed-in student|Browse active services, categories and details|Inactive services are excluded from public results|
|UC8 (extension)|Signed-in student|Maintain own profile, upload or download own documents and receive expiry reminders|Invalid file rejected; another student's private document is inaccessible|
|UC9 (extension)|Signed-in authorised administrator|Review a student profile and verify or reject documents|Sensitive records require additional permission; access and changes are audited|
|UC10 (extension)|Student or administrator in a support thread|Send and read messages, initiate or answer an audio call, end call|Cross-student access rejected; expired messages excluded according to retention policy|
|UC11 (extension)|Student or administrator|Read notifications, mark read/all read|Only recipient's notification feed is accessible|

## Functional acceptance criteria
1. F01 Register a student with a unique username and a password of at least eight characters. Reject supplied roles. Authenticate either role, refresh a session and revoke its refresh token at logout.
2. F02 Show dashboard navigation after login. Hide management from students and deny direct privileged writes.
3. F03 Allow administrators to create, list, read, edit, publish and delete announcements. Students see only published entries.
4. F04 Apply F03 to knowledge articles with a required category. Filter by category and search title or body. Search announcements by text.
5. F05 Create one pending request under the signed-in student's identity only after the student explicitly confirms submission. Prevent duplicate tickets from repeated clicks on the same submission. Students can list and view only their own requests and can edit or delete them only while pending.
6. F06 Let administrators read, edit, assign, resolve and delete any request. Restrict comments to the owner and administrators.
7. F07 Return up to three published excerpts with article IDs for supported questions. Decline unsupported guidance. Invalidate withdrawn content.
8. F08 Allow the assistant to search published guidance, check authorised status and prepare an editable, validated draft. Show tool outcomes. The assistant cannot create a ticket. Present the draft for student review and use the ordinary request form for confirmation under F05.
9. F09 With the portal server reachable, keep browsing and confirmed manual submission usable when inference is unavailable. Label keyword fallback when embeddings are unavailable. On a local installation, demonstrate these actions with internet disconnected. If the browser loses contact with the portal server, show a connection error and preserve form input without claiming success.

## Implemented extension requirements

These IDs supplement, rather than replace, the original nine functional requirements.

- **E01 Service directory and notifications:** Provide searchable active service categories and details. Allow authorised staff to manage directory content. Generate user-specific notifications for request changes, replies and eligible announcements; support unread count and mark read/all read.
- **E02 Student profiles and private document management:** Let students maintain permitted profile sections, manage their own uploads and view document status. Validate file type and content, mask sensitive identifiers by default, enforce owner and administrator privileges at download, and record document decisions and audit events. Locked academic fields cannot be altered by students when restricted by the server. Avoid real identity documents in classroom demonstrations.
- **E03 Support and calling:** Provide student-to-staff messaging with text, image, file, voice and sticker message types, unread counts and a seven-day expiry policy. Enforce thread isolation. Enable authorised WebRTC audio call signalling and call logs; verify real audio and cross-device connectivity separately from API signalling.
- **E04 Administration and audit:** Provide staff-only dashboard statistics, user management, service/content CRUD, ticket assignments, status history, CSV export, and audit records; sanitise formula-like exported values.

## Non-functional acceptance criteria
1. N01 Require a valid JWT on protected API calls, hash passwords with bcrypt and keep tokens only in memory. Never transmit private records to inference.
2. N02 Enforce foreign keys and unique usernames and category names. Persist edits across reload and reauthentication.
3. N03 At 1280 and 390 px, keep navigation and forms reachable without page overflow. Indicate loading, errors, success and empty lists.
4. N04 Limit each assistant turn to two tool calls and three model requests. Reject unknown or repeated calls and bound external waits.
5. N05 Verify at least 15 functional scenarios and five separate unit tests. Keep the English client separate from the JSON server.
6. N06 Provide at least five working screens connected to real REST endpoints. Cover sign-in, registration, dashboard, announcements, knowledge centre, requests, assistant and administration in the wireframes. Verify role-specific navigation and form validation.
7. N07 Use at least five related tables in third normal form with enforced foreign keys. Document at least 12 substantive REST operations with methods, inputs, outputs, permissions and error codes. Demonstrate the three complete CRUD modules through the UI and API.

## Deployment and mobile acceptance criteria

- N08 · Cloud deployment. From a second device outside the development network, open a public HTTPS URL, sign in as a demo student, search guidance and confirm a ticket. Have staff reply and verify the reply after a fresh login and a service restart. Keep protected data behind authentication. Record the URL, date, deployed revision and observed results.
- N09 · Mobile responsiveness. At 390 px and 1280 px, complete student sign-in, search, draft review, confirmation and staff response. Navigation, fields, validation messages and action buttons must remain visible and usable without horizontal page scrolling. Capture matching screenshots and record any failures.

## Requirements-to-verification traceability

The [D-3 report](test-report.md) records **18/18 local functional test cases passed**, with two TLS configuration cases also passed; the complete local suite recorded **101 passed, eight skipped and zero failed**. These are historical aggregate results on SQLite, not a new run for this documentation revision. The references below identify the cases that exercise each requirement. Where full behaviour was not explicitly observed, the remaining manual or external check is stated.

| Requirement | Test or implementation evidence | Verification boundary |
|---|---|---|
| F01 | FT01–FT03; `test_api.py::test_register_login_refresh_logout_blacklist` | Local authentication cases passed |
| F02 | FT04–FT05; `test_api.py::test_unauthenticated_and_rbac_enforcement` | Local API access control passed; rehearse role navigation |
| F03 | `test_api.py::test_announcement_visibility_and_urgent_broadcast` | Test coverage for published visibility and notification; verify full admin CRUD demo |
| F04 | FT15–FT16; `test_api.py::test_faq_and_article_view_counters_and_admin_stats` | Local publish/withdraw search cases passed; rehearse full CRUD |
| F05 | FT08–FT12; `test_assistant_api.py::test_private_draft_and_retry` | Local creation, duplicate prevention and isolation cases passed |
| F06 | FT13–FT14; `test_api.py::test_request_lifecycle_isolation_and_notifications` | Local assignment, status and reply cases passed |
| F07 | `test_agent.py::test_no_evidence`, `test_withdrawn_during_answer`; `test_guidance.py::test_refuse_missing_facts_before_inference`; `test_llm.py::test_invalid` | Source, refusal and withdrawn-evidence coverage; verify live provider separately |
| F08 | `test_assistant.py::test_status_scope`, `test_draft_only`, `test_real_stdio`; `test_agent.py::test_budget_and_confirmation`; FT09 | Local draft and status test coverage; no automatic submission; rehearse integrated draft/cancel/confirm |
| F09 | FT17; `test_agent.py::test_provider_offline`; `test_assistant_api.py::test_late_model_failure_preserves_outage_notice` | Manual path passed locally; complete disconnected-internet/browser error rehearsal pending |
| N01 | FT02–FT05, FT10; `test_guidance.py::test_personal_details_stay_local`; `frontend/src/services/apiClient.js` | API access control and privacy coverage; inspect hosted access and storage before release |
| N02 | FT09, FT11, FT14, FT18; SQL schema and Django models | Local re-login persistence passed; actual restart and live database remain pending |
| N03 | D-3 responsive check of seven routes (1280×800, 390×844) | No reported page overflow or console errors; full mobile journey pending |
| N04 | `test_planner.py::test_rejected_calls`, `test_selection_and_stop`; `test_agent.py::test_budget_and_confirmation`, `test_no_draft_without_intent`, `test_status_id_stays_local` | Unit-level control-flow coverage; verify actual provider under live limits |
| N05 | FT01–FT18; five separate unit-level examples below; D-3 suite summary | 18 reported functional cases exceed the minimum 15; test identifiers recorded, individual unit outcomes not itemised in D-3 |
| N06 | [API reference](api-documentation.md), [system design](system-design.md), [wireframes](wireframes.svg); seven-route responsive check | Implemented screens and API documentation; complete integrated UI demo pending |
| N07 | [MySQL schema](../database/schema.sql), Django models/migrations; [API reference](api-documentation.md); FT08–FT16 | Schema and endpoint inventory documented; live MySQL verification and complete three-module CRUD demonstration pending |
| N08 | D-3 B03 and external checks, [deployment guide](deployment-guide.md) | **Pending** public production verification and actual restart |
| N09 | D-3 seven-route responsive check | Layout checks reported passed; end-to-end two-width workflow **pending** |
| E01 | FT06–FT07; `test_api.py::test_notifications_mark_read_and_all_read` | Directory cases passed; notification test coverage recorded |
| E02 | `test_student_profiles.py::test_profile_photo_upload_serve_and_magic_bytes_validation`, `test_sections_masking_locked_academic_and_completion`, `test_sensitive_document_rbac_verification_and_audit`, `test_expiration_reminders_deduplicated` | Profile, privacy, upload, verification and reminders coverage; production private storage verification pending |
| E03 | `test_api.py::test_support_chat_isolation_reply_and_7_day_retention`, `test_support_chat_rich_media_all_5_types`, `test_webrtc_call_signaling_and_chat_log` | Messaging and signalling API coverage; real two-device media connectivity not established by these tests |
| E04 | FT05, FT13–FT16; `test_api.py::test_audit_log_recorded_on_admin_service_create`, `test_csv_export_formula_injection_sanitized`, `test_admin_cannot_deactivate_self` | Administrative API coverage; final UI rehearsal pending |

Five separate unit-level examples for N05 (paths relative to `backend/tests/`): `test_planner.py::test_rejected_calls`, `test_planner.py::test_selection_and_stop`, `test_llm.py::test_invalid`, `test_llm.py::test_no_implicit_switch`, and `test_guidance_boundaries.py::test_instructions_and_false_quotes`. The full suite's aggregate count is recorded in D-3; rerun these named tests if individual results are required for submission.

All test identifiers refer to the actual files in [backend/tests](../backend/tests/). D-3 distinguishes local re-login persistence (FT18) from a real hosted service restart (N08).

## Glossary and implementation data dictionary

JWT means signed session credential. CRUD means create, read, update and delete. RAG retrieves evidence before generation. MCP is the local tool communication protocol. A draft is temporary form data, and a confirmed request is a saved ticket. PK identifies a record and FK references another record.

The following is a summary of the **implemented** Django model tables. The [complete field-by-field data dictionary](data-dictionary.md) documents 301 reference SQL fields across 26 business tables, their types, lengths, defaults, nullability and exact table constraints, plus both migration-only call-signalling tables. Where a length is listed, it is the model's maximum character limit. Review [MySQL schema](../database/schema.sql) and Django model definitions/migrations for exact types, nullability, constraints and indexes. Framework-managed migration, authentication and token tables are omitted. The local SQLite run and live MySQL/production deployment are separate verification targets.

| Implemented table | Key fields, meaning and constraints |
|---|---|
| `accounts_user` | PK id; username (150, unique), password hash, full_name (150), student_id (64, unique if set), role (16: STUDENT or ADMIN), is_staff, is_active |
| `services_category` | PK id; name (120, unique), description, icon (64), active status |
| `services_service` | PK id; category_id FK, title (180), summary (320), description, eligibility, required_documents, office_location, contact_phone, created_by_id |
| `announcements_announcement` | PK id; title (200), summary (320), body, priority (NORMAL/IMPORTANT/URGENT), status (DRAFT/PUBLISHED), is_pinned, author_id FK |
| `kb_article` | PK id; category_id FK, title (200), summary (320), body, tags (255), DRAFT/PUBLISHED status and author_id FK |
| `kb_faq` | PK id; category_id FK, question (300), answer, is_published, created_by_id FK |
| `requests_service_request` | PK id; reference_code (32, unique), student_id and category_id FKs, optional service_id and assigned_to_id FKs, subject (180), description, priority (16), status (20), idempotency_key (100, unique jointly with student if set), timestamps |
| `requests_comment` | PK id; request_id FK, optional author_id FK, body, created_at |
| `requests_status_log` | PK id; request_id FK, optional changed_by_id FK, from_status/to_status (20), remark, created_at |
| `requests_attachment` | PK id; request_id FK, optional uploaded_by_id FK, file reference (500), original_name (255), size and content type |
| `notifications_notification` | PK id; recipient_id FK, title (200), message, notification_type (32), is_read, read_at and created_at |
| `sp_student_profile` | PK id; unique user_id FK, name fields, demographic/contact details and profile photo reference |
| `sp_passport_info`, `sp_visa_info`, `sp_academic_info`, `sp_accommodation_info`, `sp_insurance_info` | Separate one-to-one user-owned sections with user_id FK; sensitive fields restricted at the API boundary |
| `sp_student_address`, `sp_emergency_contact` | PK id; user_id FK, address/contact information |
| `sp_student_document` | PK id; user_id FK, category, status, private file reference, original_name, size, content type, checksum, expiry/current status |
| `sp_document_verification` | PK id; document_id FK, optional reviewer_id FK, status, reason, created_at |
| `sp_profile_change_log`, `sp_expiration_reminder_log` | User-linked history and expiry reminder records |
| `notifications_support_message` | PK id; student_id FK, optional sender_id FK, is_from_staff, message_type (text/image/file/voice/sticker/call), body, attachment, is_read, expiry (seven days) |
| `notifications_call_session`, `notifications_call_ice` | Django call signalling models; call participants, state, SDP offer/answer, ICE candidate and timing records. Check corresponding migrations when preparing the database; do not assume every migration is represented in the standalone SQL DDL. |
| `accounts_admin_audit_log` | PK id; actor_id FK, action, entity_type/id, description and timestamp |
| `kb_platform_setting` | PK id; key (100, unique), value, description, is_public and updated_by_id FK |

Ticket statuses implemented in `requests_service_request.status`: `PENDING`, `UNDER_REVIEW`, `APPROVED`, `REJECTED`, `COMPLETED`. The owner may edit/delete a pending ticket only; authorised staff manage workflow changes. Explicit confirmation submits the reviewed draft to `POST /api/v1/requests/` with a stable idempotency key.

The authenticated assistant uses `POST /api/v1/assistant/ask/`; input includes question (1–500 characters), optional positive request ID or draft request. Drafts currently support the reviewed AC repair flow. Local retrieval and verified citations establish source provenance, not perfect answer relevance. Private records are not included in model requests. Use [current API documentation](api-documentation.md) for the implemented contract; [api.md](api.md) is the original proposed contract.

## Submission and verification status

- D-1: This final SRS, original requirement IDs, extension requirements, traceability and the [complete data dictionary](data-dictionary.md).
- D-2: [System design](system-design.md), [architecture](architecture.svg), [ER relationships](er.svg), [wireframes](wireframes.svg) and [MySQL schema](../database/schema.sql).
- D-3: [Test and security verification report](test-report.md), including recorded test totals and the remaining rehearsal/external checks.
- D-4: Final presentation and demonstration. Use fictional demo records, show explicit confirmation and manual fallback, and do not claim production deployment or real call-media verification without evidence.


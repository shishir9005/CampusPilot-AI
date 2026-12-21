# T-01 · International Student Service Portal | Software requirements specification

International students need a single place to check campus instructions and follow up on a problem. CampusPilot connects published guidance to a private request and an administrator's reply. All example policies are fictional. Exclude payments, scraping, social features, deployment and training.

## Actors and use cases
![Student and administrator goals](use-cases.svg)

|ID|Actor and starting point|Successful path|Exception|
|---|---|---|---|
|UC1|Visitor without account|Register as student, sign in, reach dashboard|Duplicate username or invalid credentials show an error|
|UC2|Signed-in student|Filter guidance by topic, read a matching published article|Show an empty result for no matches|
|UC3|Student with broken AC|Ask for help, check quote, complete a draft, confirm once and see a pending ticket|Without inference, consult local sources and submit manually|
|UC4|Student with a ticket|Edit or delete while pending, otherwise read status and replies|Another student's ID reveals nothing|
|UC5|Administrator signed in|Create a notice or article, preview, edit, publish, withdraw or delete|Reject empty text|
|UC6|Administrator with a queue|Open a ticket, reply, assign and change status|Reject assignment to a student|

## Functional acceptance criteria
1. F01 Register a unique username and password. Reject supplied roles. Authenticate either role, refresh a session and revoke its refresh token at logout.
2. F02 Show dashboard navigation after login. Hide management from students and deny direct privileged writes.
3. F03 Allow administrators to create, list, read, edit, publish and delete announcements. Students see only published entries.
4. F04 Apply F03 to knowledge articles with a required category. Filter by category and search title or body. Search announcements by text.
5. F05 Create requests under the signed-in student only. List and show only owned records to students. Permit owner edits and deletion only while pending.
6. F06 Let administrators read, edit, assign, resolve and delete any request. Restrict comments to the owner and administrators.
7. F07 Return up to three published excerpts with article IDs for supported questions. Decline unsupported guidance. Invalidate withdrawn content.
8. F08 Permit a bounded assistant to search, check authorised status and prepare a validated draft. Show tool outcomes. Save only on separate explicit confirmation.
9. F09 Keep browsing and ordinary submission usable without a model, key or network. Identify fallback mode and failures.

## Non-functional acceptance criteria
1. N01 Require a valid JWT on protected API calls, hash passwords with bcrypt and keep tokens only in memory. Never transmit private records to inference.
2. N02 Enforce foreign keys and unique usernames and category names. Persist edits across reload and reauthentication.
3. N03 At 1280 and 390 px, keep navigation and forms reachable without page overflow. Indicate loading, errors, success and empty lists.
4. N04 Limit each assistant turn to two tool calls and three model requests. Reject unknown or repeated calls and bound external waits.
5. N05 Verify at least 15 functional scenarios and five separate unit tests. Keep the English client separate from the JSON server.

## Glossary and data dictionary
JWT means signed session credential. CRUD means create, read, update and delete. RAG retrieves evidence before generation. MCP is the local tool communication protocol. A draft is temporary form data. A request is a saved ticket. PK identifies a record and FK references another record.

All stores use auto integer id PK. Fields required unless marked optional. Text has no fixed length unless given. All business records except categories have created_at datetime default now. Editable content and requests also have updated_at datetime on save.

|Store|Fields, meaning and constraints|
|---|---|
|auth_user|username login string 150 unique, password digest string 128, is_staff administrator boolean default false, is_active enabled boolean default true, date_joined datetime now, last_login optional datetime, first_name and last_name optional strings 150, email optional string 254, is_superuser framework permission boolean false|
|categories|name topic string 60 unique|
|announcements|title heading string 150, body notice text, published visibility boolean false, author_id creator FK user|
|articles|Same editorial fields as announcements plus category_id topic FK category|
|service_requests|student_id owner FK user, category_id topic FK category, assigned_to_id optional handler FK staff user, subject summary string 150, description issue text, status string 16 pending by default, in_progress or resolved|
|request_comments|request_id parent FK request, author_id writer FK user, body reply text|

Registration sends credentials to authentication. Login returns a token pair to browser memory. Editorial forms write public content or drafts. Search reads published articles into temporary excerpts. A question (1–500 characters) and optional positive ticket ID go to the controller. A confirmed draft sends category, subject and description to the request store. Replies flow from the comment store to ticket detail. Framework token tables track issued and revoked refresh tokens. See [contract](api.md) for transient structures.

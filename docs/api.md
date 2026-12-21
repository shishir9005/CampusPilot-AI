# REST contract v1 · proposed for team review
Examples describe planned behaviour. Agree on v1 before implementation.

Use JSON under /api/ including trailing slash. Send Authorization bearer access JWT except for register, login and refresh. Access expires after 10 minutes, refresh after 8 hours. Logout revokes the submitted refresh and clears memory. An issued access token remains valid until expiry. Reload requires sign-in.

|Method and relative path|Inputs|Who|Success|
|---|---|---|---|
|POST auth/register/|username,password (8+)|public|201 user|
|POST auth/login/|username,password|public|200 access,refresh|
|POST auth/refresh/|refresh|public|200 access|
|POST auth/logout/|refresh|signed in|204|
|GET auth/me/|none|signed in|200 id,username,is_staff|
|GET categories/|none|signed in|200 array of id,name|
|GET announcements/|?search=|both|200 notice array|
|POST announcements/|notice|admin|201 notice|
|GET announcements/{id}/|id|both|200 notice|
|PATCH announcements/{id}/|partial notice|admin|200 notice|
|DELETE announcements/{id}/|id|admin|204|
|GET articles/|?search=&category=|both|200 article array|
|POST articles/|article|admin|201 article|
|GET articles/{id}/|id|both|200 article|
|PATCH articles/{id}/|partial article|admin|200 article|
|DELETE articles/{id}/|id|admin|204|
|GET requests/|?search=&category=|owner or admin|200 ticket array|
|POST requests/|draft|student|201 ticket|
|GET requests/{id}/|id|owner or admin|200 ticket with comments|
|PATCH requests/{id}/|partial draft, status and assigned_to admin only|pending owner or admin|200 ticket|
|DELETE requests/{id}/|id|pending owner or admin|204|
|POST requests/{id}/comments/|body|owner or admin|201 comment|
|POST assistant/ask/|question, optional request_id or prepare_draft|both|200 result|

IDs are integers. Notice input has title, body and optional published boolean. Article adds category ID. Editorial output adds id, author and timestamps. Students see published only. Draft fields below. Comments contain id, body, author and created_at. Lists are plain arrays. 204 has no body.

    POST requests/
    {"category":1,"subject":"AC failure","description":"Demo Residence A, room 12"}
    201
    {"id":7,"student":2,"category":1,"subject":"AC failure","description":"Demo Residence A, room 12","assigned_to":null,"status":"pending","comments":[],"created_at":"2026-12-21T08:00:00Z","updated_at":"2026-12-21T08:00:00Z"}
    POST /api/v1/assistant/ask/
    {"question":"What is the status?","request_id":7}
    {"answer":null,"sources":[],"actions":["get_request_status"],"status":{"reference_code":"ISSP-DEMO0001","status":"PENDING"},"draft":null}
    400
    {"error":{"subject":["This field is required."]}}

Sources contain id,title,excerpt. The optional mode describes semantic search or keyword fallback. Draft is nullable. Confirm via ordinary POST only. Errors wrap field errors or detail in error. 400 invalid, 401 missing/expired credentials, 403 forbidden, 404 hidden/missing, 405 unsupported method, 500 unexpected failure. Example calls

    curl -H "Authorization: Bearer $ACCESS" 'http://127.0.0.1:8001/api/articles/?search=dorm'
    curl -H "Authorization: Bearer $ACCESS" -H 'Content-Type: application/json' -d '{"question":"Broken dorm AC"}' http://127.0.0.1:8001/api/v1/assistant/ask/

# Phase 1 leader review

Working draft for [Issue #3](https://github.com/shishir9005/CampusPilot-AI/issues/3). SHISHIR's review is in progress.

## Step 1 · Project overview and scope

**Approved by SHISHIR.** The [SRS](SRS.md) now requires explicit student confirmation for manual and AI-assisted requests. The assistant can prepare a draft. Only the ordinary request form can submit it after the student reviews the details. This prevents an incorrect suggestion from creating a ticket.

### Check against UC3, F05 and F07–F09

Walk through a broken dorm air conditioner report. If the student reads the article, opens a draft and cancels, the request list should stay unchanged. If the student completes the form and confirms once, exactly one pending request should appear. The same submission path should work when remote AI is unavailable.

## Step 2 · Roles and permissions under review

The [API proposal](api.md) and F01–F08 define two authenticated roles. A visitor can register as a student or sign in. The assistant acts within the signed-in user's permissions.

|Action|Student|Administrator|
|---|---|---|
|Read announcements and articles|Published only|Published and draft|
|Create, edit, publish or delete campus content|Denied|Allowed|
|Submit a request|Self only, after confirmation|Denied|
|Read a request, check status or comment|Own requests only|Any request|
|Edit or delete a request|Own pending requests only|Any request|
|Assign staff or change status|Denied|Allowed|

**Review scenario.** Student A submits a housing request. Student B knows its ID. Both direct lookup and assistant status lookup should return 404 for B. When an administrator starts work, A can still read and reply, but edits and deletion should return 403.

**Decision for SHISHIR.** F06 and the proposed DELETE endpoint allow administrators to delete resolved tickets. Confirm whether to keep this permission or preserve resolved tickets as a history of staff responses.

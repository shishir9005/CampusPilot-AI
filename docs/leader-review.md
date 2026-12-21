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

**Working decision.** Retain the F06 rule allowing staff to delete any request, including a resolved ticket. The course requires complete CRUD. The exact deletion policy is a project decision. Check it with Shakib before freezing API v1.

## Step 3 · Functional review and evidence

|Requirements|Review check|Expected observation|
|---|---|---|
|F01–F02|Register with a staff flag, then register normally. Sign in and log out.|Reject the flag, create a student, hide privileged controls and reject refresh replay.|
|F03–F04|Create one draft per content module. Edit, publish, search, withdraw and delete each.|Students find only published matches. Withdrawal removes the article from assistant evidence.|
|F05–F06|Try cancellation, double confirmation, another student's ID, staff assignment, reply and resolution.|Zero tickets on cancellation, one on confirmation, 404 for the other student, visible reply for the owner and 403 on a subsequent owner edit.|
|F07–F09|Ask about a broken dorm AC, an unsupported policy and an owned ticket. Repeat without AI access.|Check exact excerpts, explicit uncertainty, authorised status, visible fallback and successful manual submission.|

Phase 1 records expected outcomes. Implementation results belong in the team's test report.

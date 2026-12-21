# Backend and database · @Mohammad-Shakib-2004 · Day 1 assignment

Track your checklist in [Issue #2](https://github.com/shishir9005/CampusPilot-AI/issues/2). Coordinate the login and announcement response fields with [the frontend reviewer](https://github.com/shishir9005/CampusPilot-AI/issues/1). Phase 1 covers documentation only.

**Due by the end of the first day.** Review [F01–F06 and N01–N02](../SRS.md), the [ER diagram](../er.svg) and [API proposal](../api.md). Your first deliverable is a Markdown review in docs/backend-review.md.

1. Draw a table with one row per business entity. Include the primary key, foreign keys, required fields and delete behaviour. Explain what happens to replies when a request is deleted.
2. Create a permission matrix for a student owner, another student and staff. Cover unpublished articles, pending and resolved requests, comments and status lookup.
3. Write a sample login and announcement read using the proposed paths and JSON. Use fictional values. Identify any field names, error codes or validation rules that need agreement.
4. Check that registration cannot set staff status, the server derives the owner and a different student's ticket returns 404. Explain how you will test each rule.

## First pull request

Include a short hosting review in your document. Explain how the team can verify database persistence across a service restart, protect credentials and test authenticated access through the public demo URL. Record open questions for SHISHIR.

After the [clone steps](../../README.md), run the first two commands. Write your review, then run the remaining commands.

    git fetch origin
    git switch docs/backend-review
    git add docs/backend-review.md
    git diff --cached
    git commit -m "Review data relationships and role permissions"
    git push -u origin docs/backend-review

Open a GitHub pull request into main. Include `Closes #2` in the description so GitHub closes the issue when the PR merges. Request SHISHIR's review and flag decisions needed by the frontend member. The review is complete when all six entities and all three actor cases have explicit outcomes.

## After team agreement

Start a fresh branch from updated main. Own backend/config, backend/portal, backend/manage.py, backend dependencies and database/schema.sql. Remove backend/.gitkeep when adding the first backend files.

- First milestone. Use Django, DRF, SQLite migrations, Simple JWT and BCryptSHA256PasswordHasher first. Seed one staff user and two students using private local credentials. Prove login, me and published announcement listing on port 8001. Share the exact run commands and response shape.
- Next. Add registration, refresh revocation, categories, CRUD for announcements, articles and requests, search, replies and Swagger. Enforce permissions on every write. Coordinate the assistant URL with SHISHIR.
- Acceptance. Run migrations on a clean database. Show a published edit surviving a new login, a rejected role change, denied cross-user access and a rejected edit to a resolved request. Record real test results in the PR.

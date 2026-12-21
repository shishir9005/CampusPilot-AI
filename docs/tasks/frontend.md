# 2. Mohammad Shakib — Frontend and UI

Track [Issue #1](https://github.com/shishir9005/CampusPilot-AI/issues/1). SHISHIR owns the assistant page and its integration. Coordinate shared changes to the request form and authentication with him.

## Remaining portal checks

- [ ] F05. Allow a student to edit the subject and description of an owned pending ticket. Verify the changes after refresh and hide editing after processing begins.
- [ ] F06. Add a handler selector to the admin request details. Send `assigned_to` through the existing update API. Verify the selected administrator persists and assigning a student is rejected.
- [ ] F04. Add a category selector alongside knowledge search. Check category and search together, clearing filters and empty results.
- [ ] N01. Align the Axios client and authentication context with the [SRS](../SRS.md) requirement for in-memory tokens. Verify sign-in, refresh, reload and logout together.
- [ ] N03. Distinguish failed network requests from empty lists in announcements and knowledge search. Offer retry.
- [ ] N09. At 390 and 1280 px, record student search, draft review, cancellation, confirmation, staff reply and the student's view of the reply. Check field errors and long titles.

## Handoff

Start a new branch from current main, for example `git switch -c frontend/portal-gaps origin/main` after fetching. Include the screen-to-route map, form states, build result and screenshots in the review. Request SHISHIR's review. Keep real uploads and credentials outside Git.

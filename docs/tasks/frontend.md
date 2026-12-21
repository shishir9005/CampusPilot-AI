# Frontend and UI · @mdmehedih148 · Day 1 assignment

**Due by the end of the first day.** Review [F01–F09 and N03](../SRS.md), the [wireframes](../wireframes.svg) and [API proposal](../api.md). Your first deliverable is a Markdown review in docs/frontend-review.md.

1. Map sign-in, registration, dashboard, announcements, knowledge centre, requests, assistant and management to a route, permitted roles and API operations.
2. Sketch the sign-in to announcements journey. Label each form field and show what the user sees during loading, after success, for an empty list and on a failed login.
3. Specify which actions appear for a student's pending ticket, a resolved ticket and an administrator. Explain where a student reviews and confirms a draft.
4. Check the layouts at planned widths of 1280 and 390 pixels. Describe how navigation, long titles and action buttons should wrap. List any missing response fields for the backend member.

## First pull request

Include a mobile test plan. Show how a student can review, cancel or explicitly confirm a draft and how staff can reply at 390 px. Plan matching 1280 px checks and screenshots with QA.

After the [clone steps](../../README.md), run the first two commands. Write your review, then run the remaining commands.

    git fetch origin
    git switch docs/frontend-review
    git add docs/frontend-review.md
    git diff --cached
    git commit -m "Map portal screens to roles and API actions"
    git push -u origin docs/frontend-review

Open a GitHub pull request into main. Request SHISHIR's review and flag API questions. The review is complete when each screen has a role and action, and the login journey covers failure and recovery.

## After team agreement

Start a fresh branch from updated main. Own frontend/ portal screens, navigation, styles, Vite config and dependencies. SHISHIR owns src/api.js and src/features/assistant/ within frontend. Coordinate the shared helper signature before coding.

- First milestone. Replace frontend/.gitkeep with React 18, Vite, Ant Design and React Router using JavaScript. Proxy /api to http://127.0.0.1:8001. Connect sign-in, dashboard and the published announcement list through the shared Fetch helper. Keep session tokens in memory.
- Next. Add registration, sign-out, content management, article search, category filters, requests and replies. Reuse forms. Hide staff actions from students. Mount the assistant component supplied by SHISHIR.
- Acceptance. Show a real announcement after reload and sign-in, demonstrate error recovery and verify student and staff navigation at both widths. Attach screenshots and build results to the PR.

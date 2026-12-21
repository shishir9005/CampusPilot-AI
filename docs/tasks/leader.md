# Project leader and AI engineer · @shishir9005 · Day 1

Track [Issue #3](https://github.com/shishir9005/CampusPilot-AI/issues/3). By the end of Day 1, open a documentation PR with your review in `docs/leader-review.md`. Keep development for the later sessions.

## Start while the team reviews the proposal

1. Record the status of T-01 registration, instructor approval for four members, ZIP naming and each member's GitHub access. Mark unresolved items pending and give each an owner.
2. Review the [SRS](../SRS.md) and [use case diagram](../use-cases.svg). Check the overview, two roles, numbered requirements, six use cases, glossary and data dictionary. For each gap, propose a correction and explain how a reviewer can verify it.
3. Write the broken dorm AC scenario in your own words. Follow the published quote, missing location details, editable draft, explicit confirmation, staff reply and status check. Mark the exact step that creates a database row.

## Define AI acceptance criteria

Use a table with columns for requirement ID, input, expected outcome and evidence to collect. Include these cases.

|Requirement|Decision to document|
|---|---|
|F07|How will you verify up to three exact published excerpts, exclude withdrawn articles and decline unsupported guidance?|
|F08|What happens when the student cancels, confirms twice or asks for another student's ticket number?|
|F09|What can the student do when the model times out, the key is missing or embeddings are unavailable? How will the UI label the fallback?|
|N01|Which data may leave Django? Keep private ticket content, contact details and credentials local. Derive identity from the authenticated session.|
|N04|How will the controller reject unknown or repeated tool calls, enforce timeouts and cap a turn at two tool calls and three model requests?|

Specify inputs, outputs and permissions for `search_guidance`, `prepare_request` and `get_request_status`. Use the official Python MCP SDK over local stdio for search and draft preparation. Keep private status checks in authenticated Django. Describe how the UI distinguishes a draft from the confirmed `POST /api/requests/`.

For later evaluation, plan ten questions with expected article IDs and three unsupported questions. Ask QA to review the labels independently. Define Hit@3 as the fraction of answerable questions where the expected article appears in the top three. Track unsupported declines, citation validity and tool selection separately. Specify how to verify local Sentence Transformers and NumPy retrieval, keyword fallback, mocked selection, real MCP calls and one live OpenRouter `:free` model selection. Record results only after running each check.

## Coordinate the team

Compare [Mehedi's screen review](https://github.com/shishir9005/CampusPilot-AI/issues/1) with [Shakib's database and permissions review](https://github.com/shishir9005/CampusPilot-AI/issues/2). Check login and refresh, announcement visibility, category IDs, draft fields, ticket ownership and 401, 403 and 404 responses against the [API proposal](../api.md).

Record each decision, rationale, owner and review link. Keep disputed points open. Once both reviewers agree, update `docs/api.md` with the agreed v1 contract and review references. Preserve the proposed status until then.

## First pull request

From the [team repository](../../README.md), start from current main with your own GitHub account.

    git switch main
    git pull --ff-only origin main
    git switch -c docs/leader-review

After writing your review, inspect the staged changes before committing.

    git add docs/leader-review.md
    git diff --cached
    git commit -m "Define assistant acceptance criteria and review requirements"
    git push -u origin docs/leader-review

Open a draft PR into main. Link #1 and #2, include `Closes #3` and request a teammate's review. Add agreed SRS or API changes to the same branch as you resolve feedback. Before merging, walk through the AC example together and verify everyone agrees on who can save and read the ticket.

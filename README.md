# CampusPilot AI

**T-01 · International Student Service Portal · Phase 1, requirements review**

International students need a way to find published guidance, report an issue and follow the response. Administrators publish information and manage requests. The assistant will cite campus guidance and prepare a draft for the student to confirm.

## Start here

1. Review the [SRS and data dictionary](docs/SRS.md) and [use cases](docs/use-cases.svg).
2. Check the [team plan](docs/team.md) and open your assigned brief below.
3. Review the [proposed design](docs/design.md) and [API v1 proposal](docs/api.md). Resolve disagreements in a pull request before coding.

The backend, frontend and database folders reserve space for later phases. Day 1 work consists of documentation and GitHub collaboration. The first shared demonstration will be a student signing in and finding a published announcement after reloading and signing in again.

## Collaboration

Clone once with your own GitHub account after accepting access.

    git clone https://github.com/shishir9005/CampusPilot-AI.git
    cd CampusPilot-AI
    git switch main
    git pull --ff-only origin main

|No.|Member|Phase 1 workflow|
|---|---|---|
|1|[SHISHIR · Leader and AI](docs/tasks/leader.md)|Commit directly to `main`, review and merge team PRs|
|2|[Mehedi · Frontend and UI](docs/tasks/frontend.md)|`docs/frontend-review` → PR into `main`|
|3|[Shakib · Backend and database](docs/tasks/backend.md)|`docs/backend-review` → PR into `main`|
|4|[QA and documentation](docs/team.md)|`docs/test-plan` → PR into `main`|

Only SHISHIR pushes directly to `main`. Other members run `git fetch origin` and then `git switch <branch>` using their assigned branch above. Push your branch and request SHISHIR's review. Include requirement IDs and checks in the PR. SHISHIR merges approved work using a merge commit to retain individual commits. For later tasks, teammates create fresh branches from updated `main`.

The course requires at least 20 meaningful commits across the project. Each contributor pushes their own work each session. Use short verb-first commit subjects. Review history with git shortlog -sn --all and git log --oneline --graph --all.

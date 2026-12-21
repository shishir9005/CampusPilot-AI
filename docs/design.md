# Proposed system design

Phase 1 planning reference for design review. Implementation and verification are pending.

![Three tiers](architecture.svg)

React owns navigation, temporary form values and session memory. Fetch uses the Vite proxy. Django validates bearer tokens, filters querysets before lookup and checks writes. SQLite supplies durable relationships. A single process with a shared local MCP child avoids a second web service.

![Entity relationships](er.svg)

Each row stores one fact about its primary key. Values are atomic, single-column keys rule out partial dependencies, and category names and usernames live only in their own stores. This avoids transitive dependencies and satisfies 3NF. Comments are rows so one reply never overwrites another.

![Screen layouts](wireframes.svg)

[Endpoint table and examples](api.md) · [Field definitions](SRS.md)

The assistant validates the question and keeps ticket lookup inside authenticated Django. Public scenarios can trigger model-selected tools. A local MCP subprocess handles public retrieval and draft validation. The controller verifies quotes against current publications and returns structured results. Only an explicit student action sends a separate ticket POST. This keeps permissions independent of prompt wording.

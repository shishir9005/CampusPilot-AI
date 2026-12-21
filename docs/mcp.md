# Local assistant tools

From the backend virtual environment with the normal backend requirements installed, run

```sh
python -m pip install -r requirements-mcp.txt
DB_ENGINE=sqlite python -m pytest -q tests/test_assistant.py
```

The stdio test starts the official SDK server against a temporary SQLite database, discovers the two tools, retrieves a published passage, validates a draft and checks that no ticket was saved. It also checks the client rejects submission and admin drafting. No model key is needed. Install the optional embedding dependencies and rebuild the index as described in [embeddings](embeddings.md) for semantic search. Otherwise the tool labels keyword fallback.

In Django, pass the authenticated request.user to tool_session. Keep the same session for both calls in a turn. The server is a trusted local subprocess without network listeners. Role checks happen at the Django client boundary. Do not expose the subprocess as a public service.

- search_guidance accepts query and returns mode and up to three published sources. Check evidence before answering.
- prepare_request accepts category_id, subject and description. The student must review the editable fields and confirm using the ordinary request form. The tool has no submit operation.
- get_request_status(user, request_id) runs directly in Django. It returns only reference_code and status. Other students' tickets return 404. Never accept user identity from a language model.

These are backend building blocks. Model-directed tool choice, the assistant endpoint and the student confirmation screen are separate integration work.

## One agent turn

Install the MCP dependencies above and seed the demo articles. Follow the [model setup](embeddings.md) for the local index and backend key. Run `python manage.py agent_demo repair` from the backend. This command contacts the configured provider when a key is present. Supported topics include permit, payment, wifi, ac, scholarship, enrollment, card, insurance, airport and housing. Use price and weather to check refusals. Use fictional data only.

1. Django maps a fixed topic to a safe question. The planner sends only the demo intent, completed action names and function descriptions. Each model selection must contain at most one allowed call with empty arguments.
2. Django supplies trusted arguments. The MCP client retrieves published passages. Only the ten reviewed title and body pairs in starter_articles.json and demo_articles.json qualify for external quote selection. The model must return an exact substring or decline.
3. Only a student repair intent with verified housing evidence can reach a second selection. The model may select prepare_request. Django resolves the active category and supplies editable demo fields. The result requires student confirmation. No submission tool exists.
4. For a status turn the authenticated caller supplies the ticket ID locally. The model sees only a generic status intent. The CLI deliberately excludes status because it has no authenticated student.

Each turn uses at most two tools and three model requests. Missing model access can return local references. The API and confirmation UI are separate work. The student still needs to add building, room and issue details before confirming.

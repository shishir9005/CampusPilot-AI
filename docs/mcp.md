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

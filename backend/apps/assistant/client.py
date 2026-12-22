"""One local MCP session per assistant turn. Identity stays in Django."""
import asyncio
import os
import sys
import secrets
from contextlib import asynccontextmanager

from django.conf import settings
from django.core.exceptions import PermissionDenied
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client


@asynccontextmanager
async def tool_session(user):
    if not user.is_authenticated or not user.is_active:
        raise PermissionDenied
    allowed = {"search_guidance"}
    if user.role == "STUDENT" and not user.is_admin_role:
        allowed.add("prepare_request")
    env = {k: v for k, v in os.environ.items()
           if k.startswith("DB_") or k in {"DATABASE_URL", "MYSQL_CA_FILE", "MYSQL_SERVER_SHA256", "DJANGO_SETTINGS_MODULE", "HF_HOME", "REVIEWED_INDEX_ONLY", "ENABLE_EMBEDDINGS"}}
    # The stdio worker never signs portal sessions or needs the provider key.
    env.update(DJANGO_SECRET_KEY=secrets.token_urlsafe(60), CAMPUSPILOT_STDIO="1")
    params = StdioServerParameters(command=sys.executable, args=["-m", "apps.assistant.server"],
                                   cwd=str(settings.BASE_DIR), env=env)
    async with stdio_client(params) as streams, ClientSession(*streams) as session:
        await session.initialize()
        names = {tool.name for tool in (await session.list_tools()).tools}
        if names != {"search_guidance", "prepare_request"}:
            raise RuntimeError("Unexpected MCP tools")

        async def call(name, arguments):
            if name not in allowed:
                raise PermissionDenied
            result = await asyncio.wait_for(session.call_tool(name, arguments), timeout=30)
            if result.isError or result.structuredContent is None:
                raise ValueError("Tool failed or arguments invalid")
            return result.structuredContent

        yield call

"""Local stdio only. No HTTP listener, ticket lookup or write tool."""
import os

import django
from asgiref.sync import sync_to_async
from mcp.server.fastmcp import FastMCP


def main():
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.dev")
    django.setup()
    from .tools import prepare_request, search_guidance

    server = FastMCP("CampusPilot")
    for tool in (search_guidance, prepare_request):
        server.add_tool(sync_to_async(tool), name=tool.__name__, description=tool.__doc__)
    server.run(transport="stdio")


if __name__ == "__main__":
    main()

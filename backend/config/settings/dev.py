"""Development settings."""
import os

from .base import *  # noqa: F401,F403

DEBUG = os.getenv("DJANGO_DEBUG", "True").lower() in ("1", "true", "yes")

ALLOWED_HOSTS = list(
    set(ALLOWED_HOSTS + ["localhost", "127.0.0.1", "testserver"])  # noqa: F405
)

DATABASES = get_database_config()  # noqa: F405

CORS_ALLOW_ALL_ORIGINS = DEBUG

"""Production settings."""
import os

from django.core.exceptions import ImproperlyConfigured

from .base import *  # noqa: F401,F403

DEBUG = False
if (not os.getenv("DJANGO_SECRET_KEY") or len(SECRET_KEY) < 50
        or SECRET_KEY.startswith(("replace-", "dev-only-", "django-insecure-"))):
    raise ImproperlyConfigured("Set a random production DJANGO_SECRET_KEY of at least 50 characters.")
if not ALLOWED_HOSTS or "*" in ALLOWED_HOSTS:
    raise ImproperlyConfigured("Specify production hostnames in DJANGO_ALLOWED_HOSTS.")

DATABASES = get_database_config()  # noqa: F405

STORAGES = {
    "default": {
        "BACKEND": "django.core.files.storage.FileSystemStorage",
    },
    "staticfiles": {
        "BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage",
    },
}

# Optional S3 / Cloudflare R2 persistent media storage in production
MEDIA_STORAGE_BACKEND = os.getenv("MEDIA_STORAGE_BACKEND", "local").lower()
if MEDIA_STORAGE_BACKEND not in {"local", "s3"}:
    raise ImproperlyConfigured("Unknown MEDIA_STORAGE_BACKEND")
USE_PRIVATE_BUCKET = MEDIA_STORAGE_BACKEND == "s3"
if USE_PRIVATE_BUCKET:
    AWS_ACCESS_KEY_ID = os.getenv("AWS_ACCESS_KEY_ID")
    AWS_SECRET_ACCESS_KEY = os.getenv("AWS_SECRET_ACCESS_KEY")
    AWS_STORAGE_BUCKET_NAME = os.getenv("AWS_STORAGE_BUCKET_NAME")
    AWS_S3_ENDPOINT_URL = os.getenv("AWS_S3_ENDPOINT_URL") or None
    AWS_S3_REGION_NAME = os.getenv("AWS_S3_REGION_NAME", "auto")
    if not AWS_STORAGE_BUCKET_NAME:
        raise ImproperlyConfigured("Set AWS_STORAGE_BUCKET_NAME for private uploads.")
    if AWS_S3_ENDPOINT_URL and not AWS_S3_ENDPOINT_URL.startswith("https://"):
        raise ImproperlyConfigured("Use an HTTPS storage endpoint.")
    AWS_S3_CUSTOM_DOMAIN = None
    AWS_QUERYSTRING_AUTH = True
    AWS_QUERYSTRING_EXPIRE = 300
    AWS_S3_SIGNATURE_VERSION = "s3v4"
    AWS_S3_OBJECT_PARAMETERS = {"CacheControl": "private, no-store"}
    AWS_DEFAULT_ACL = None
    STORAGES["default"] = {
        "BACKEND": "storages.backends.s3boto3.S3Boto3Storage",
    }

# Security headers for HTTPS deployment
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SECURE_SSL_REDIRECT = os.getenv("SECURE_SSL_REDIRECT", "True").lower() in ("1", "true", "yes")
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_HSTS_SECONDS = 31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True
X_FRAME_OPTIONS = "DENY"

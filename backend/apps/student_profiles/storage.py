"""Private file storage backend for sensitive student identity documents.

Files stored here are placed under PRIVATE_MEDIA_ROOT and are NEVER exposed
via Django's public MEDIA_URL. Every read must go through an authenticated,
permission-checked streaming API view.
"""
from django.conf import settings
from django.core.files.storage import FileSystemStorage


class PrivateDocumentStorage(FileSystemStorage):
    def __init__(self, *args, **kwargs):
        kwargs.setdefault("location", str(settings.PRIVATE_MEDIA_ROOT))
        kwargs.setdefault("base_url", None)
        super().__init__(*args, **kwargs)


private_storage = PrivateDocumentStorage()

"""Profile files are streamed only through permission-checked Django views."""
from django.conf import settings
from django.core.files.storage import FileSystemStorage
from django.utils.deconstruct import deconstructible


if getattr(settings, "USE_PRIVATE_BUCKET", False):
    from storages.backends.s3 import S3Storage as StorageBackend
else:
    StorageBackend = FileSystemStorage


@deconstructible
class PrivateDocumentStorage(StorageBackend):
    def __init__(self):
        if getattr(settings, "USE_PRIVATE_BUCKET", False):
            super().__init__(location="private_media")
        else:
            super().__init__(location=settings.PRIVATE_MEDIA_ROOT)

    def url(self, name, *args, **kwargs):
        raise ValueError("Use the authenticated profile download endpoint.")


private_storage = PrivateDocumentStorage()

"""Content-byte validation & masking helpers for sensitive student documents."""
import hashlib
import os

from rest_framework import serializers

ALLOWED_PHOTO_EXTS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_DOC_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".pdf"}

MAX_PHOTO_BYTES = 5 * 1024 * 1024   # 5 MB
MAX_DOC_BYTES = 10 * 1024 * 1024    # 10 MB


def _detect_magic_type(header: bytes) -> str:
    if header.startswith(b"%PDF"):
        return "application/pdf"
    if header.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if header.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if len(header) >= 12 and header[:4] == b"RIFF" and header[8:12] == b"WEBP":
        return "image/webp"
    return ""


def validate_uploaded_file(uploaded_file, *, photo_only: bool = False) -> tuple[str, str]:
    """Validate extension, size, and actual file magic bytes.

    Returns (detected_mime, sha256_hex).
    """
    if not uploaded_file:
        raise serializers.ValidationError("No file provided.")

    ext = os.path.splitext(uploaded_file.name or "")[1].lower()
    allowed_exts = ALLOWED_PHOTO_EXTS if photo_only else ALLOWED_DOC_EXTS
    max_bytes = MAX_PHOTO_BYTES if photo_only else MAX_DOC_BYTES

    if ext not in allowed_exts:
        raise serializers.ValidationError(
            f"Unsupported file format '{ext}'. Allowed: {', '.join(sorted(allowed_exts))}."
        )
    if uploaded_file.size > max_bytes:
        limit_mb = max_bytes // (1024 * 1024)
        raise serializers.ValidationError(f"File exceeds the {limit_mb} MB limit.")

    pos = uploaded_file.tell() if hasattr(uploaded_file, "tell") else 0
    header = uploaded_file.read(32)
    detected_mime = _detect_magic_type(header)
    if not detected_mime:
        raise serializers.ValidationError(
            "File content does not match a valid PDF, JPEG, PNG, or WebP document."
        )
    if photo_only and detected_mime == "application/pdf":
        raise serializers.ValidationError("Profile photo must be a JPG, JPEG, PNG, or WebP image.")

    # Compute SHA-256 checksum
    hasher = hashlib.sha256()
    hasher.update(header)
    for chunk in iter(lambda: uploaded_file.read(65536), b""):
        hasher.update(chunk)
    checksum = hasher.hexdigest()

    if hasattr(uploaded_file, "seek"):
        uploaded_file.seek(pos)
    return detected_mime, checksum


def mask_sensitive_number(value: str, visible_start: int = 2, visible_end: int = 3) -> str:
    """Mask passport / visa / policy numbers for ordinary display."""
    s = (value or "").strip()
    if not s:
        return ""
    if len(s) <= visible_start + visible_end:
        return "*" * len(s)
    masked_len = len(s) - visible_start - visible_end
    return f"{s[:visible_start]}{'*' * masked_len}{s[-visible_end:]}"

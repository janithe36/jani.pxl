"""
PixelClean Backend Configuration
Centralizes configuration, file size/pixel limits, and environment variables.
"""
from pathlib import Path
import os

# Base directories
BASE_DIR = Path(__file__).resolve().parent.parent
STORAGE_DIR = BASE_DIR / "storage"
STORAGE_DIR.mkdir(parents=True, exist_ok=True)

# File and Image Limits
MAX_UPLOAD_SIZE_BYTES = int(os.getenv("PIXELCLEAN_MAX_UPLOAD_BYTES", 25 * 1024 * 1024))  # 25 MB
MAX_PIXELS = int(os.getenv("PIXELCLEAN_MAX_PIXELS", 50_000_000))  # 50 Megapixels
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_MIME_TYPES = {
    "image/jpeg": [b"\xff\xd8\xff"],
    "image/png": [b"\x89PNG\r\n\x1a\n"],
    "image/webp": [b"RIFF"],  # also checks WEBP chunk at offset 8
}

# Deletion & Retention
ASSET_RETENTION_HOURS = int(os.getenv("PIXELCLEAN_RETENTION_HOURS", 24))

# AI Provider Configuration
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")

# Session Security
SESSION_TOKEN_SALT = os.getenv("SESSION_TOKEN_SALT", "pixelclean-secure-salt-2026")

"""
File validation and security checks for PixelClean.
Inspects magic bytes, file size, dimensions, and pixel limits to prevent security risks
such as decompression bombs, MIME confusion, and corrupt file crashes.
"""
from io import BytesIO
from typing import Tuple
from PIL import Image, ImageOps, UnidentifiedImageError
from fastapi import HTTPException, status
from app.config import (
    ALLOWED_EXTENSIONS,
    ALLOWED_MIME_TYPES,
    MAX_PIXELS,
    MAX_UPLOAD_SIZE_BYTES,
)

# RAW file signatures for explicit detection and honest messaging
RAW_SIGNATURES = {
    b"II*\x00": "TIFF/CR2/NEF/ARW RAW",
    b"MM\x00*": "TIFF/CR2/NEF/ARW RAW",
    b"ftypcrx": "Canon CR3 RAW",
    b"FUJIFILM": "Fujifilm RAF RAW",
}


def detect_file_signature(data: bytes) -> str:
    """
    Validate magic bytes against allowed image formats.
    Returns detected MIME type or raises HTTPException.
    """
    if len(data) < 12:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File is too small to be a valid image.",
        )

    # Check for RAW signatures first to provide an honest, specific error
    for sig, raw_name in RAW_SIGNATURES.items():
        if sig in data[:32]:
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail=f"Detected {raw_name}. Direct camera RAW decoding is not enabled. Please convert or provide a standard JPEG, PNG, or WebP photo.",
            )

    # Check JPEG
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"

    # Check PNG
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"

    # Check WebP (RIFF + WEBP)
    if data.startswith(b"RIFF") and data[8:12] == b"WEBP":
        return "image/webp"

    raise HTTPException(
        status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
        detail="Unsupported image format. File signature does not match supported JPEG, PNG, or WebP specifications.",
    )


def validate_image_content(data: bytes, filename: str) -> Tuple[str, int, int, str]:
    """
    Thoroughly inspect the image bytes:
    1. Size check
    2. Magic bytes validation
    3. Safe header decoding for dimensions
    4. Decompression bomb pixel check
    5. PIL decoding integrity check
    
    Returns (mime_type, width, height, aspect_ratio_str)
    """
    # 1. Size check
    if len(data) > MAX_UPLOAD_SIZE_BYTES:
        mb_limit = MAX_UPLOAD_SIZE_BYTES / (1024 * 1024)
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds maximum upload size limit of {mb_limit:.0f} MB.",
        )

    # 2. Magic bytes
    mime_type = detect_file_signature(data)

    # 3. Header inspection & pixel count check
    try:
        with Image.open(BytesIO(data)) as img:
            # Check dimensions without decoding pixel buffer
            width, height = img.size
            if width <= 0 or height <= 0:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Image has invalid dimensions (zero or negative).",
                )

            total_pixels = width * height
            if total_pixels > MAX_PIXELS:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Image dimensions ({width}x{height} = {total_pixels:,} pixels) exceed safety limit of {MAX_PIXELS:,} pixels (decompression bomb protection).",
                )

            # 4. Verification test
            img.verify()

        # Re-open to confirm full decode succeeds (since verify() invalidates the image object)
        with Image.open(BytesIO(data)) as img:
            img.load()
            # Normalize EXIF orientation if present to get true display dimensions
            transposed = ImageOps.exif_transpose(img)
            if transposed:
                width, height = transposed.size

    except (UnidentifiedImageError, OSError, SyntaxError) as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Image data is corrupted or cannot be safely decoded: {str(e)}",
        )

    # Calculate readable aspect ratio
    from math import gcd
    d = gcd(width, height)
    aspect_ratio_str = f"{width // d}:{height // d}" if d > 0 else f"{width}:{height}"

    return mime_type, width, height, aspect_ratio_str

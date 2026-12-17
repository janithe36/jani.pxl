"""
Social Media and Format Exporter
Handles aspect ratio cropping (4:5, 1:1, 9:16, 1.91:1), resizing, re-encoding,
format conversion (JPEG, PNG, WebP), quality optimization, and metadata cleaning.
"""
from io import BytesIO
from typing import Tuple
from PIL import Image, ImageOps

from app.export.verifier import verify_exported_image
from app.metadata.cleaner import clean_image_metadata
from app.models.schemas import ExportRequest, ExportResponse
from app.security import sanitize_filename
from app.storage import storage_manager


def calculate_preset_crop(width: int, height: int, preset: str) -> Tuple[int, int, int, int]:
    """Calculate center crop coordinates (left, top, right, bottom) for aspect ratio preset."""
    ratio_map = {
        "4:5": 4.0 / 5.0,
        "1:1": 1.0,
        "9:16": 9.0 / 16.0,
        "1.91:1": 1.91,
    }
    if preset not in ratio_map:
        return 0, 0, width, height

    target_ratio = ratio_map[preset]
    current_ratio = width / height

    if current_ratio > target_ratio:
        # Image is wider than desired: crop sides
        new_w = int(height * target_ratio)
        offset_x = (width - new_w) // 2
        return offset_x, 0, offset_x + new_w, height
    else:
        # Image is taller than desired: crop top/bottom
        new_h = int(width / target_ratio)
        offset_y = (height - new_h) // 2
        return 0, offset_y, width, offset_y + new_h


def process_export(request: ExportRequest, session_token: str) -> ExportResponse:
    # 1. Fetch asset
    asset_data, _ = storage_manager.get_asset_bytes(request.asset_id, session_token)
    asset_info = storage_manager.get_asset(request.asset_id, session_token)

    pil_img = Image.open(BytesIO(asset_data))
    transposed = ImageOps.exif_transpose(pil_img)
    if transposed:
        pil_img = transposed

    w, h = pil_img.size

    # 2. Aspect Ratio & Cropping
    if request.crop_width and request.crop_height and request.crop_width > 0 and request.crop_height > 0:
        # Explicit coordinates
        x1 = max(0, min(request.crop_x or 0, w - 1))
        y1 = max(0, min(request.crop_y or 0, h - 1))
        x2 = max(x1 + 1, min(x1 + request.crop_width, w))
        y2 = max(y1 + 1, min(y1 + request.crop_height, h))
        pil_img = pil_img.crop((x1, y1, x2, y2))
    elif request.aspect_ratio_preset and request.aspect_ratio_preset != "original":
        crop_box = calculate_preset_crop(w, h, request.aspect_ratio_preset)
        pil_img = pil_img.crop(crop_box)

    # 3. Target dimension resizing if requested
    if request.target_width and request.target_height:
        tw = max(16, min(request.target_width, 8192))
        th = max(16, min(request.target_height, 8192))
        pil_img = pil_img.resize((tw, th), Image.Resampling.LANCZOS)
    elif request.target_width:
        tw = max(16, min(request.target_width, 8192))
        th = int(pil_img.height * (tw / pil_img.width))
        pil_img = pil_img.resize((tw, th), Image.Resampling.LANCZOS)
    elif request.target_height:
        th = max(16, min(request.target_height, 8192))
        tw = int(pil_img.width * (th / pil_img.height))
        pil_img = pil_img.resize((tw, th), Image.Resampling.LANCZOS)

    # 4. Metadata cleaning and format re-encoding
    target_format = request.format.upper()
    if target_format == "JPG":
        target_format = "JPEG"

    encoded_bytes, cleaned_pil = clean_image_metadata(
        image=pil_img,
        target_format=target_format,
        policy=request.metadata_policy,
        quality=request.quality,
    )

    # 5. Independent verification of the exported file
    verification_report = verify_exported_image(
        data=encoded_bytes,
        target_format=target_format,
        policy=request.metadata_policy,
    )

    # 6. Generate descriptive filename
    base_name = sanitize_filename(asset_info["original_filename"])
    if "." in base_name:
        base_name = base_name.rsplit(".", 1)[0]
    ext = "jpg" if target_format == "JPEG" else target_format.lower()
    policy_suffix = (
        "clean"
        if request.metadata_policy == "full_clean"
        else ("privacy" if request.metadata_policy == "privacy_clean" else "preserved")
    )
    final_filename = f"pixelclean-{base_name}-{policy_suffix}.{ext}"

    # 7. Store export
    export_resp = storage_manager.save_export(
        session_token=session_token,
        asset_id=request.asset_id,
        target_format=target_format.lower(),
        data=encoded_bytes,
        width=cleaned_pil.width,
        height=cleaned_pil.height,
        quality=request.quality if target_format in ("JPEG", "WEBP") else None,
        filename=final_filename,
        metadata_policy=request.metadata_policy,
        verification_report=verification_report,
    )

    return export_resp

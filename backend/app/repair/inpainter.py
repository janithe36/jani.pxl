"""
Object and Logo Repair Inpainter
Uses OpenCV Telea and Navier-Stokes mathematical inpainting to repair user-selected
marks, scratches, or logos on authorized images.
"""
import base64
import io
import re
from typing import Tuple
import cv2
import numpy as np
from PIL import Image, ImageOps

from app.storage import storage_manager
from app.metadata.inspector import inspect_metadata
from app.validation import validate_image_content


def repair_image(
    image_bytes: bytes,
    mime_type: str,
    mask_data_url: str,
    method: str = "telea",
    inpaint_radius: int = 4,
) -> Tuple[bytes, str]:
    """
    Apply OpenCV inpainting using a binary mask provided as a data URL.
    - mask_data_url: 'data:image/png;base64,...' where non-zero pixels represent the area to repair.
    - method: 'telea' (Fast Marching Method) or 'ns' (Navier-Stokes fluid dynamics)
    """
    # 1. Decode original image
    pil_img = Image.open(io.BytesIO(image_bytes))
    transposed = ImageOps.exif_transpose(pil_img)
    if transposed:
        pil_img = transposed

    orig_w, orig_h = pil_img.size
    has_alpha = pil_img.mode in ("RGBA", "LA")
    alpha_channel = None
    if has_alpha:
        alpha_channel = pil_img.split()[-1]
        rgb_img = pil_img.convert("RGB")
    else:
        rgb_img = pil_img.convert("RGB")

    img_np = np.array(rgb_img)

    # 2. Decode mask data URL
    match = re.search(r"base64,(.*)$", mask_data_url)
    if not match:
        raise ValueError("Invalid mask format: must be a base64 encoded image data URL.")

    mask_bytes = base64.b64decode(match.group(1))
    mask_pil = Image.open(io.BytesIO(mask_bytes)).convert("L")

    # Resize mask to exactly match image dimensions if canvas dimensions slightly differed
    if mask_pil.size != (orig_w, orig_h):
        mask_pil = mask_pil.resize((orig_w, orig_h), Image.Resampling.NEAREST)

    mask_np = np.array(mask_pil)
    # Threshold mask to binary (0 or 255)
    _, binary_mask = cv2.threshold(mask_np, 127, 255, cv2.THRESH_BINARY)

    # 3. Choose inpainting algorithm
    cv_method = cv2.INPAINT_TELEA if method.lower() == "telea" else cv2.INPAINT_NS

    # Run inpainting
    repaired_rgb = cv2.inpaint(img_np, binary_mask, inpaint_radius, cv_method)

    # Reconstruct PIL image
    out_pil = Image.fromarray(repaired_rgb)
    if alpha_channel:
        out_pil.putalpha(alpha_channel)

    # Encode back to format
    out_buf = io.BytesIO()
    out_format = "PNG" if mime_type == "image/png" else "JPEG"
    save_kwargs = {}
    icc_profile = pil_img.info.get("icc_profile")
    if icc_profile:
        save_kwargs["icc_profile"] = icc_profile
    if out_format == "JPEG":
        save_kwargs["quality"] = 95

    out_pil.save(out_buf, format=out_format, **save_kwargs)
    return out_buf.getvalue(), mime_type

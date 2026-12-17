"""
Metadata Cleaning Engine for PixelClean
Implements format-aware cleaning for Privacy Clean and Full Clean policies,
ensuring ICC color profiles are preserved to avoid color shifts.
"""
from io import BytesIO
from typing import Tuple
from PIL import Image, ImageOps
import piexif


def clean_image_metadata(
    image: Image.Image,
    target_format: str,
    policy: str,
    quality: int = 92,
) -> Tuple[bytes, Image.Image]:
    """
    Cleans metadata according to policy:
    - 'preserve': Keeps existing metadata where supported.
    - 'privacy_clean': Strips GPS, serial numbers, owner/copyright, software, but preserves camera tech specs & color profile.
    - 'full_clean': Re-encodes pure pixel data, stripping all EXIF, GPS, IPTC, XMP, while preserving ICC profile.

    Returns (encoded_bytes, cleaned_image_object)
    """
    # Normalize orientation first so pixel data is correctly oriented even if EXIF is removed
    normalized_img = ImageOps.exif_transpose(image)
    if normalized_img is None:
        normalized_img = image.copy()

    # Preserve ICC color profile
    icc_profile = image.info.get("icc_profile")

    out_format = target_format.upper()
    if out_format == "JPG":
        out_format = "JPEG"

    # Convert mode for JPEG (no alpha)
    if out_format == "JPEG":
        if normalized_img.mode in ("RGBA", "LA", "P"):
            bg = Image.new("RGB", normalized_img.size, (255, 255, 255))
            if normalized_img.mode == "RGBA":
                bg.paste(normalized_img, mask=normalized_img.split()[3])
            else:
                bg.paste(normalized_img.convert("RGBA"), mask=normalized_img.convert("RGBA").split()[3])
            normalized_img = bg
        elif normalized_img.mode != "RGB":
            normalized_img = normalized_img.convert("RGB")

    buffer = BytesIO()

    if policy == "full_clean":
        # Pure clean: Re-encode from raw pixels without any EXIF/XMP/IPTC dictionaries
        save_kwargs = {}
        if icc_profile:
            save_kwargs["icc_profile"] = icc_profile
        if out_format in ("JPEG", "WEBP"):
            save_kwargs["quality"] = quality

        normalized_img.save(buffer, format=out_format, **save_kwargs)

    elif policy == "privacy_clean":
        # Privacy clean: Read existing EXIF, remove GPS, author, software, and serials, then re-encode
        exif_bytes = None
        raw_exif = image.info.get("exif")
        if raw_exif:
            try:
                exif_dict = piexif.load(raw_exif)
                # Remove GPS IFD entirely
                exif_dict["GPS"] = {}
                # Remove 0th IFD sensitive tags
                # 305: Software, 315: Artist, 33432: Copyright
                for tag in (305, 315, 33432):
                    exif_dict.get("0th", {}).pop(tag, None)
                # Remove Exif IFD camera serial numbers and user comments
                # 42033: BodySerialNumber, 42036: LensSerialNumber, 37510: UserComment
                for tag in (42033, 42036, 37510):
                    exif_dict.get("Exif", {}).pop(tag, None)

                # Reset orientation to 1 since we normalized pixels
                exif_dict.get("0th", {})[piexif.ImageIFD.Orientation] = 1

                exif_bytes = piexif.dump(exif_dict)
            except Exception:
                # If piexif cannot parse, fallback to clean re-encode
                exif_bytes = None

        save_kwargs = {}
        if exif_bytes and out_format == "JPEG":
            save_kwargs["exif"] = exif_bytes
        if icc_profile:
            save_kwargs["icc_profile"] = icc_profile
        if out_format in ("JPEG", "WEBP"):
            save_kwargs["quality"] = quality

        normalized_img.save(buffer, format=out_format, **save_kwargs)

    else:
        # Policy is 'preserve'
        save_kwargs = {}
        raw_exif = image.info.get("exif")
        if raw_exif and out_format == "JPEG":
            save_kwargs["exif"] = raw_exif
        if icc_profile:
            save_kwargs["icc_profile"] = icc_profile
        if out_format in ("JPEG", "WEBP"):
            save_kwargs["quality"] = quality

        normalized_img.save(buffer, format=out_format, **save_kwargs)

    encoded_bytes = buffer.getvalue()
    buffer.seek(0)
    cleaned_img = Image.open(buffer)
    cleaned_img.load()

    return encoded_bytes, cleaned_img

"""
Image Metadata Inspector for PixelClean
Extracts and structures EXIF, GPS, IPTC, XMP, ICC profiles, and C2PA markers.
Distinguishes parsed metadata from detected signatures and reports realistic limitations.
"""
from io import BytesIO
from typing import Any, Dict, List, Optional
from PIL import Image, ExifTags
from app.models.schemas import EXIFSummary, GPSSummary, MetadataSummary


def _convert_gps_to_degrees(value: Any) -> Optional[float]:
    """Convert GPS coordinates from degrees/minutes/seconds to decimal degrees."""
    if not value:
        return None
    try:
        if isinstance(value, (list, tuple)) and len(value) >= 3:
            d = float(value[0])
            m = float(value[1])
            s = float(value[2])
            return d + (m / 60.0) + (s / 3600.0)
    except Exception:
        pass
    try:
        return float(value)
    except Exception:
        return None


def inspect_metadata(data: bytes, mime_type: str) -> MetadataSummary:
    """
    Extracts supported metadata fields from image bytes.
    Honest reporting: states which fields were detected and documents limitations.
    """
    detected_fields: List[str] = []
    exif_summary = EXIFSummary()
    gps_summary = GPSSummary()
    color_profile: Optional[str] = None
    has_transparency = False
    c2pa_detected = False
    xmp_present = False
    iptc_present = False
    limitations: List[str] = []

    # Heuristic detection for C2PA / JUMBF markers in raw binary
    c2pa_markers = [b"c2pa", b"jumb", b"C2PA", b"urn:uuid:c2pa"]
    for marker in c2pa_markers:
        if marker in data:
            c2pa_detected = True
            detected_fields.append("C2PA_Manifest_Marker")
            break

    # Check for XMP or IPTC markers in raw data
    if b"<x:xmpmeta" in data or b"http://ns.adobe.com/xap/" in data:
        xmp_present = True
        detected_fields.append("XMP_Packet")

    if b"\x1c\x02" in data or b"Photoshop 3.0" in data:
        iptc_present = True
        detected_fields.append("IPTC_Record")

    try:
        with Image.open(BytesIO(data)) as img:
            # Check transparency
            if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
                has_transparency = True

            # Check ICC Color Profile
            icc_raw = img.info.get("icc_profile")
            if icc_raw:
                detected_fields.append("ICC_Profile")
                # Attempt to extract profile description
                try:
                    # Look for 'desc' tag in ICC profile binary
                    desc_pos = icc_raw.find(b"desc")
                    if desc_pos != -1:
                        # Extract ASCII / Unicode text following desc tag
                        chunk = icc_raw[desc_pos + 12 : desc_pos + 80]
                        clean_desc = "".join(chr(b) for b in chunk if 32 <= b <= 126).strip()
                        color_profile = clean_desc if clean_desc else "Embedded ICC Profile"
                    else:
                        color_profile = "Standard Embedded Profile"
                except Exception:
                    color_profile = "Embedded ICC Profile"
            else:
                color_profile = "Standard sRGB (untagged)"

            # Inspect EXIF
            exif = img.getexif()
            if exif:
                # Map standard EXIF tags
                exif_dict: Dict[str, Any] = {}
                for tag_id, value in exif.items():
                    tag_name = ExifTags.TAGS.get(tag_id, str(tag_id))
                    exif_dict[tag_name] = value

                # Also inspect IFD EXIF data if available
                ifd_exif: Dict[str, Any] = {}
                if hasattr(ExifTags, "IFD") and hasattr(exif, "get_ifd"):
                    try:
                        exif_ifd_data = exif.get_ifd(ExifTags.IFD.Exif)
                        for tag_id, value in exif_ifd_data.items():
                            tag_name = ExifTags.TAGS.get(tag_id, str(tag_id))
                            ifd_exif[tag_name] = value
                    except Exception:
                        pass

                # Inspect GPS IFD if available
                gps_dict: Dict[str, Any] = {}
                if hasattr(ExifTags, "IFD") and hasattr(exif, "get_ifd"):
                    try:
                        gps_ifd_data = exif.get_ifd(ExifTags.IFD.GPSInfo)
                        for tag_id, value in gps_ifd_data.items():
                            tag_name = ExifTags.GPSTAGS.get(tag_id, str(tag_id))
                            gps_dict[tag_name] = value
                    except Exception:
                        pass

                # Merge for analysis
                all_tags = {**exif_dict, **ifd_exif}

                # Extract Camera/Lens fields
                if "Make" in all_tags:
                    exif_summary.make = str(all_tags["Make"]).strip("\x00 ")
                    detected_fields.append("Camera_Make")
                if "Model" in all_tags:
                    exif_summary.model = str(all_tags["Model"]).strip("\x00 ")
                    detected_fields.append("Camera_Model")
                if "LensModel" in all_tags:
                    exif_summary.lens_model = str(all_tags["LensModel"]).strip("\x00 ")
                    detected_fields.append("Lens_Model")
                if "DateTimeOriginal" in all_tags:
                    exif_summary.date_time_original = str(all_tags["DateTimeOriginal"]).strip("\x00 ")
                    detected_fields.append("DateTime_Original")
                elif "DateTime" in all_tags:
                    exif_summary.date_time_original = str(all_tags["DateTime"]).strip("\x00 ")
                    detected_fields.append("DateTime")

                if "Orientation" in all_tags:
                    try:
                        exif_summary.orientation = int(all_tags["Orientation"])
                        detected_fields.append("Orientation")
                    except Exception:
                        pass

                if "Software" in all_tags:
                    exif_summary.software = str(all_tags["Software"]).strip("\x00 ")
                    detected_fields.append("Software")

                if "ExposureTime" in all_tags:
                    val = all_tags["ExposureTime"]
                    exif_summary.exposure_time = f"1/{round(1/float(val))}" if float(val) < 1 else f"{float(val)}s"
                    detected_fields.append("Exposure_Time")

                if "FNumber" in all_tags:
                    try:
                        exif_summary.f_number = round(float(all_tags["FNumber"]), 1)
                        detected_fields.append("F_Number")
                    except Exception:
                        pass

                if "ISOSpeedRatings" in all_tags or "PhotographicSensitivity" in all_tags:
                    iso_val = all_tags.get("ISOSpeedRatings") or all_tags.get("PhotographicSensitivity")
                    try:
                        exif_summary.iso = int(iso_val)
                        detected_fields.append("ISO")
                    except Exception:
                        pass

                if "FocalLength" in all_tags:
                    try:
                        exif_summary.focal_length = round(float(all_tags["FocalLength"]), 1)
                        detected_fields.append("Focal_Length")
                    except Exception:
                        pass

                # Parse GPS
                if gps_dict:
                    gps_summary.present = True
                    detected_fields.append("GPS_Coordinates")
                    lat = _convert_gps_to_degrees(gps_dict.get("GPSLatitude"))
                    lat_ref = gps_dict.get("GPSLatitudeRef", "N")
                    if lat and lat_ref in ("S", "s"):
                        lat = -lat
                    gps_summary.latitude = round(lat, 6) if lat else None

                    lon = _convert_gps_to_degrees(gps_dict.get("GPSLongitude"))
                    lon_ref = gps_dict.get("GPSLongitudeRef", "E")
                    if lon and lon_ref in ("W", "w"):
                        lon = -lon
                    gps_summary.longitude = round(lon, 6) if lon else None

                    alt = gps_dict.get("GPSAltitude")
                    if alt is not None:
                        try:
                            gps_summary.altitude = round(float(alt), 1)
                        except Exception:
                            pass

            # Inspect PNG specific textual chunks if PNG
            if mime_type == "image/png":
                for k in img.info.keys():
                    if k not in ("icc_profile", "transparency"):
                        detected_fields.append(f"PNG_Chunk_{k}")

    except Exception as e:
        limitations.append(f"Detailed metadata parsing encountered non-fatal notice: {str(e)}")

    # Add realistic limitation notes as required by PRD and TRD
    limitations.append("Parser detects standard EXIF, GPS, XMP, IPTC, and ICC structures.")
    limitations.append("Universal removal of proprietary encrypted or invisible watermarks cannot be guaranteed.")
    limitations.append("C2PA markers detected via binary search indicate manifest headers; full cryptographic chain validation requires external trust anchors.")

    return MetadataSummary(
        detected_fields=list(set(detected_fields)),
        exif=exif_summary,
        gps=gps_summary,
        color_profile=color_profile,
        has_transparency=has_transparency,
        c2pa_detected=c2pa_detected,
        xmp_present=xmp_present,
        iptc_present=iptc_present,
        limitations=limitations,
    )

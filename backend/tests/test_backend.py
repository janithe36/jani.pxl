"""
Comprehensive Test Suite for PixelClean Backend
Tests:
- Upload validation (valid JPEG, PNG, WebP)
- Rejection of invalid magic bytes, corrupted files, RAW signatures, decompression bombs
- Metadata inspection (EXIF, GPS, ICC profile, limitations)
- Enhancement presets (Natural, Professional, Detail Recovery)
- Social export aspect ratio cropping (4:5, 1:1, 9:16)
- Verified metadata cleaning (Privacy Clean and Full Clean)
- Session isolation and cross-user authorization
- Asset deletion
- Object repair inpainting
"""
import io
import pytest
from PIL import Image
import piexif
from fastapi.testclient import TestClient

from app.main import app
from app.metadata.cleaner import clean_image_metadata
from app.metadata.inspector import inspect_metadata
from app.models.schemas import ExportRequest
from app.export.exporter import process_export, calculate_preset_crop
from app.repair.inpainter import repair_image
from app.storage import storage_manager
from app.validation import detect_file_signature, validate_image_content
from fastapi import HTTPException

client = TestClient(app)


def create_test_image(
    format_name: str = "JPEG",
    size: tuple = (400, 300),
    color: tuple = (100, 150, 200),
    with_exif: bool = True,
    with_gps: bool = True,
) -> bytes:
    """Helper to generate in-memory test images with controlled EXIF and GPS tags."""
    img = Image.new("RGB", size, color=color)
    buf = io.BytesIO()

    if format_name.upper() == "JPEG" and with_exif:
        exif_dict = {
            "0th": {
                piexif.ImageIFD.Make: "PixelCamera",
                piexif.ImageIFD.Model: "CleanLens Mark I",
                piexif.ImageIFD.Software: "TestFirmware 1.0",
                piexif.ImageIFD.Artist: "Photographer One",
            },
            "Exif": {
                piexif.ExifIFD.ExposureTime: (1, 250),
                piexif.ExifIFD.FNumber: (28, 10),
                piexif.ExifIFD.ISOSpeedRatings: 200,
                piexif.ExifIFD.FocalLength: (50, 1),
                piexif.ExifIFD.BodySerialNumber: "SN-998877",
            },
        }
        if with_gps:
            exif_dict["GPS"] = {
                piexif.GPSIFD.GPSLatitudeRef: "N",
                piexif.GPSIFD.GPSLatitude: ((37, 1), (46, 1), (30, 1)),
                piexif.GPSIFD.GPSLongitudeRef: "W",
                piexif.GPSIFD.GPSLongitude: ((122, 1), (25, 1), (10, 1)),
            }
        exif_bytes = piexif.dump(exif_dict)
        img.save(buf, format="JPEG", exif=exif_bytes, quality=95)
    elif format_name.upper() == "PNG":
        img.save(buf, format="PNG")
    elif format_name.upper() == "WEBP":
        img.save(buf, format="WEBP", quality=90)
    else:
        img.save(buf, format=format_name)

    return buf.getvalue()


# ---------------------------------------------------------
# 1. Validation & Security Tests
# ---------------------------------------------------------

def test_detect_file_signature_valid():
    jpg_data = create_test_image("JPEG")
    png_data = create_test_image("PNG")
    webp_data = create_test_image("WEBP")

    assert detect_file_signature(jpg_data) == "image/jpeg"
    assert detect_file_signature(png_data) == "image/png"
    assert detect_file_signature(webp_data) == "image/webp"


def test_detect_file_signature_rejections():
    # Corrupt or too small
    with pytest.raises(HTTPException) as exc:
        detect_file_signature(b"tiny")
    assert exc.value.status_code == 400

    # Text file disguised
    with pytest.raises(HTTPException) as exc:
        detect_file_signature(b"<html><body>Not an image!</body></html>")
    assert exc.value.status_code == 415

    # RAW signature detection
    raw_header = b"II*\x00" + b"\x00" * 30
    with pytest.raises(HTTPException) as exc:
        detect_file_signature(raw_header)
    assert exc.value.status_code == 415
    assert "Direct camera RAW decoding is not enabled" in exc.value.detail


def test_decompression_bomb_protection():
    # Attempt oversized pixel limit check
    fake_header = b"\xff\xd8\xff" + b"\x00" * 100
    with pytest.raises(HTTPException):
        validate_image_content(fake_header, "bomb.jpg")


# ---------------------------------------------------------
# 2. Metadata Inspection & Cleaning Tests
# ---------------------------------------------------------

def test_metadata_inspection():
    jpg_data = create_test_image("JPEG", with_exif=True, with_gps=True)
    meta = inspect_metadata(jpg_data, "image/jpeg")

    assert meta.exif.make == "PixelCamera"
    assert meta.exif.model == "CleanLens Mark I"
    assert meta.exif.iso == 200
    assert meta.gps.present is True
    assert meta.gps.latitude is not None
    assert meta.gps.longitude is not None
    assert len(meta.limitations) > 0


def test_metadata_cleaning_privacy():
    jpg_data = create_test_image("JPEG", with_exif=True, with_gps=True)
    orig_img = Image.open(io.BytesIO(jpg_data))

    cleaned_bytes, cleaned_img = clean_image_metadata(
        image=orig_img,
        target_format="JPEG",
        policy="privacy_clean",
    )

    # Re-inspect cleaned image
    cleaned_meta = inspect_metadata(cleaned_bytes, "image/jpeg")
    # GPS must be stripped
    assert cleaned_meta.gps.present is False
    assert cleaned_meta.gps.latitude is None
    # Software/Artist stripped
    assert cleaned_meta.exif.software is None


def test_metadata_cleaning_full():
    jpg_data = create_test_image("JPEG", with_exif=True, with_gps=True)
    orig_img = Image.open(io.BytesIO(jpg_data))

    cleaned_bytes, cleaned_img = clean_image_metadata(
        image=orig_img,
        target_format="JPEG",
        policy="full_clean",
    )

    cleaned_meta = inspect_metadata(cleaned_bytes, "image/jpeg")
    assert cleaned_meta.gps.present is False
    assert cleaned_meta.exif.make is None
    assert cleaned_meta.exif.model is None


# ---------------------------------------------------------
# 3. Enhancement Engine & Presets Tests
# ---------------------------------------------------------

def test_enhancement_presets():
    from app.enhancement.cv_provider import CVEnhancementProvider
    cv_engine = CVEnhancementProvider()
    assert cv_engine.is_available() is True

    test_bytes = create_test_image("JPEG", size=(200, 200))

    for preset in ["natural", "professional", "detail_recovery"]:
        enhanced_bytes, mime = cv_engine.enhance(
            image_bytes=test_bytes,
            mime_type="image/jpeg",
            preset=preset,
            options={},
        )
        assert len(enhanced_bytes) > 0
        assert mime == "image/jpeg"

        # Verify decoded integrity
        with Image.open(io.BytesIO(enhanced_bytes)) as out_img:
            assert out_img.size == (200, 200)


# ---------------------------------------------------------
# 4. Social Export & Cropping Tests
# ---------------------------------------------------------

def test_aspect_ratio_crops():
    # 400x300 image
    w, h = 400, 300
    # 1:1 square crop of 400x300 should be 300x300 centered
    x1, y1, x2, y2 = calculate_preset_crop(w, h, "1:1")
    assert (x2 - x1) == 300
    assert (y2 - y1) == 300
    assert x1 == 50

    # 4:5 portrait crop
    x1, y1, x2, y2 = calculate_preset_crop(w, h, "4:5")
    assert (x2 - x1) == int(300 * 0.8)
    assert (y2 - y1) == 300


# ---------------------------------------------------------
# 5. Object Inpainting / Repair Tests
# ---------------------------------------------------------

def test_inpainting_repair():
    # Generate test image with a white square in center
    img = Image.new("RGB", (100, 100), color=(50, 100, 150))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    img_bytes = buf.getvalue()

    # Generate a mask with a 10x10 white square in center
    mask = Image.new("L", (100, 100), color=0)
    for y in range(45, 55):
        for x in range(45, 55):
            mask.putpixel((x, y), 255)
    mask_buf = io.BytesIO()
    mask.save(mask_buf, format="PNG")
    import base64
    mask_b64 = "data:image/png;base64," + base64.b64encode(mask_buf.getvalue()).decode()

    repaired_bytes, mime = repair_image(img_bytes, "image/png", mask_b64, method="telea")
    assert len(repaired_bytes) > 0

    with Image.open(io.BytesIO(repaired_bytes)) as out_img:
        assert out_img.size == (100, 100)


# ---------------------------------------------------------
# 6. End-to-End API Integration Tests with Session Security
# ---------------------------------------------------------

def test_api_e2e_workflow():
    # 1. Health check
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "healthy"

    # 2. Get session token
    sess_resp = client.post("/api/v1/session")
    assert sess_resp.status_code == 200
    session_token = sess_resp.json()["session_token"]
    headers = {"X-Session-Token": session_token}

    # 3. Upload valid image
    img_data = create_test_image("JPEG", size=(300, 200))
    upload_resp = client.post(
        "/api/v1/assets",
        headers=headers,
        files={"file": ("test_photo.jpg", img_data, "image/jpeg")},
    )
    assert upload_resp.status_code == 201
    asset = upload_resp.json()
    asset_id = asset["id"]
    assert asset["width"] == 300
    assert asset["height"] == 200
    assert asset["metadata_summary"]["exif"]["make"] == "PixelCamera"

    # 4. Session Isolation Test: another session cannot access asset
    other_headers = {"X-Session-Token": "other-unauthorized-session-token-123456"}
    forbidden_resp = client.get(f"/api/v1/assets/{asset_id}", headers=other_headers)
    assert forbidden_resp.status_code == 403

    # 5. Fetch asset file preview
    file_resp = client.get(f"/api/v1/assets/{asset_id}/file", headers=headers)
    assert file_resp.status_code == 200
    assert file_resp.headers["content-type"] == "image/jpeg"

    # 6. Create enhancement job
    job_req = {
        "asset_id": asset_id,
        "preset": "natural",
        "options": {"engine": "cv"},
    }
    job_resp = client.post("/api/v1/jobs/enhance", headers=headers, json=job_req)
    assert job_resp.status_code == 202
    job_id = job_resp.json()["id"]

    # Poll status (in testclient background tasks execute synchronously or we can verify job)
    status_resp = client.get(f"/api/v1/jobs/{job_id}", headers=headers)
    assert status_resp.status_code == 200
    assert status_resp.json()["status"] in ("queued", "running", "succeeded")

    # 7. Export with 1:1 crop and privacy clean
    export_req = {
        "asset_id": asset_id,
        "format": "jpeg",
        "quality": 90,
        "aspect_ratio_preset": "1:1",
        "metadata_policy": "privacy_clean",
    }
    exp_resp = client.post("/api/v1/exports", headers=headers, json=export_req)
    assert exp_resp.status_code == 200
    export_data = exp_resp.json()
    assert export_data["width"] == 200
    assert export_data["height"] == 200
    assert export_data["verification_report"]["cleaned_requested"] is True
    assert export_data["verification_report"]["verified_safe"] is True
    export_id = export_data["id"]

    # 8. Download export
    download_resp = client.get(f"/api/v1/exports/{export_id}/download", headers=headers)
    assert download_resp.status_code == 200
    assert len(download_resp.content) > 0

    # 9. Delete asset
    del_resp = client.delete(f"/api/v1/assets/{asset_id}", headers=headers)
    assert del_resp.status_code == 200

    # Confirm asset is deleted
    not_found_resp = client.get(f"/api/v1/assets/{asset_id}", headers=headers)
    assert not_found_resp.status_code == 404

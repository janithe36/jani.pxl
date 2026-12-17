"""
PixelClean FastAPI Backend Application
Implements versioned /api/v1 endpoints for upload, analysis, metadata inspection,
enhancement, comparison, repair, export, and verified metadata cleaning.
"""
import io
import os
from pathlib import Path
from typing import Optional
from fastapi import (
    BackgroundTasks,
    Depends,
    FastAPI,
    File,
    Header,
    HTTPException,
    Response,
    UploadFile,
    status,
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles

from app.config import BASE_DIR
from app.enhancement.service import enhancement_service
from app.export.exporter import process_export
from app.metadata.inspector import inspect_metadata
from app.models.schemas import (
    AssetResponse,
    EnhancementRequest,
    ExportRequest,
    ExportResponse,
    HealthResponse,
    JobResponse,
    RepairRequest,
)
from app.repair.inpainter import repair_image
from app.security import (
    generate_session_token,
    get_current_session_token,
    sanitize_filename,
)
from app.storage import storage_manager
from app.validation import validate_image_content

app = FastAPI(
    title="PixelClean API",
    version="1.0.0",
    description="Production-grade photo enhancement, metadata cleaning, and social export engine.",
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/v1/health", response_model=HealthResponse)
def health_check():
    providers = enhancement_service.get_providers_info()
    active_engine = enhancement_service.get_default_engine_name()
    return HealthResponse(
        status="healthy",
        version="1.0.0",
        active_engine=active_engine,
        providers=providers,
    )


@app.post("/api/v1/session")
def create_session():
    """Generates an unguessable high-entropy anonymous session token for visitor isolation."""
    token = generate_session_token()
    return {"session_token": token}


@app.post("/api/v1/assets", response_model=AssetResponse, status_code=status.HTTP_201_CREATED)
async def upload_asset(
    file: UploadFile = File(...),
    session_token: str = Depends(get_current_session_token),
):
    """
    Upload an original photograph (JPEG, PNG, WebP).
    Performs magic bytes detection, size check, decompression bomb protection,
    and metadata extraction. Preserves the original file untouched.
    """
    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Filename is missing from upload.",
        )

    # Read binary contents
    contents = await file.read()
    clean_filename = sanitize_filename(file.filename)

    # Validate image content and dimensions
    mime_type, width, height, aspect_ratio = validate_image_content(contents, clean_filename)

    # Inspect metadata (EXIF, GPS, IPTC, XMP, ICC, C2PA signatures)
    meta_summary = inspect_metadata(contents, mime_type)

    # Save to session-isolated storage
    asset_resp = storage_manager.save_asset(
        session_token=session_token,
        filename=clean_filename,
        mime_type=mime_type,
        data=contents,
        width=width,
        height=height,
        aspect_ratio=aspect_ratio,
        metadata_summary=meta_summary,
    )

    return asset_resp


@app.get("/api/v1/assets/{asset_id}", response_model=AssetResponse)
def get_asset(
    asset_id: str,
    session_token: str = Depends(get_current_session_token),
):
    asset = storage_manager.get_asset(asset_id, session_token)
    return AssetResponse(
        id=asset["id"],
        original_filename=asset["original_filename"],
        detected_mime_type=asset["detected_mime_type"],
        file_size_bytes=asset["file_size_bytes"],
        width=asset["width"],
        height=asset["height"],
        aspect_ratio=asset["aspect_ratio"],
        metadata_summary=asset["metadata_summary"],
        status=asset["status"],
        created_at=asset["created_at"],
        expires_at=asset.get("expires_at"),
    )


@app.get("/api/v1/assets/{asset_id}/file")
def get_asset_file(
    asset_id: str,
    session_token: str = Depends(get_current_session_token),
):
    """Serve the raw asset image data for browser preview."""
    data, mime_type = storage_manager.get_asset_bytes(asset_id, session_token)
    return Response(content=data, media_type=mime_type)


@app.post("/api/v1/jobs/enhance", response_model=JobResponse, status_code=status.HTTP_202_ACCEPTED)
async def create_enhancement_job(
    request: EnhancementRequest,
    background_tasks: BackgroundTasks,
    session_token: str = Depends(get_current_session_token),
):
    """
    Submits an image enhancement job. Dispatches execution to background task
    and returns truthful job status.
    """
    # Validate preset
    valid_presets = {"natural", "professional", "detail_recovery"}
    if request.preset.lower() not in valid_presets:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid preset '{request.preset}'. Must be one of: natural, professional, detail_recovery.",
        )

    # Determine provider name to record
    engine_choice = request.options.get("engine", "auto")
    if engine_choice == "gemini" or (engine_choice == "auto" and enhancement_service.providers["gemini"].is_available()):
        provider_name = enhancement_service.providers["gemini"].name
        model_version = enhancement_service.providers["gemini"].model_version
    else:
        provider_name = enhancement_service.providers["cv"].name
        model_version = enhancement_service.providers["cv"].model_version

    job_resp = storage_manager.create_job(
        asset_id=request.asset_id,
        session_token=session_token,
        provider_name=provider_name,
        preset=request.preset.lower(),
        options=request.options,
        model_version=model_version,
    )

    # Add background task
    background_tasks.add_task(
        enhancement_service.execute_job,
        job_id=job_resp.id,
        session_token=session_token,
    )

    return job_resp


@app.get("/api/v1/jobs/{job_id}", response_model=JobResponse)
def get_job_status(
    job_id: str,
    session_token: str = Depends(get_current_session_token),
):
    return storage_manager.get_job(job_id, session_token)


@app.post("/api/v1/repair", response_model=AssetResponse)
def repair_mark(
    request: RepairRequest,
    session_token: str = Depends(get_current_session_token),
):
    """
    Optional object or logo repair for authorized images.
    Uses mathematical inpainting on user-brushed mask regions.
    """
    orig_bytes, mime = storage_manager.get_asset_bytes(request.asset_id, session_token)
    orig_asset = storage_manager.get_asset(request.asset_id, session_token)

    try:
        repaired_bytes, out_mime = repair_image(
            image_bytes=orig_bytes,
            mime_type=mime,
            mask_data_url=request.mask_data_url,
            method=request.method,
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to inpaint image: {str(e)}",
        )

    # Validate output
    detected_mime, w, h, ar = validate_image_content(
        repaired_bytes, f"repaired_{orig_asset['original_filename']}"
    )
    meta = inspect_metadata(repaired_bytes, detected_mime)

    repaired_asset = storage_manager.save_asset(
        session_token=session_token,
        filename=f"repaired_{orig_asset['original_filename']}",
        mime_type=detected_mime,
        data=repaired_bytes,
        width=w,
        height=h,
        aspect_ratio=ar,
        metadata_summary=meta,
    )

    return repaired_asset


@app.post("/api/v1/exports", response_model=ExportResponse)
def export_image(
    request: ExportRequest,
    session_token: str = Depends(get_current_session_token),
):
    """
    Exports image with social-media crop presets, scaling, quality settings,
    and verified metadata cleaning.
    """
    valid_formats = {"jpeg", "jpg", "png", "webp"}
    if request.format.lower() not in valid_formats:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported export format. Supported formats: jpeg, png, webp.",
        )

    valid_policies = {"preserve", "privacy_clean", "full_clean"}
    if request.metadata_policy.lower() not in valid_policies:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid metadata policy. Must be: preserve, privacy_clean, or full_clean.",
        )

    try:
        export_resp = process_export(request, session_token)
        return export_resp
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Export processing failed: {str(e)}",
        )


@app.get("/api/v1/exports/{export_id}", response_model=ExportResponse)
def get_export_info(
    export_id: str,
    session_token: str = Depends(get_current_session_token),
):
    export_rec = storage_manager.get_export(export_id, session_token)
    return ExportResponse(
        id=export_rec["id"],
        asset_id=export_rec["asset_id"],
        format=export_rec["format"],
        width=export_rec["width"],
        height=export_rec["height"],
        quality=export_rec.get("quality"),
        file_size_bytes=export_rec["file_size_bytes"],
        filename=export_rec["filename"],
        metadata_policy=export_rec["metadata_policy"],
        verification_report=export_rec["verification_report"],
        status=export_rec["status"],
        download_url=f"/api/v1/exports/{export_id}/download",
        created_at=export_rec["created_at"],
    )


@app.get("/api/v1/exports/{export_id}/download")
def download_export(
    export_id: str,
    session_token: str = Depends(get_current_session_token),
):
    export_rec = storage_manager.get_export(export_id, session_token)
    file_path = Path(export_rec["file_path"])
    if not file_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Exported file not found.",
        )

    ext = export_rec["format"].lower()
    media_map = {
        "jpeg": "image/jpeg",
        "jpg": "image/jpeg",
        "png": "image/png",
        "webp": "image/webp",
    }
    media_type = media_map.get(ext, "application/octet-stream")

    return FileResponse(
        path=file_path,
        media_type=media_type,
        filename=export_rec["filename"],
    )


@app.delete("/api/v1/assets/{asset_id}")
def delete_asset(
    asset_id: str,
    session_token: str = Depends(get_current_session_token),
):
    """Permanently delete an asset and all its derivatives according to retention policy."""
    storage_manager.delete_asset(asset_id, session_token)
    return {"status": "deleted", "asset_id": asset_id}


# Mount frontend build if available
frontend_dist = BASE_DIR.parent / "frontend" / "dist"
if frontend_dist.exists():
    app.mount("/", StaticFiles(directory=str(frontend_dist), html=True), name="frontend")

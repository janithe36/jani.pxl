"""
Pydantic Schemas for PixelClean API
Matches the schema defined in 05_BACKEND_SCHEMA.md and TRD.
"""
from datetime import datetime
from typing import Any, List, Optional
from pydantic import BaseModel, Field


class EXIFSummary(BaseModel):
    make: Optional[str] = None
    model: Optional[str] = None
    lens_model: Optional[str] = None
    date_time_original: Optional[str] = None
    exposure_time: Optional[str] = None
    f_number: Optional[float] = None
    iso: Optional[int] = None
    focal_length: Optional[float] = None
    orientation: Optional[int] = None
    software: Optional[str] = None


class GPSSummary(BaseModel):
    present: bool = False
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    altitude: Optional[float] = None


class MetadataSummary(BaseModel):
    detected_fields: List[str] = Field(default_factory=list)
    exif: EXIFSummary = Field(default_factory=EXIFSummary)
    gps: GPSSummary = Field(default_factory=GPSSummary)
    color_profile: Optional[str] = None
    has_transparency: bool = False
    c2pa_detected: bool = False
    xmp_present: bool = False
    iptc_present: bool = False
    limitations: List[str] = Field(default_factory=list)


class AssetResponse(BaseModel):
    id: str
    original_filename: str
    detected_mime_type: str
    file_size_bytes: int
    width: int
    height: int
    aspect_ratio: str
    metadata_summary: MetadataSummary
    status: str
    created_at: datetime
    expires_at: Optional[datetime] = None


class EnhancementRequest(BaseModel):
    asset_id: str
    preset: str = Field(..., description="natural | professional | detail_recovery")
    options: dict[str, Any] = Field(default_factory=dict)


class JobResponse(BaseModel):
    id: str
    asset_id: str
    provider_name: str
    model_version: Optional[str] = None
    preset: str
    status: str  # queued, running, succeeded, failed, cancelled
    progress_percent: int
    output_asset_id: Optional[str] = None
    error_code: Optional[str] = None
    error_message: Optional[str] = None
    created_at: datetime
    completed_at: Optional[datetime] = None


class RepairRequest(BaseModel):
    asset_id: str
    mask_data_url: str = Field(..., description="Base64 PNG mask where white pixels indicate region to repair")
    method: str = Field(default="telea", description="telea | ns (Navier-Stokes)")


class ExportRequest(BaseModel):
    asset_id: str
    format: str = Field(..., description="jpeg | png | webp")
    quality: int = Field(default=92, ge=1, le=100)
    aspect_ratio_preset: Optional[str] = Field(
        default="original",
        description="original | 4:5 | 1:1 | 9:16 | 1.91:1 | custom",
    )
    crop_x: Optional[int] = None
    crop_y: Optional[int] = None
    crop_width: Optional[int] = None
    crop_height: Optional[int] = None
    target_width: Optional[int] = None
    target_height: Optional[int] = None
    metadata_policy: str = Field(
        default="preserve",
        description="preserve | privacy_clean | full_clean",
    )


class VerificationReport(BaseModel):
    cleaned_requested: bool
    cleaning_policy: str
    cleaning_method: str
    fields_checked: List[str]
    stripped_fields: List[str]
    residual_sensitive_fields: List[str]
    color_profile_preserved: bool
    verified_safe: bool
    limitations: List[str]


class ExportResponse(BaseModel):
    id: str
    asset_id: str
    format: str
    width: int
    height: int
    quality: Optional[int]
    file_size_bytes: int
    filename: str
    metadata_policy: str
    verification_report: VerificationReport
    status: str
    download_url: str
    created_at: datetime


class ProviderInfo(BaseModel):
    name: str
    available: bool
    description: str
    model_version: Optional[str] = None
    supported_presets: List[str] = Field(default_factory=list)
    limitations: List[str] = Field(default_factory=list)


class HealthResponse(BaseModel):
    status: str
    version: str
    active_engine: str
    providers: List[ProviderInfo]

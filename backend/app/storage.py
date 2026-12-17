"""
PixelClean Private Asset and Job Storage
Stores uploaded, intermediate, and exported image files with strict session isolation
and randomized storage keys.
"""
import json
import os
import shutil
import time
import uuid
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Dict, List, Optional
from fastapi import HTTPException, status
from PIL import Image

from app.config import ASSET_RETENTION_HOURS, STORAGE_DIR
from app.models.schemas import (
    AssetResponse,
    ExportResponse,
    JobResponse,
    MetadataSummary,
    VerificationReport,
)
from app.security import hash_session_token, verify_session


class StorageManager:
    def __init__(self, base_dir: Path = STORAGE_DIR):
        self.base_dir = base_dir
        self.base_dir.mkdir(parents=True, exist_ok=True)
        # In-memory index backed by disk files
        self.assets: Dict[str, dict] = {}
        self.jobs: Dict[str, dict] = {}
        self.exports: Dict[str, dict] = {}
        self._load_indexes()

    def _save_indexes(self):
        try:
            with open(self.base_dir / "index_assets.json", "w", encoding="utf-8") as f:
                json.dump(self.assets, f)
            with open(self.base_dir / "index_jobs.json", "w", encoding="utf-8") as f:
                json.dump(self.jobs, f)
            with open(self.base_dir / "index_exports.json", "w", encoding="utf-8") as f:
                json.dump(self.exports, f)
        except Exception:
            pass

    def _load_indexes(self):
        try:
            pa = self.base_dir / "index_assets.json"
            if pa.exists():
                with open(pa, "r", encoding="utf-8") as f:
                    self.assets = json.load(f)
            pj = self.base_dir / "index_jobs.json"
            if pj.exists():
                with open(pj, "r", encoding="utf-8") as f:
                    self.jobs = json.load(f)
            pe = self.base_dir / "index_exports.json"
            if pe.exists():
                with open(pe, "r", encoding="utf-8") as f:
                    self.exports = json.load(f)
        except Exception:
            pass

    def _get_asset_path(self, asset_id: str, extension: str = "bin") -> Path:
        return self.base_dir / f"{asset_id}.{extension}"


    def save_asset(
        self,
        session_token: str,
        filename: str,
        mime_type: str,
        data: bytes,
        width: int,
        height: int,
        aspect_ratio: str,
        metadata_summary: MetadataSummary,
    ) -> AssetResponse:
        asset_id = str(uuid.uuid4())
        token_hash = hash_session_token(session_token)
        now = datetime.now(timezone.utc)
        expires_at = now + timedelta(hours=ASSET_RETENTION_HOURS)

        # Determine extension from mime_type
        ext_map = {
            "image/jpeg": "jpg",
            "image/png": "png",
            "image/webp": "webp",
        }
        ext = ext_map.get(mime_type, "bin")
        file_path = self._get_asset_path(asset_id, ext)

        with open(file_path, "wb") as f:
            f.write(data)

        record = {
            "id": asset_id,
            "session_token_hash": token_hash,
            "original_filename": filename,
            "detected_mime_type": mime_type,
            "file_size_bytes": len(data),
            "width": width,
            "height": height,
            "aspect_ratio": aspect_ratio,
            "file_path": str(file_path),
            "metadata_summary": metadata_summary.model_dump(),
            "status": "validated",
            "created_at": now.isoformat(),
            "expires_at": expires_at.isoformat(),
        }
        self.assets[asset_id] = record
        self._save_indexes()

        return AssetResponse(
            id=asset_id,
            original_filename=filename,
            detected_mime_type=mime_type,
            file_size_bytes=len(data),
            width=width,
            height=height,
            aspect_ratio=aspect_ratio,
            metadata_summary=metadata_summary,
            status="validated",
            created_at=now,
            expires_at=expires_at,
        )

    def get_asset(self, asset_id: str, session_token: str) -> dict:
        asset = self.assets.get(asset_id)
        if not asset:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Asset not found or has expired.",
            )
        if not verify_session(session_token, asset["session_token_hash"]):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied. You do not own this asset.",
            )
        return asset

    def get_asset_bytes(self, asset_id: str, session_token: str) -> tuple[bytes, str]:
        asset = self.get_asset(asset_id, session_token)
        path = Path(asset["file_path"])
        if not path.exists():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Asset file is missing from private storage.",
            )
        with open(path, "rb") as f:
            data = f.read()
        return data, asset["detected_mime_type"]

    def create_job(
        self,
        asset_id: str,
        session_token: str,
        provider_name: str,
        preset: str,
        options: dict,
        model_version: Optional[str] = None,
    ) -> JobResponse:
        # Verify asset ownership first
        self.get_asset(asset_id, session_token)

        job_id = str(uuid.uuid4())
        token_hash = hash_session_token(session_token)
        now = datetime.now(timezone.utc)

        record = {
            "id": job_id,
            "asset_id": asset_id,
            "session_token_hash": token_hash,
            "provider_name": provider_name,
            "model_version": model_version,
            "preset": preset,
            "options": options,
            "status": "queued",
            "progress_percent": 0,
            "output_asset_id": None,
            "error_code": None,
            "error_message": None,
            "created_at": now.isoformat(),
            "completed_at": None,
        }
        self.jobs[job_id] = record
        self._save_indexes()

        return JobResponse(
            id=job_id,
            asset_id=asset_id,
            provider_name=provider_name,
            model_version=model_version,
            preset=preset,
            status="queued",
            progress_percent=0,
            created_at=now,
        )

    def update_job(
        self,
        job_id: str,
        status_str: str,
        progress: int,
        output_asset_id: Optional[str] = None,
        error_code: Optional[str] = None,
        error_message: Optional[str] = None,
    ):
        if job_id in self.jobs:
            self.jobs[job_id]["status"] = status_str
            self.jobs[job_id]["progress_percent"] = progress
            if output_asset_id:
                self.jobs[job_id]["output_asset_id"] = output_asset_id
            if error_code:
                self.jobs[job_id]["error_code"] = error_code
            if error_message:
                self.jobs[job_id]["error_message"] = error_message
            if status_str in ("succeeded", "failed", "cancelled"):
                self.jobs[job_id]["completed_at"] = datetime.now(timezone.utc).isoformat()
            self._save_indexes()

    def get_job(self, job_id: str, session_token: str) -> JobResponse:
        job = self.jobs.get(job_id)
        if not job:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Enhancement job not found.",
            )
        if not verify_session(session_token, job["session_token_hash"]):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied. You do not own this job.",
            )
        return JobResponse(
            id=job["id"],
            asset_id=job["asset_id"],
            provider_name=job["provider_name"],
            model_version=job.get("model_version"),
            preset=job["preset"],
            status=job["status"],
            progress_percent=job["progress_percent"],
            output_asset_id=job.get("output_asset_id"),
            error_code=job.get("error_code"),
            error_message=job.get("error_message"),
            created_at=datetime.fromisoformat(job["created_at"]),
            completed_at=datetime.fromisoformat(job["completed_at"]) if job.get("completed_at") else None,
        )

    def save_export(
        self,
        session_token: str,
        asset_id: str,
        target_format: str,
        data: bytes,
        width: int,
        height: int,
        quality: Optional[int],
        filename: str,
        metadata_policy: str,
        verification_report: VerificationReport,
    ) -> ExportResponse:
        export_id = str(uuid.uuid4())
        token_hash = hash_session_token(session_token)
        now = datetime.now(timezone.utc)
        ext = target_format.lower()
        if ext == "jpeg":
            ext = "jpg"
        file_path = self.base_dir / f"export_{export_id}.{ext}"

        with open(file_path, "wb") as f:
            f.write(data)

        record = {
            "id": export_id,
            "asset_id": asset_id,
            "session_token_hash": token_hash,
            "format": target_format,
            "width": width,
            "height": height,
            "quality": quality,
            "file_size_bytes": len(data),
            "filename": filename,
            "metadata_policy": metadata_policy,
            "verification_report": verification_report.model_dump(),
            "file_path": str(file_path),
            "status": "succeeded",
            "created_at": now.isoformat(),
        }
        self.exports[export_id] = record
        self._save_indexes()

        return ExportResponse(
            id=export_id,
            asset_id=asset_id,
            format=target_format,
            width=width,
            height=height,
            quality=quality,
            file_size_bytes=len(data),
            filename=filename,
            metadata_policy=metadata_policy,
            verification_report=verification_report,
            status="succeeded",
            download_url=f"/api/v1/exports/{export_id}/download",
            created_at=now,
        )

    def get_export(self, export_id: str, session_token: str) -> dict:
        export_rec = self.exports.get(export_id)
        if not export_rec:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Export not found or has expired.",
            )
        if not verify_session(session_token, export_rec["session_token_hash"]):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied. You do not own this export.",
            )
        return export_rec

    def delete_asset(self, asset_id: str, session_token: str) -> bool:
        asset = self.get_asset(asset_id, session_token)
        file_path = Path(asset["file_path"])
        if file_path.exists():
            try:
                file_path.unlink()
            except Exception:
                pass

        # Also remove any exports tied to this asset
        exports_to_delete = [
            exp_id for exp_id, exp in self.exports.items() if exp.get("asset_id") == asset_id
        ]
        for exp_id in exports_to_delete:
            exp = self.exports.pop(exp_id, None)
            if exp and "file_path" in exp:
                p = Path(exp["file_path"])
                if p.exists():
                    try:
                        p.unlink()
                    except Exception:
                        pass

        # Remove from memory
        del self.assets[asset_id]
        self._save_indexes()
        return True


Tuple_bytes_mime = tuple[bytes, str]
storage_manager = StorageManager()

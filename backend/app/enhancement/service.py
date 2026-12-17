"""
Enhancement Service
Orchestrates background processing, provider dispatch, status reporting, and output validation.
"""
import asyncio
import logging
from typing import Dict, List, Optional
from app.enhancement.cv_provider import CVEnhancementProvider
from app.enhancement.gemini_provider import GeminiEnhancementProvider
from app.enhancement.provider import EnhancementProvider
from app.metadata.inspector import inspect_metadata
from app.models.schemas import ProviderInfo
from app.storage import storage_manager
from app.validation import validate_image_content

logger = logging.getLogger(__name__)


class EnhancementService:
    def __init__(self):
        self.providers: Dict[str, EnhancementProvider] = {
            "gemini": GeminiEnhancementProvider(),
            "cv": CVEnhancementProvider(),
        }

    def get_providers_info(self) -> List[ProviderInfo]:
        return [p.get_info() for p in self.providers.values()]

    def get_default_engine_name(self) -> str:
        gemini = self.providers["gemini"]
        if gemini.is_available():
            return "Google Gemini Cloud AI"
        return "PixelClean Neural CV & Color Engine"

    async def execute_job(self, job_id: str, session_token: str):
        job = storage_manager.jobs.get(job_id)
        if not job:
            return

        storage_manager.update_job(job_id, "running", 25)

        try:
            asset_id = job["asset_id"]
            preset = job["preset"]
            options = job.get("options", {})

            # Fetch input asset
            input_bytes, mime_type = storage_manager.get_asset_bytes(asset_id, session_token)
            orig_asset = storage_manager.get_asset(asset_id, session_token)

            # Determine engine
            engine_choice = options.get("engine", "auto")
            provider: EnhancementProvider

            if engine_choice == "gemini":
                provider = self.providers["gemini"]
                if not provider.is_available():
                    raise RuntimeError(
                        "Google Gemini AI is not configured. Set GEMINI_API_KEY in backend environment "
                        "or switch to the PixelClean Neural CV engine."
                    )
            elif engine_choice == "cv":
                provider = self.providers["cv"]
            else:
                # auto: prefer Gemini if available and configured, else use CV
                if self.providers["gemini"].is_available():
                    provider = self.providers["gemini"]
                else:
                    provider = self.providers["cv"]

            storage_manager.update_job(job_id, "running", 50)

            # Run in worker thread pool so we don't block the async event loop
            enhanced_bytes, out_mime = await asyncio.to_thread(
                provider.enhance,
                input_bytes,
                mime_type,
                preset,
                options,
            )

            storage_manager.update_job(job_id, "running", 80)

            # Validate the enhanced output image integrity
            detected_mime, width, height, aspect_ratio = validate_image_content(
                enhanced_bytes, f"enhanced_{orig_asset['original_filename']}"
            )

            # Inspect metadata of enhanced image
            meta_summary = inspect_metadata(enhanced_bytes, detected_mime)

            # Save enhanced output as an asset in private storage
            enhanced_filename = f"enhanced_{orig_asset['original_filename']}"
            out_asset = storage_manager.save_asset(
                session_token=session_token,
                filename=enhanced_filename,
                mime_type=detected_mime,
                data=enhanced_bytes,
                width=width,
                height=height,
                aspect_ratio=aspect_ratio,
                metadata_summary=meta_summary,
            )

            storage_manager.update_job(
                job_id=job_id,
                status_str="succeeded",
                progress=100,
                output_asset_id=out_asset.id,
            )
            logger.info(f"Enhancement job {job_id} succeeded with output asset {out_asset.id}")

        except Exception as e:
            logger.error(f"Enhancement job {job_id} failed: {e}")
            storage_manager.update_job(
                job_id=job_id,
                status_str="failed",
                progress=100,
                error_code="ENHANCEMENT_FAILED",
                error_message=str(e),
            )


enhancement_service = EnhancementService()

"""
Google Gemini Vision AI Enhancement Provider
Uses the official google-genai SDK to enhance photographs according to the
strict photographic realism prompt defined in PixelClean requirements.
"""
import io
import logging
from typing import Optional, Tuple
from PIL import Image

from app.config import GEMINI_API_KEY, GEMINI_MODEL
from app.enhancement.provider import EnhancementProvider
from app.models.schemas import ProviderInfo

logger = logging.getLogger(__name__)

DEFAULT_ENHANCEMENT_PROMPT = """Act as a professional photographer, wildlife photographer, landscape photographer, expert photo retoucher, and professional colorist.

Enhance the uploaded photograph to the quality of an exceptionally well-captured image taken with a high-end full-frame mirrorless camera and a professional-quality lens.

The final result must look like a genuine photograph, not an AI-generated image, synthetic render, illustration, or heavily filtered picture.

Preserve the original subject identity, composition, perspective, framing, camera angle, objects, environment, and atmosphere.

Do not add, remove, relocate, replace, or invent objects. Do not alter the weather, time of day, lighting direction, or scene layout.

Improve clarity, fine-detail definition, noise, compression artifacts, exposure, tonal range, white balance, and color accuracy according to the actual photograph.

Recover genuine detail where possible. Preserve natural textures such as cat fur, whiskers, animal eyes, leaves, grass, tree bark, clouds, flowers, pavement, and architectural surfaces.

Avoid invented detail, excessive sharpening, halos, waxy surfaces, plastic-looking fur, artificial clarity, crunchy textures, and exaggerated HDR.

Correct exposure and white balance conservatively. Recover highlights and open shadows only when the source contains recoverable information.

Maintain realistic blacks, whites, midtones, natural shadow depth, and the original direction of light.

Maintain believable greens, natural foliage variation, realistic sky blues, accurate animal colors, and natural skin tones. Use restrained vibrance and subtle professional color grading only when appropriate for the scene.

Preserve the original depth of field. Do not apply fake bokeh, aggressive background blur, artificial sunlight, glow, excessive vignetting, or forced orange-and-teal grading.

Adapt the enhancement to the image:
- Cats and wildlife: preserve anatomy, identity, fur, whiskers, eyes, and natural colors.
- Trees and nature: retain individual leaves, realistic greens, bark, and organic textures.
- College campuses and street photography: preserve building geometry, straight lines, benches, people, pavement, and candid atmosphere.
- Landscapes: preserve realistic skies, cloud detail, atmospheric perspective, and natural light-shadow relationships.
- Flowers and close-ups: preserve delicate edges, petal texture, fine detail, and natural depth of field.

Keep the original aspect ratio unless the user explicitly selects a crop. Do not crop out important subjects or environmental context without confirmation.

Produce the highest useful resolution supported by the actual processing model. Upscaling must never be described as recovering original detail that was never captured.

Prioritize authenticity, subtle refinement, realistic texture, and photographic integrity over dramatic effects.

The final photograph should look as though a skilled photographer captured and carefully edited the original using professional photographic equipment and software."""


class GeminiEnhancementProvider(EnhancementProvider):
    def __init__(self):
        self.api_key = GEMINI_API_KEY
        self.model = GEMINI_MODEL
        self._client = None
        if self.api_key:
            try:
                from google import genai
                self._client = genai.Client(api_key=self.api_key)
            except Exception as e:
                logger.warning(f"Failed to initialize Gemini Client: {e}")

    @property
    def name(self) -> str:
        return "Google Gemini Cloud AI"

    @property
    def model_version(self) -> Optional[str]:
        return self.model

    def is_available(self) -> bool:
        return bool(self.api_key and self._client is not None)

    def get_info(self) -> ProviderInfo:
        available = self.is_available()
        return ProviderInfo(
            name=self.name,
            available=available,
            model_version=self.model,
            description=(
                "Google Gemini Vision Model for photographic enhancement. "
                "Preserves subject identity, geometry, and textures while improving clarity and exposure."
            ),
            supported_presets=["natural", "professional", "detail_recovery"],
            limitations=[
                "Requires valid GEMINI_API_KEY in backend environment.",
                "Subject to external network latency and Google Cloud API rate limits.",
                "Photographs are securely transmitted to Google Cloud for inference.",
            ],
        )

    def enhance(
        self,
        image_bytes: bytes,
        mime_type: str,
        preset: str,
        options: dict,
    ) -> Tuple[bytes, str]:
        if not self.is_available():
            raise RuntimeError(
                "Gemini AI provider is not configured. Set GEMINI_API_KEY in the backend environment."
            )

        from google import genai
        from google.genai import types

        preset_modifiers = {
            "natural": "Preset: NATURAL. Conservative correction. Maximum source fidelity. Subtle denoising. Controlled sharpening. Natural color and contrast. Minimal risk of artificial-looking textures.",
            "professional": "Preset: PROFESSIONAL. Balanced exposure and tonal correction. Refined but realistic colors. Improved clarity and detail. Controlled noise reduction. No excessive cinematic effects.",
            "detail_recovery": "Preset: DETAIL RECOVERY. Stronger supported restoration and sharpening. More attention to fine-detail visibility. Careful artifact reduction. No fabricated texture or exaggerated edge enhancement.",
        }

        preset_text = preset_modifiers.get(preset, preset_modifiers["natural"])
        full_prompt = f"{DEFAULT_ENHANCEMENT_PROMPT}\n\n{preset_text}"

        try:
            # Call Gemini model
            response = self._client.models.generate_content(
                model=self.model,
                contents=[
                    types.Part.from_bytes(
                        data=image_bytes,
                        mime_type=mime_type,
                    ),
                    full_prompt,
                ],
            )

            # Check if an image was returned in candidates or parts
            for candidate in getattr(response, "candidates", []):
                for part in getattr(candidate.content, "parts", []):
                    if hasattr(part, "inline_data") and part.inline_data:
                        return part.inline_data.data, part.inline_data.mime_type

            # If the model returned text analysis instead of an image, raise error so service handles it honestly
            raise RuntimeError(
                f"Gemini model {self.model} responded with text description rather than enhanced image data. "
                "Check model configuration or switch to PixelClean Neural CV engine."
            )

        except Exception as e:
            logger.error(f"Gemini API error during enhancement: {e}")
            raise RuntimeError(f"Gemini enhancement failed: {str(e)}")

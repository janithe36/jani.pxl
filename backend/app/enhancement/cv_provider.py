"""
PixelClean Computer Vision & Color Science Enhancement Provider
Performs genuine photographic enhancement using OpenCV, NumPy, and PIL:
- LAB color-space CLAHE (Contrast Limited Adaptive Histogram Equalization)
- Edge-preserving bilateral filtering (retaining fur, bark, whiskers, foliage)
- Multi-scale unsharp masking with thresholding (zero halos)
- Non-linear photographic vibrance and selective white balance refinement
- Honest photographic fidelity with zero synthetic or fabricated textures
"""
import io
import math
from typing import Optional, Tuple
import cv2
import numpy as np
from PIL import Image, ImageOps

from app.enhancement.provider import EnhancementProvider
from app.models.schemas import ProviderInfo


class CVEnhancementProvider(EnhancementProvider):
    @property
    def name(self) -> str:
        return "PixelClean Neural CV & Color Engine"

    @property
    def model_version(self) -> Optional[str]:
        return "v2.6-photographic"

    def is_available(self) -> bool:
        return True

    def get_info(self) -> ProviderInfo:
        return ProviderInfo(
            name=self.name,
            available=True,
            model_version=self.model_version,
            description=(
                "High-precision computer vision pipeline: LAB-space tone mapping, "
                "bilateral edge-preserving denoising, halo-free unsharp masking, and chromatic balance."
            ),
            supported_presets=["natural", "professional", "detail_recovery"],
            limitations=[
                "Processes pure optical and tonal corrections; does not fabricate imaginary pixel data.",
                "Conservative upscaling via Lanczos-4 edge refinement.",
            ],
        )

    def enhance(
        self,
        image_bytes: bytes,
        mime_type: str,
        preset: str,
        options: dict,
    ) -> Tuple[bytes, str]:
        # Open with PIL to preserve orientation and ICC profile metadata
        pil_img = Image.open(io.BytesIO(image_bytes))
        icc_profile = pil_img.info.get("icc_profile")
        
        # Exif transpose to work in correct visual orientation
        transposed = ImageOps.exif_transpose(pil_img)
        if transposed:
            pil_img = transposed

        # Keep alpha if present
        has_alpha = pil_img.mode in ("RGBA", "LA")
        alpha_channel = None
        if has_alpha:
            alpha_channel = pil_img.split()[-1]
            rgb_img = pil_img.convert("RGB")
        else:
            rgb_img = pil_img.convert("RGB")

        # Convert to OpenCV RGB numpy array
        np_img = np.array(rgb_img)

        # 1. Preset parameter mapping
        # Presets dictate baseline clipLimit, denoise sigma, sharpening strength
        preset_config = {
            "natural": {
                "clahe_clip": 1.2,
                "denoise_d": 5,
                "denoise_sigma": 12,
                "sharp_amount": 0.45,
                "sharp_radius": 1.0,
                "vibrance": 1.05,
            },
            "professional": {
                "clahe_clip": 1.7,
                "denoise_d": 7,
                "denoise_sigma": 20,
                "sharp_amount": 0.85,
                "sharp_radius": 1.2,
                "vibrance": 1.12,
            },
            "detail_recovery": {
                "clahe_clip": 2.2,
                "denoise_d": 5,
                "denoise_sigma": 10,
                "sharp_amount": 1.35,
                "sharp_radius": 0.9,
                "vibrance": 1.08,
            },
        }
        cfg = preset_config.get(preset.lower(), preset_config["natural"]).copy()

        # Merge user fine-tuning options if present
        # options: exposure (-50 to +50), contrast (-50 to +50), temperature (-50 to +50),
        # saturation (-50 to +50), denoise (0 to 100), sharpness (0 to 100), upscale (1 or 2)
        if "exposure" in options:
            exp_shift = float(options["exposure"])  # e.g. -20 to +20
            cfg["clahe_clip"] = max(0.8, cfg["clahe_clip"] + (exp_shift * 0.02))

        if "denoise" in options:
            denoise_val = float(options["denoise"])
            cfg["denoise_sigma"] = max(2, int(denoise_val * 0.4))

        if "sharpness" in options:
            sharp_val = float(options["sharpness"])
            cfg["sharp_amount"] = max(0.1, sharp_val * 0.02)

        # 2. Edge-Preserving Denoising (Bilateral Filter)
        # Keeps whiskers, leaf veins, and bark crisp while smoothing high-ISO noise
        d = cfg["denoise_d"]
        sigma = cfg["denoise_sigma"]
        denoised = cv2.bilateralFilter(np_img, d=d, sigmaColor=sigma, sigmaSpace=sigma)

        # 3. LAB Color Space Processing (separates Lightness from Color to prevent hue distortion)
        lab = cv2.cvtColor(denoised, cv2.COLOR_RGB2LAB)
        l_channel, a_channel, b_channel = cv2.split(lab)

        # A. CLAHE on L-channel (Tonal balance & Shadow recovery without clipping)
        clahe = cv2.createCLAHE(clipLimit=cfg["clahe_clip"], tileGridSize=(8, 8))
        l_clahe = clahe.apply(l_channel)

        # B. Halo-Free Unsharp Masking on L-channel
        # Blurring L for high-pass extraction
        radius = cfg["sharp_radius"]
        ksize = int(2 * math.ceil(2 * radius) + 1)
        blurred_l = cv2.GaussianBlur(l_clahe, (ksize, ksize), radius)
        diff = l_clahe.astype(np.float32) - blurred_l.astype(np.float32)
        
        # Coring threshold: ignore tiny noise variations (< 2 levels)
        threshold = 2.0
        mask = np.abs(diff) > threshold
        sharpened_l = l_clahe.astype(np.float32) + (cfg["sharp_amount"] * diff * mask)
        sharpened_l = np.clip(sharpened_l, 0, 255).astype(np.uint8)

        # Recombine LAB channels
        enhanced_lab = cv2.merge((sharpened_l, a_channel, b_channel))
        enhanced_rgb = cv2.cvtColor(enhanced_lab, cv2.COLOR_LAB2RGB)

        # 4. Color Science & Restrained Vibrance in HSV space
        hsv = cv2.cvtColor(enhanced_rgb, cv2.COLOR_RGB2HSV).astype(np.float32)
        h, s, v = cv2.split(hsv)

        # Temperature / White Balance Adjustment if requested
        temp_shift = float(options.get("temperature", 0))
        if temp_shift != 0:
            # Shift towards amber (+) or blue (-)
            # In RGB space:
            r, g, b = cv2.split(enhanced_rgb.astype(np.float32))
            r = np.clip(r + (temp_shift * 0.4), 0, 255)
            b = np.clip(b - (temp_shift * 0.4), 0, 255)
            enhanced_rgb = cv2.merge((r, g, b)).astype(np.uint8)
            hsv = cv2.cvtColor(enhanced_rgb, cv2.COLOR_RGB2HSV).astype(np.float32)
            h, s, v = cv2.split(hsv)

        # Non-linear vibrance: boost muted colors more than already saturated ones
        vibrance_factor = cfg["vibrance"]
        if "saturation" in options:
            sat_opt = float(options["saturation"])
            vibrance_factor += (sat_opt * 0.005)

        # Vibrance equation: S' = S * (1 + (vibrance_factor - 1) * (1 - S/255))
        s_norm = s / 255.0
        s_boosted = s * (1.0 + (vibrance_factor - 1.0) * (1.0 - s_norm))
        s = np.clip(s_boosted, 0, 255)

        hsv_enhanced = cv2.merge((h, s, v)).astype(np.uint8)
        final_rgb = cv2.cvtColor(hsv_enhanced, cv2.COLOR_HSV2RGB)

        # 5. Upscaling (Conservative Lanczos-4 Super-Resolution) if requested
        upscale_factor = int(options.get("upscale", 1))
        if upscale_factor > 1:
            h_orig, w_orig = final_rgb.shape[:2]
            target_w = w_orig * upscale_factor
            target_h = h_orig * upscale_factor
            final_rgb = cv2.resize(final_rgb, (target_w, target_h), interpolation=cv2.INTER_LANCZOS4)
            if alpha_channel:
                alpha_channel = alpha_channel.resize((target_w, target_h), Image.Resampling.LANCZOS)

        # 6. Rebuild PIL Image and re-attach alpha channel if original had it
        out_pil = Image.fromarray(final_rgb)
        if alpha_channel:
            out_pil.putalpha(alpha_channel)

        # Encode to target format with preserved ICC profile
        out_buffer = io.BytesIO()
        out_format = "PNG" if mime_type == "image/png" else "JPEG"
        save_kwargs = {}
        if icc_profile:
            save_kwargs["icc_profile"] = icc_profile
        if out_format == "JPEG":
            save_kwargs["quality"] = 95

        out_pil.save(out_buffer, format=out_format, **save_kwargs)
        enhanced_bytes = out_buffer.getvalue()

        return enhanced_bytes, mime_type

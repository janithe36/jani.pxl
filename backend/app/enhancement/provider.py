"""
Abstract Enhancement Provider Interface
Defines the contract for AI and algorithmic photo enhancement engines.
"""
from abc import ABC, abstractmethod
from typing import Optional, Tuple
from app.models.schemas import ProviderInfo


class EnhancementProvider(ABC):
    @property
    @abstractmethod
    def name(self) -> str:
        """Name of the provider (e.g. 'Google Gemini Vision AI', 'PixelClean Neural CV')."""
        pass

    @property
    @abstractmethod
    def model_version(self) -> Optional[str]:
        """Version string of the underlying model."""
        pass

    @abstractmethod
    def is_available(self) -> bool:
        """Check if provider credentials, hardware, or dependencies are available."""
        pass

    @abstractmethod
    def get_info(self) -> ProviderInfo:
        """Return metadata regarding capabilities, supported presets, and limitations."""
        pass

    @abstractmethod
    def enhance(
        self,
        image_bytes: bytes,
        mime_type: str,
        preset: str,
        options: dict,
    ) -> Tuple[bytes, str]:
        """
        Enhance image and return (enhanced_bytes, output_mime_type).
        Raises Exception on failure.
        """
        pass

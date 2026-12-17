# PixelClean --- App Flow and Navigation

## Main flow

**Landing/Workspace → Upload → Configure → Process → Compare → Export →
Done**

Sign-up should not be required for the initial try-it workflow unless
product requirements demand accounts.

## Screens

### 1. Landing / Workspace

Explain natural enhancement, supported formats, upload limit, privacy,
and the difference between AI processing and basic adjustments. Primary
action: **Upload a photo**.

### 2. Upload

Drag/drop or file picker; show filename, size, type, and preview. Reject
invalid files with actionable messages. Allow replacement/removal.
Preserve the original.

### 3. Configure

Presets: Natural, Professional, Detail Recovery. Advanced controls may
include exposure, contrast, temperature, saturation, denoise,
sharpening, and upscale. Show only options supported by the active
engine. CTA: **Enhance photo** for real AI; **Adjust photo** for simple
filters.

### 4. Processing

Show stages such as validating, enhancing, preparing preview, and
finalizing. Allow cancellation only when supported. On error, preserve
the original and offer retry. Do not report success before output
validation.

### 5. Compare

Before/after slider or side-by-side view, zoom, fit-to-screen, and
original toggle. Label AI-processed versus basic-adjusted output
accurately.

### 6. Export

Choose JPEG/PNG/WebP, quality, dimensions, and square/portrait/landscape
presets. Preview crops before applying them. Optional checkbox: **Clean
supported metadata on export**. Explain detected fields and limitations.

### 7. Completion

Download result, start another photo, optionally leave feedback, and see
the retention/deletion policy.

### 8. Settings (if needed)

Default export settings, metadata preference, privacy/deletion controls.
Provider secrets are never shown to users.

## Error flows

-   Invalid type/signature: explain supported formats.
-   Too large: show configured limit.
-   Corrupt/unsupported image: explain decode failure.
-   RAW without a compatible decoder: state it is unsupported; do not
    fake processing.
-   Provider unavailable/timeout: preserve original, show retry, never
    silently claim AI succeeded.
-   Metadata uncertain: say "not detected or not supported," not "no
    metadata exists."
-   Deleted/expired file: deny download and explain next steps.

## Navigation principles

One primary action per step. Keep original available. Keep export and
privacy choices visible. Enhancement, metadata cleaning, and
visible-object repair must be presented as distinct operations.

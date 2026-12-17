# PixelClean — Production-Quality AI Photo Enhancer & Metadata Cleaner

PixelClean is a production-grade web application designed for natural photographic enhancement, format-aware metadata inspection and cleaning, optional authorized visible mark repair, and social-ready export.

Unlike tools that apply synthetic AI filters, aggressive HDR, plastic skin smoothing, or fake bokeh, PixelClean prioritizes **photographic fidelity, authentic textures (fur, whiskers, leaves, bark, stone), color science, and strict privacy**.

---

## 📸 Key Features

1. **Upload & Binary File Validation**
   - Supports JPEG, PNG, and WebP up to 25 MB and 50 Megapixels.
   - Genuine magic-bytes validation (rejects masquerading files).
   - Decompression-bomb and memory-exhaustion protection.
   - Detects camera RAW formats (CR2, CR3, NEF, ARW, RAF) and honestly prompts user conversion.
   - Preserves original files unchanged in private storage.

2. **Genuine Enhancement Engines**
   - **PixelClean Neural CV & Color Engine (Default / Local):**
     - Operates in CIELAB color space: applies CLAHE (Contrast Limited Adaptive Histogram Equalization) on lightness without shifting chromaticity.
     - Bilateral edge-preserving denoising: preserves cat whiskers, leaf veins, and bark while eliminating high-ISO sensor grain.
     - Halo-free unsharp masking with noise coring threshold.
     - Non-linear photographic vibrance and white-balance refinement.
   - **Google Gemini Cloud AI Engine:**
     - Integrates via official `google-genai` SDK using the photographic realism prompt.
     - Available when `GEMINI_API_KEY` is provided; if unconfigured, the application honestly marks it as unconfigured and falls back to the Neural CV engine.
   - **Three Presets:**
     - **Natural (Default):** Conservative correction, subtle denoising, true-to-life colors.
     - **Professional:** Balanced exposure, enhanced dynamic range, crisp definition.
     - **Detail Recovery:** Micro-contrast recovery for fur, foliage, and architectural surfaces.
   - **Advanced Fine-Tuning Controls:**
     - Shadows/Exposure, Tonal Contrast, Temperature, Vibrance, Noise Reduction, Sharpening, and 2× Super-Resolution (Lanczos-4).

3. **Interactive Before/After Comparison**
   - Draggable vertical split-screen slider with touch and mouse support.
   - Side-by-side comparison mode.
   - "Hold for Original" quick toggle (press to preview original, release to see enhanced).
   - Zoom controls (100%, 150%, 200%) and Fullscreen mode.

4. **Deep Metadata Inspection**
   - Extracts EXIF, Camera Make & Model, Lens, ISO, Shutter Speed, Aperture, Focal Length, and Timestamps.
   - Formatted GPS location coordinates.
   - ICC Color Profile identification and transparency detection.
   - C2PA / Content Credentials manifest marker detection.
   - Transparently reports verified inspection scope and technical limitations.

5. **Verified Metadata Cleaning & Privacy**
   - **Privacy Clean (Recommended):** Strips GPS coordinates, device serial numbers, author, and software while preserving technical camera specs and ICC color profile.
   - **Full Clean:** Re-encodes pure pixel data, stripping all EXIF, XMP, and IPTC while preserving the ICC color profile to avoid color shifts.
   - **Preserve:** Retains all embedded metadata containers.
   - **Independent Verification:** The exported file is independently reopened and verified against sensitive fields before download.

6. **Social Media Export**
   - Presets: Original, Instagram (4:5), Square Feed (1:1), Stories & Reels (9:16), Landscape (1.91:1).
   - Live visual crop preview.
   - Formats: JPEG, PNG (lossless), WebP.
   - Adjustable quality slider (50–100%).
   - Automatic browser download with descriptive filenames (e.g. `pixelclean-cat_photo-clean.jpg`).

7. **Optional Visible Mark / Logo Repair**
   - Designed exclusively for images the user owns or is authorized to edit.
   - Interactive canvas brush with adjustable radius, undo/redo, and reset.
   - OpenCV Telea (Fast Marching) and Navier-Stokes mathematical inpainting.

8. **Security & Session Isolation**
   - High-entropy bearer session tokens (`X-Session-Token`).
   - Constant-time token verification preventing timing attacks.
   - Cross-session asset access is strictly forbidden (HTTP 403).
   - Default 24-hour retention with automated cleanup.
   - One-click immediate deletion of images and all derivatives.

---

## 🛠️ Technology Stack

- **Backend:** Python 3.12, FastAPI, Uvicorn, Pillow, OpenCV, NumPy, Piexif, Google GenAI SDK.
- **Frontend:** React 18, Vite, Lucide React, Centralized CSS Design Tokens (Dark-first charcoal theme with emerald green accents).
- **Testing:** Pytest, FastAPI TestClient.

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- Python 3.10+ (Python 3.12 recommended)
- Node.js 18+ (Node.js 22 tested)

### 2. Backend Setup & Run

In the project root directory:

```powershell
# Set up environment variables
Copy-Item .env.example .env

# Run backend API server with uvicorn
$env:PYTHONPATH='backend'
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

The backend API will start at: `http://127.0.0.1:8000`  
Interactive Swagger API documentation: `http://127.0.0.1:8000/docs`

### 3. Frontend Setup & Run

In a separate terminal window:

```powershell
cd frontend
npm install
npm run dev
```

Open your browser at: `http://localhost:5173`

*(Note: In production, run `npm run build` in `frontend/`. The FastAPI backend automatically mounts and serves the compiled frontend at `http://127.0.0.1:8000/`)*

---

## 🧪 Running Automated Tests

Run the complete backend test suite:

```powershell
$env:PYTHONPATH='backend'
.\.venv\Scripts\python.exe -m pytest backend/tests -v
```

All 10 tests verify:
- Magic bytes detection & file type validation
- Rejection of invalid types, text files, and camera RAW headers
- Decompression-bomb safety checks
- Metadata extraction (EXIF, GPS, ICC)
- Metadata cleaning (Privacy Clean and Full Clean)
- Enhancement presets (Natural, Professional, Detail Recovery)
- Aspect-ratio cropping calculations (1:1, 4:5, 9:16)
- Inpainting repair
- End-to-end API session isolation, download, and deletion

---

## ⚙️ Environment Variables

Configure `.env` in the project root:

| Variable | Default | Description |
|---|---|---|
| `PORT` | `8000` | Backend port |
| `HOST` | `127.0.0.1` | Backend host |
| `PIXELCLEAN_MAX_UPLOAD_BYTES` | `26214400` | Max upload size (25 MB) |
| `PIXELCLEAN_MAX_PIXELS` | `50000000` | Max pixel count (50 Megapixels) |
| `PIXELCLEAN_RETENTION_HOURS` | `24` | Auto-deletion period for assets |
| `SESSION_TOKEN_SALT` | `pixelclean-secure...` | Secret salt for session token hashing |
| `GEMINI_API_KEY` | `""` | Optional Google Cloud Gemini API Key |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Gemini model name |

---

## 🐳 Docker & GitHub Container Registry (GHCR)

Pushing to `main` runs the GitHub Actions workflow (`.github/workflows/deploy.yml`), which executes the backend test suite, builds the frontend, and publishes a production container image to `ghcr.io/janithe36/jani.pxl:latest`.

Run locally with Docker:

```bash
docker build -t pixelclean .
docker run -p 8000:8000 -e SESSION_TOKEN_SALT="change-me-in-production" pixelclean
```

Or pull from GHCR:

```bash
docker pull ghcr.io/janithe36/jani.pxl:latest
docker run -p 8000:8000 -e SESSION_TOKEN_SALT="change-me-in-production" ghcr.io/janithe36/jani.pxl:latest
```

The single container serves both the compiled React frontend and the FastAPI backend on port `8000` (or `$PORT` when deployed to Render, Railway, Fly.io, or Cloud Run).

---

## 🔒 Privacy & Limitations Notice

- **Processing Scope:** The Neural CV engine processes images locally in server memory. When Gemini AI is configured and selected, images are sent over HTTPS to Google Cloud.
- **Metadata Scope:** Standard EXIF, GPS, IPTC, and XMP structures are safely removed. Invisible steganographic watermarks or proprietary hardware signatures cannot be universally detected or removed.
- **Upscaling:** 2× upscaling increases pixel dimensions using Lanczos-4 interpolation; it does not fabricate details that were never captured by the camera sensor.

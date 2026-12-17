# PixelClean --- Technical Requirements Document (TRD)

## Architecture

Separate the React frontend, API, image-processing worker, database, and
private object storage. Keep provider secrets server-side. Use a real
model for features marketed as AI enhancement.

## Proposed stack

-   Frontend: React + Vite; TypeScript recommended.
-   API: Python + FastAPI, versioned under `/api/v1`.
-   Processing: Python worker with Pillow and/or libvips.
-   RAW support: compatible decoder such as rawpy/libraw only after
    format-specific tests.
-   Database: PostgreSQL if user accounts, history, or durable job
    records are needed.
-   Queue: Redis-backed queue for long-running work if required.
-   Storage: private object storage with short-lived signed downloads.
-   Hosting: static frontend plus backend/worker hosting appropriate for
    CPU/GPU needs.

## Pipeline

1.  Validate extension, MIME, magic bytes, size, dimensions, and pixel
    count.
2.  Decode in a constrained worker.
3.  Inspect supported metadata.
4.  Normalize orientation/color carefully while retaining the original.
5.  Run the selected model or explicitly labeled basic adjustments.
6.  Validate dimensions and encoding.
7.  If requested, perform format-aware metadata cleaning.
8.  Reopen and verify the output.
9.  Store output and a processing report.
10. Apply retention/deletion policy.

## AI provider interface

Create an adapter with `enhance(input_asset, preset, options)`, optional
cost estimation, and health check. Document provider input limits, model
version, cost, latency, licensing, and retention. If no provider is
configured, disable AI enhancement or label available filters as basic
adjustments.

## Metadata

Inspect only fields supported by chosen libraries: common EXIF, IPTC,
XMP, GPS, orientation, timestamps, and format-specific metadata. Use
format-aware rewrite/re-encoding and verify results. Do not promise
universal removal of credentials or invisible watermarks. Visible logo
removal is separate.

## Proposed API

-   `POST /api/v1/assets` --- upload/validate.
-   `GET /api/v1/assets/{asset_id}` --- status and safe metadata
    summary.
-   `POST /api/v1/jobs/enhance` --- create enhancement job.
-   `GET /api/v1/jobs/{job_id}` --- job status.
-   `POST /api/v1/exports` --- create export.
-   `GET /api/v1/exports/{export_id}` --- export status.
-   `GET /api/v1/exports/{export_id}/download` --- authorized download.
-   `DELETE /api/v1/assets/{asset_id}` --- delete asset and derivatives.
-   `GET /api/v1/health` --- health check.

## Security and privacy

Validate actual file signatures; enforce size/pixel limits, timeouts,
rate limits, and worker resource limits. Store objects privately with
randomized keys. Authorize every asset/job/export access. Never trust
owner IDs from the browser. Do not log images, secrets, signed URLs, or
unnecessary EXIF. Use HTTPS in production and disclose
provider/retention behavior.

## Tests and observability

Test corrupt/decompression-bomb images, provider timeouts, metadata
fixtures, exports, authorization, and deletion. Log job transitions,
durations, model versions, error categories, and resource usage without
logging photo content.

# PixelClean --- Backend Schema

## Scope

This is a proposed schema. For an anonymous, stateless MVP, reduce
database requirements instead of adding unnecessary accounts and
history.

## Relationships

`users` 1→many `assets`; `assets` 1→many `enhancement_jobs`; jobs may
produce `exports`. Private storage holds original and derived files.
`audit_events` records security-relevant operations without storing
image contents.

## Tables

### users

-   `id UUID PK`
-   `email TEXT NULL` --- only if account auth is enabled
-   `auth_provider TEXT NULL`
-   `role TEXT` --- validated `user` or `admin`
-   `created_at TIMESTAMPTZ`
-   `deleted_at TIMESTAMPTZ NULL`

### assets

-   `id UUID PK`
-   `owner_user_id UUID NULL FK`
-   `session_token_hash TEXT NULL` --- never store raw bearer token
-   `original_storage_key TEXT`
-   `original_filename TEXT` --- sanitized for display; never used as
    storage key
-   `detected_mime_type TEXT`
-   `file_size_bytes BIGINT`
-   `width INT NULL`, `height INT NULL`
-   `metadata_summary JSONB` --- minimized allowlisted fields
-   `status TEXT` --- uploaded/validated/failed/deleting/deleted
-   `created_at TIMESTAMPTZ`, `expires_at TIMESTAMPTZ NULL`,
    `deleted_at TIMESTAMPTZ NULL`

### enhancement_jobs

-   `id UUID PK`
-   `asset_id UUID FK`
-   `owner_user_id UUID NULL FK`
-   `provider_name TEXT`, `model_version TEXT NULL`
-   `preset TEXT` --- natural/professional/detail_recovery
-   `options JSONB` --- validated allowlisted options
-   `status TEXT` --- queued/running/succeeded/failed/cancelled
-   `progress_percent SMALLINT`
-   `output_storage_key TEXT NULL`
-   `error_code TEXT NULL`, `error_message TEXT NULL`
-   `started_at TIMESTAMPTZ NULL`, `completed_at TIMESTAMPTZ NULL`,
    `created_at TIMESTAMPTZ`

### exports

-   `id UUID PK`
-   `asset_id UUID FK`
-   `enhancement_job_id UUID NULL FK`
-   `format TEXT` --- jpeg/png/webp
-   `width INT`, `height INT`, `quality SMALLINT NULL`
-   `metadata_policy TEXT` --- preserve/clean_supported
-   `storage_key TEXT`
-   `verification_report JSONB`
-   `status TEXT` --- queued/running/succeeded/failed
-   `created_at TIMESTAMPTZ`, `expires_at TIMESTAMPTZ NULL`

### audit_events

-   `id UUID PK`
-   `actor_user_id UUID NULL FK`
-   `action TEXT`, `target_type TEXT`, `target_id UUID NULL`
-   `request_id TEXT NULL`, `created_at TIMESTAMPTZ`
-   `details JSONB` --- minimal allowlisted operational details

## State rules

Jobs transition `queued → running → succeeded|failed|cancelled`; exports
transition `queued → running → succeeded|failed`. A job/export is
successful only after its output has been validated. Retry should create
a new job or use a documented retry counter.

## Authorization and storage

Authorize every asset/job/export request against owner or an unguessable
short-lived anonymous session token. Never trust browser-supplied owner
IDs or expose storage keys. Use private buckets, randomized object keys,
short-lived signed URLs, and lifecycle cleanup.

## Example metadata report

``` json
{
  "detected_fields": ["ImageWidth", "Orientation", "DateTimeOriginal"],
  "gps_present": false,
  "cleaning_requested": true,
  "cleaning_method": "format_aware_reencode",
  "verification": "checked_supported_metadata_fields",
  "limitations": ["Unsupported credentials or containers may not be detected or removed."]
}
```

Illustrative schema only; field detection varies by format and parser.

## Indexes and data minimization

Index owner IDs, expiration dates, job status, and asset references. Do
not store image bytes in PostgreSQL. Avoid full EXIF blobs unless
justified. Document retention, backups, provider retention, and deletion
limits.

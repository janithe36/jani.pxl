# PixelClean --- Implementation Plan

## Phase 0: Confirm scope

Choose supported formats, real enhancement provider/model, account
requirements, file and pixel limits, retention period, hosting, and
CPU/GPU needs. Verify model licensing, price, latency, input limits, and
privacy terms. Do not advertise AI enhancement until a real model is
configured.

## Phase 1: Foundation

Set up frontend/backend, configuration, safe secret handling, linting,
typing, tests, health checks, and structured logs. Provide environment
examples without real credentials. Ensure a new developer can run the
app from the README.

## Phase 2: Upload and validation

Implement upload UI/API; validate file signature, MIME, size,
dimensions, and pixel count. Decode supported formats, create a preview,
inspect allowlisted metadata, and store originals privately. Test
invalid and oversized fixtures.

## Phase 3: Enhancement

Create a provider adapter. Integrate the selected real model. Implement
Natural, Professional, and Detail Recovery based on actual capabilities.
Add background jobs, status polling, timeouts, retries, and output
validation. Keep basic filters separate and labeled accurately. Review
output for halos, unnatural textures, color shifts, and unwanted content
changes.

## Phase 4: Compare and export

Implement before/after comparison, JPEG/PNG/WebP, dimensions, quality,
social aspect ratios, and crop preview. Re-encode with format-aware
libraries and reopen/validate each export.

## Phase 5: Metadata cleaning

Document supported metadata formats/fields. Add explicit clean-on-export
option, use format-aware rewriting/re-encoding, and verify with known
fixtures and a second parser where feasible. Explain C2PA/JUMBF and
invisible watermark limitations. Keep visible logo repair separate.

## Phase 6: UI and accessibility

Apply design tokens and responsive layout. Add keyboard navigation,
focus states, screen-reader status, reduced-motion support, mobile
preview optimization, and loading/empty/error/retry states.

## Phase 7: Security and privacy

Test authorization, cross-user access, deletion, and expired links. Add
rate limits, timeouts, worker limits, dependency checks, and secret
scanning. Review logs and ensure the privacy notice matches actual
retention and provider behavior.

## Phase 8: Deployment

Deploy frontend, API, worker, queue, database, and private storage.
Configure TLS, environment variables, CORS, health checks, alerts, smoke
tests, and rollback notes.

## Test checklist

-   JPEG, PNG, WebP happy paths.
-   Invalid extension, mismatched signature, corrupt file, oversized
    file, excessive pixel count.
-   EXIF orientation and color-profile handling.
-   Known EXIF/GPS/XMP metadata fixtures and clean-export verification.
-   Unsupported metadata credential cases report limitations.
-   Provider success, timeout, rate limit, and server error.
-   Export format/dimensions/quality/crop correctness.
-   Unauthorized resource access is denied.
-   Expired links and deleted assets cannot be downloaded.
-   Mobile layout, keyboard access, reduced motion.
-   No false AI claims for basic filters; no guarantee of 8K detail
    recovery.

## Recommended build order

1.  PRD and technical decisions
2.  Repository foundation
3.  Upload and validation
4.  Real enhancement provider
5.  Compare and export
6.  Metadata cleaning and verification
7.  UI polish and accessibility
8.  Security review and testing
9.  Deployment and monitoring

## Instruction for the AI coding agent

Read all six documents before editing code. Follow their decisions and
terminology. If a detail is missing, propose the smallest safe
assumption and document it. Do not invent credentials, claim
unimplemented features, or silently replace AI processing with browser
filters. Work in small phases, run tests after each phase, and report
changed files, tests, and known limitations.

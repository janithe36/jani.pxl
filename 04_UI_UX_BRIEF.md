# PixelClean --- UI/UX Design Brief

## Visual direction

A polished, calm photography workspace---not a flashy AI demo. Use a
dark-first charcoal theme, near-white text, muted secondary text, one
restrained accent, readable sans-serif typography (Inter or similar),
moderate rounded corners, consistent spacing, and subtle motion. Provide
a light theme later if useful.

## Desktop layout

-   Header: PixelClean, current task, privacy/help.
-   Main: large image preview and before/after comparison.
-   Side panel: preset cards and advanced controls.
-   Export panel: format, dimensions, quality, and metadata option.

## Mobile layout

Single column, large preview, touch-friendly controls, horizontal preset
row, advanced controls collapsed initially, and a sticky primary action
that does not cover image content.

## Components

Upload dropzone; file summary; preset cards; labeled sliders with values
and reset actions; accessible comparison slider; processing status;
metadata report; export settings; inline errors and retry; deletion
confirmation.

## Copy rules

-   "Enhance photo" only when a real model is active.
-   "Adjust photo" for basic filters.
-   "Clean supported metadata" instead of "remove all traces."
-   "No supported metadata detected" instead of "no metadata exists."
-   "Upscaling increases dimensions; it cannot guarantee details that
    were not captured."
-   "Visible logo/object repair changes image pixels and is separate
    from metadata cleaning."

## Accessibility

Aim for WCAG AA contrast. Use semantic labels and headings, keyboard
focus rings, keyboard controls for comparison/sliders, screen-reader
status announcements, meaningful errors, and reduced-motion support.
Never communicate state by color alone.

## Performance and responsive behavior

Use thumbnails for UI previews while preserving the full-resolution
source for processing. Avoid unnecessary full-resolution decoding on
mobile, show progress, and keep the interface responsive during long
tasks.

## Visual acceptance checklist

The photo remains the focus; comparison is easy; active preset/settings
are clear; export and metadata choices are understandable; errors are
actionable; unavailable capabilities are not represented as working
features.

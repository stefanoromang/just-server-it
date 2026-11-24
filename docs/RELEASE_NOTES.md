# JUST SERVER SERVICE 0.2.0 — 24 November 2026

## Interface

- Distinct Files, Connections, Bookmarks and Transfers sections, instead of navigation that only scrolled the same page.
- Compact, legible two-pane workspace; explicit Upload/Download labels, clearer selection/status controls, responsive cards and accessible focus states.
- Search storage providers, show/hide password fields and keep unsaved per-provider form drafts in memory until close/save.
- Settings and Help use direct labels and explain the actual workflow and feature limits.

## Ten features

1. Separate back/forward folder histories.
2. Persistent local/remote folder bookmarks.
3. Current-folder file-type filters.
4. Per-pane sorting with ascending/descending order.
5. Invert selection and selected-byte summary.
6. Pre-copy review with same-name and symbolic-link skips.
7. Retry all failed transfers.
8. Credential-free JSON session activity export (filenames remain included).
9. Rename saved connections, preserving IDs and credentials.
10. Escaped, bounded, read-only UTF-8 text previews.

## Logic and safety

- Determine source type/size from a backend listing, not renderer-supplied metadata; recheck queued items before a copy.
- A cancelled transfer remains owned while asynchronous preparation or its process is active; retry/clear cannot race that cleanup.
- Block file mutations, connection removal and close while preparation or active copy work is outstanding.
- Serialize account writes/renames/removal to prevent stale saves resurrecting an account.
- Collect subprocess output as bytes, preserving multibyte UTF-8 boundaries and enforcing response bounds.
- Read previews with no-follow/nonblocking regular-file checks; reject binary, malformed text and unsupported extensions.
- Update mounted-drive UI when its child process exits. Actual FUSE mounts remain unverified.
- Clear hidden selections after filtering and keep keyboard focus after row updates.
- Changing SSH address or OAuth fields invalidates the corresponding in-progress verification/authorization state.

## Publishing and installation

Published on `feature/just-server-service-0.2.0` in `stefanoromang/just-server-it`, not merged into main. The older working folder, its uncommitted edits and update channel are not modified. This branch is the independent JUST SERVER SERVICE product; it intentionally does not inherit JUST SERVER IT's updater, signing key or distribution workflow.

Same JUST SERVER SERVICE bundle/storage identity as 0.1.0. Apple Silicon package installs for the current user under `~/Applications`; it is ad-hoc signed, not notarized. No automatic update system was introduced.

## Known limits

No promise of perfection or full Cyberduck/Mountain Duck parity. Real-account OAuth/cloud services, FTPS, SMB, Windows/Linux packages, native smart sync and FUSE mount/recovery behavior are not certified. Reports/history are session-only; retry is a fresh copy attempt, not guaranteed byte-offset resume. Conflict checks are not transactional against other applications.

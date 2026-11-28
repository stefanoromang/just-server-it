# Just Server It — Aurora 0.3.2 · the story behind it

- Replace the playful creator story with a more inspirational, proactive, professional three-step narrative: Reclaim your focus → Move with confidence → Build on your terms.
- Add the exact heading “The story behind it” and subtitle “Why Stefano Roman Gunness built Just Server It, in 3 steps.” in the app and README.
- Add a clear “Connect your storage” action after the in-app story. No fabricated quotes, personal anecdotes or guaranteed outcomes.
- Keep app and README paragraphs aligned with a browser assertion; verify the action opens the existing connection dialog and the section fits at desktop, tablet and phone widths.
- Store the new screenshot separately as `docs/screenshots/creator-story-0.3.2.png`; preserve the previous published gallery.
- Build into `release/0.3.2/` without overwriting the previous finished package. No changes to transfer, credential or account-storage logic.

---

# Previous: Just Server It — Aurora 0.3.1 · review safety fixes

- Prevent stale file rows from targeting a newly selected folder while listing is in flight. File actions and drags retain their source listing location.
- Bind external drops to the original destination before asynchronous preparation. Transfer review names the connection and root/path rather than showing an ambiguous `/` alone.
- Display HTML-like folder names as text throughout the path/review interface.
- Keep both comparison/differences panes synchronized after either listing succeeds or fails, with invisible selections removed.
- Add eight adversarial UI regressions and run all four browser suites in GitHub CI alongside existing backend and macOS packaging jobs. New `npm run test:ui` owns its preview-server lifecycle.

See [0.3.1 verification](VERIFICATION-0.3.1.md) for precise test coverage and limits. Existing installed-app data identity and encryption are unchanged; no security prompt bypass was introduced.

---

# Previous: Just Server It — Aurora 0.3.0 · 27 November 2026

The supplied server/cloud JPEG is now the actual brand asset: cropped/masked PNG logo, 1024px artwork and native `.icns`. No substitute image was generated. The original is retained in `assets/brand/original.jpeg`.

The app gains a coordinated Aurora navy/cyan/violet/amber palette, with six color themes, both appearances, accessible controls and a playful in-app creator story. The visible brand is **Just Server It**; existing `JUST SERVER SERVICE` bundle/storage/Keychain identity is intentionally preserved.

## Twenty additions

1. Searchable quick-actions palette (⌘/Ctrl K).
2. Advanced filename search (`ext:`, `min:`, `max:`, exclusions, combined terms).
3. Local/remote/both search scope.
4. Differences-only current-folder view (names/types/sizes, not hashes).
5. Wildcard pattern selection (`*`, `?`) without regex execution.
6. Clear selection per pane.
7. Home/Documents/Downloads/Desktop quick places.
8. Copy folder/file paths through the native clipboard.
9. Main-view hidden-file toggle.
10. Persistent pinned connections.
11. Saved-connection search.
12. Explicit connection-access test with listing count/latency.
13. Disconnect the browser without removing credentials or killing copies/mounts.
14. Bookmark search.
15. Bookmark rename.
16. Filename-filtered transfer list and Failed tab.
17. Cancel all waiting jobs without interrupting a running copy.
18. Prioritize a waiting job.
19. Engine-based remaining-time estimates when possible.
20. Reading toolkit: persistent density/larger text plus preview wrapping, line numbers and copy.

Repository: new screenshot gallery, reproducible capture script, brand rebuild script, feature tests and a fun three-step explanation of the product’s purpose. The creator copy does not invent real-life anecdotes or quotes.

## Delivery boundaries

- 0.3.0 packages to `release/0.3.0/`; older builds/installed app are not overwritten by packaging.
- New clipboard operation validates bounded text and never executes it. Preview line numbers are rendered with escaped content.
- Queue priority/cancel operate only on waiting jobs. Search remains current-folder, not recursive.
- No new cloud AI, telemetry, automatic updater, signing key or driver installation.
- Screenshots use labeled sample data. Live cloud OAuth/accounts, FTPS/SMB, FUSE recovery, Windows/Linux packaging and Apple notarization remain unverified.

---

# Previous: JUST SERVER SERVICE 0.2.0 — 24 November 2026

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

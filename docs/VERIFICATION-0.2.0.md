# Verification — 0.2.0

Environment: this user's macOS Apple Silicon host, Node.js 26.12.1. All new checks use isolated scratch accounts/files, not production credentials.

## Observed so far

- Unit/integration suite: **30 passed, 0 failed**, including authenticated loopback FTP, SFTP, WebDAV and S3, with remote text-preview assertions added and a FIFO-preview nonblocking test.
- Desktop checks: passed real copies both ways, conflict rejection, rename/delete/cancel, queue mutation protection, read-only text preview, native JSON report export, bookmark save/reopen, connection rename, retry-failed recovery and encrypted-account/appearance/bookmark persistence across restart.
- Browser regression: passed drag + review + copy, file operations, filtering, comparison, appearance, 10 theme/mode contrast combinations, five responsive widths (375–1440px), modal keyboard dismissal and no renderer exceptions.
- Feature-browser checks: passed navigation history, bookmarks/reload persistence, type filter, independent reversible sorting, selection totals, conflict review, copy confirmation, report download, connection rename, preview and provider draft retention. Retry recovery is checked in the real desktop, not inferred from the demo.
- Production dependency audit: **0 reported vulnerabilities**. This is not a complete security audit; development build dependencies may have deprecated transitive packages.
- `git diff --check` found only an extra blank line at EOF in the verbatim upstream rclone `COPYING`; the license text was deliberately left unmodified.
- Manual screenshot review: Files workspace inspected from controlled test/sample data. Test images will be removed after completion.

The extended responsive feature test initially failed at 375px because hidden sidebar text removed its accessible name. Added explicit names to sidebar controls and reran successfully across Connections, Bookmarks and Transfers at 375/768/1440px. This was a real defect caught and fixed, not an ignored test failure.

Apple Silicon packaging and ad-hoc signature verification passed. Installed final package at `~/Applications/JUST SERVER SERVICE.app`; version/bundle ID and packaged app archive were checked against the final build. The user explicitly confirmed the installed workspace is visible.

The package was built and its ad-hoc code signature verified. Initial packaged automation launches stalled waiting inside macOS `SecItemCopyMatching` / Keychain decryption (confirmed using a native stack sample); these were not counted as passing. The user approved Keychain access and a fresh isolated run was started. No Keychain entry was changed or deleted, no password was requested in chat and no encryption fallback was added.

The transient build-path launch still waited for Keychain authorization. Stopped only owned isolated test processes, then installed and opened the stable user-level app. Its workspace was confirmed visible by the user. Isolated automation targeting the installed path also remained authorization-blocked; stopped that test without touching the user's normal app instance. **Packaged automated file-operation and 0.1.0 → 0.2.0 vault-compatibility tests are incomplete**, not passing. Source desktop encrypted persistence and the user's installed-startup confirmation remain separate observed facts.

Old 0.1.0 package remains under `release/mac-arm64/`; the original JUST SERVER IT working tree and remote main branch are untouched. The installed app archive exactly matches the final 0.2.0 build and passes `codesign --verify --deep --strict`. Only user-level installation was performed; no administrator privileges or system drivers were installed. Closed owned automation and dev-server processes, removed inactive scratch directories, diagnostic samples, test screenshots and build logs. The user's normal installed app was left open.

## Repository delivery

- Pushed `feature/just-server-service-0.2.0` to https://github.com/stefanoromang/just-server-it.
- Review: https://github.com/stefanoromang/just-server-it/pull/1 (not merged).
- A macOS verification workflow is included; no hosted CI result was available at delivery, so local results are not presented as GitHub Actions success.

## Not certified

Live production accounts/OAuth, real FTPS/SMB, filesystem mounting/offline recovery, huge object stores, Windows/Linux UI, Apple Developer signing or notarization. The mount-status notification fix was not a real mount test. Local path and rename checks cannot provide cross-process transactional isolation.

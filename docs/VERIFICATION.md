# Seven build-and-check passes

The requested seven passes were implemented as seven distinct feature additions with checks. Failing checks were corrected and rerun; they were not counted as successful results. This is evidence for the tested scope, not proof the app is perfect.

| Pass | Added feature | Checks / outcome |
|---|---|---|
| 1 | 14 service definitions, actual desktop shell, validated connection form and two-pane browsing | Required fields, port range, URL credentials, protocol rejection, traversal and filename tests. Production frontend build passed. |
| 2 | OS-protected saved-account vault and startup account selection | Vault plaintext exclusion, session-account exclusion, restart, serialized writes, insecure Linux backend refusal and corrupt-file preservation. Actual Electron restart with secure saved account passed on this Mac. |
| 3 | Real upload/download queue, recursive/empty directories, cancel, retry and queue pause | Actual bundled-rclone file copies both ways, original preservation, conflict rejection, retry, pause/cancel/resume, symlink boundary. A test caught `copyto --immutable` overwriting; explicit conflict detection and `--ignore-existing` fixed the tested case. |
| 4 | Cyberduck `.duck`/`.cyberduckprofile` settings import | XML parsed with maintained plist parser; supported host/username/port/root mapping, S3 endpoint/region mapping, password/script exclusion, unsupported protocol and entity/traversal rejection passed. Native picker path is implemented but not automated end to end. |
| 5 | Folder comparison plus real protocol regression coverage | Missing/name/type/size comparisons passed. Authenticated local FTP, SFTP, WebDAV and S3-compatible list/upload/download tests passed. Empty/untrusted SSH known-host file is rejected. These loopback fixtures are not independent third-party provider certification. |
| 6 | Light/dark themes, grid/list view, keyboard shortcuts, responsive layout and drag-and-drop polish | Visible Chrome automation exercised actual drag gesture and destination update, search, comparison, 14 service choices, preview secret-entry prevention, dialog dismissal, grid/list, themes and 1440/1024/768/390 widths with no horizontal overflow. No renderer exceptions. Real desktop form/list/upload/download/new folder also passed. |
| 7 | Encrypted persistent OAuth engine config, token refresh retention and release packaging | Actual rclone read/rewrote encrypted config; refreshed test token survived a new engine object without plaintext token appearing on disk. Production bundle reduced from ~636 KB JS to ~64 KB (about 19 KB gzip) by importing only used icons. Packaged Mac app smoke check recorded below. |

## Initial seven-pass checks

- `npm test`: **17 tests passed**, including real protocol fixtures, encryption and validation.
- `npm run test:desktop`: **7 reported checks passed** on the actual Electron application, including secure saved-account restart.
- `npm run test:browser`: **4 reported check groups passed**, including drag-and-drop and responsive/theme checks.
- `npm run build`: production build passed.
- `npm run dist:mac`: Apple Silicon `.app` built. The complete seven-check desktop workflow was then rerun using the **packaged executable**, including bundled-engine list/upload/download, folder creation and encrypted account restart; all passed. The app is unsigned, not notarized, and currently uses Electron's default application icon.
- `npm audit --omit=dev`: **0 vulnerabilities** in runtime dependencies at the time checked.
- Development/build tooling audit reports **6 moderate findings** in electron-builder's minimatch dependency chain. No forced major-version override was applied; resolve/re-audit before release distribution.

## Not verified / not implemented

- Live Google, Dropbox, OneDrive, Azure, B2, Swift, R2, Wasabi or SMB accounts; real AWS S3 rather than an S3-compatible fixture.
- OAuth provider consent/browser callback against a real account. Refresh persistence was tested with synthetic token values and actual rclone encrypted config operations.
- OS drive mounting, FUSE drivers, filesystem overlays, offline writes and interrupted mount recovery.
- Windows or Debian runtime operation, platform-signed installers, notarization, Intel Mac runtime behavior. Packaging for each platform was subsequently verified by native CI (below).
- Independent accessibility audit, very large directory performance, hostile-network soak testing, long transfers or cloud concurrency races.
- Native smart-sync parity, Cryptomator, sharing/version-history/locking, interactive SSH terminal, remote-to-remote transfers, destructive synchronization or persisted transfer queue.

Screenshots in this folder show the browser sample workspace and the real desktop test workspace. Test credentials/data were synthetic and removed with their scratch directories.

## Publication and per-user updater addition

Following the seven requested passes, added a public GitHub repository, native-OS release jobs, per-user Windows NSIS/macOS ZIP/Linux AppImage packaging, Monday/Thursday scheduled update checks, a pinned Ed25519 verification key, signed asset manifest, streamed SHA-256 verification, and safe-quit replacement without elevation. The private signing key is encrypted locally and provisioned into GitHub Actions secrets; only the public key is committed.

Additional policy tests verify scheduling/catch-up slots, strict version ordering and no downgrade, signature tampering rejection, asset-name/hash/size/platform validation, per-user path boundaries and Windows no-elevation packaging settings. End-to-end replacement of a released older version is a separate verification requirement; unit tests alone do not prove platform installer behavior.

After this addition, `npm test` covers **24 tests**, and browser/desktop regressions were rerun. A streaming-download regression verifies signed size/hash enforcement, rejection of corrupt bytes, temporary-file cleanup and preservation of a previously valid download. The actual signing script also has an integration regression for all three platform artifacts and Linux AppImage architecture-name normalization.

Native CI run `43366566234` passed tests and produced Windows x64, Mac arm64, Mac x64 and Linux x64 artifacts. Its publish guard correctly rejected an unexpected `x86_64` AppImage filename. The signing script was corrected to normalize that builder-specific spelling to the update protocol's `x64`, without weakening signature verification or replacing the already-built binaries. A first run using the retired `macos-14` runner was cancelled before execution; the successful package jobs used `macos-latest`.

The downloaded **CI-built Mac arm64 v0.1.1 ZIP** was extracted to an isolated scratch directory and its actual packaged executable passed all seven desktop smoke checks: bundled engine startup, connection form/listing, actual upload, actual download, folder creation, OS-encrypted saved-account restart/reconnect, filtering/themes and no renderer exceptions. Scratch app and test data were removed afterward. Both Mac ZIP inventories contain their architecture-specific rclone, its license and manifest.

The four downloaded CI artifacts were signed using the OS-protected recovery key, and the resulting manifest was independently verified using the exact pinned public key shipped with the app. This authenticates release payloads; it is not Apple Developer ID or Windows Authenticode signing.

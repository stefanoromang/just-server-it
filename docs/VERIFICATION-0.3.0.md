# Aurora 0.3.0 verification

Observed checks on 27 November 2026, macOS Apple Silicon, Node.js 26.12.1. No production storage credentials used.

- Exact user-supplied JPEG located and copied into the project. Native `.icns`, 1024px PNG and UI logo derived without generative alteration. Outer checkerboard cropped; corners masked. Original retained.
- Backend/unit suite: **34 passed, 0 failed**, including loopback FTP/SFTP/WebDAV/S3 and new search/glob/queue tests. Wildcard matching uses a bounded, non-regex matcher; text preview rejects FIFOs/symlinks/binary data and remains size bounded.
- Browser regression and prior-feature checks passed after changes; six themes tested in light/dark mode with measured text/button contrast.
- Desktop regression passed after resolving a test locator collision introduced by the new copy-path accessible label. Native clipboard, real connection-root test, real file copies both directions, queue prioritize/cancel-waiting, retry recovery, rename/delete safeguards, native report export, preview and encrypted restart persistence all passed.
- New Aurora browser suite passed command palette, advanced scoped search, differences view, wildcard selection, clear selection, quick places, clipboard actions, hidden files, pins, access test, connection/bookmark search, bookmark rename, preview wrap/line numbers/copy, density/text persistence, disconnect and the three-step story.
- All five sections checked at 1480/768/375px with no horizontal page overflow. Both appearances and all six color themes checked for measured 4.5:1 text/button contrast. Reduced-motion policy retained; this is not a complete VoiceOver audit.
- Five screenshot files captured from the actual browser preview and visually inspected. They are intentionally retained deliverables under `docs/screenshots/`, not unused test images. Every capture shows the sample-data preview badge; no production credentials/files are exposed.
- `npm audit --omit=dev`: no reported production vulnerabilities.

One new browser test initially used a non-exact label that matched both a dialog heading and its textbox. Scoped it to the textbox and reran successfully. An earlier desktop locator collision was fixed by distinguishing “Copy local location” from the actual “Folder path” input. Neither failed run is treated as a pass.

Apple Silicon package built at `release/0.3.0/mac-arm64/JUST SERVER SERVICE.app`. Verified `CFBundleShortVersionString=0.3.0`, unchanged `com.collectiviq.justserverservice` identity, exact SHA-256 equality of the packaged native `.icns` with the supplied-artwork-derived source, and byte equality of packaged PNG logo/artwork. `codesign --verify --deep --strict` passed (ad-hoc only).

Packaged runtime/old-vault compatibility was **not rerun or certified**: 0.2.0 transient-package automation repeatedly waited in macOS Keychain and no protection is being bypassed. The source Electron tests cover actual backend/UI behavior; static packaged asset/signature checks are a separate result. No installed application was replaced or closed in this 0.3.0 task. Previous packages remain intact.

Repository destination remains the user-approved `feature/just-server-service-0.2.0` branch in `stefanoromang/just-server-it`, with open PR #1. No main-branch merge, tag, automatic release, other repository update, credential migration or OS driver installation is part of this task. Hosted CI status is not inferred from local test success.

Not certified: real production cloud OAuth/accounts, FTPS/SMB, actual FUSE mount/recovery, huge file listings, Windows/Linux packaging, Apple Developer signing/notarization. Earlier 0.2.0 packaged automation was blocked by macOS Keychain; no security bypass will be introduced for 0.3.0.

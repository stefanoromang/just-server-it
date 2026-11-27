# JUST SERVER SERVICE — Detailed user guide

An independent desktop workspace by **Stefano Roman Guness** for server and cloud file access. Built from the author's existing JUST SERVER IT foundation in a separate, self-contained folder. The original project, its releases and accounts are not modified.

**Development release 0.3.0.** This guide retains the earlier workflow documentation. See the root README for the new Aurora features. This is real desktop software with filesystem/network operations, not a complete Cyberduck or Mountain Duck replacement.

## What's new in 0.2.0

The sidebar now opens distinct **Files**, **Connections**, **Bookmarks**, and **Transfers** views. Typography and spacing are clearer, transfer arrows have explicit Upload/Download labels, connection services are searchable, and service forms remember temporary drafts when switching providers. Passwords in drafts stay in renderer memory only and are cleared on close/save.

Ten useful additions:

1. **Back/forward navigation** independently in both panes (up to 50 locations per pane/session).
2. **Folder bookmarks** for local and remote locations, remembered between launches (up to 100). Remote bookmarks retain a connection ID, not its credentials. Paths are stored in local app storage, not the encrypted account vault.
3. **File-type filters**: folders, documents, images, code/text and archives. Filtering applies to the current folder in both panes; it is not recursive search.
4. **Independent sorting** by name, size or modified date, with reversible order and folders kept first.
5. **Invert selection** plus selected-file byte totals. Folder contents are not recursively sized.
6. **Transfer review** before internal drag/drop, external file drops and Upload/Download. Existing case-insensitive names and symbolic links are shown as skipped. Backend checks run again before copying.
7. **Retry all failed transfers** from either transfer panel. A cancelled job cannot restart until its earlier process has settled.
8. **Export session activity** to JSON through a native save dialog. Reports include filenames, status, bytes and timestamps, but omit source/destination paths, hostnames, account IDs, credentials and raw errors. Filenames themselves may still be sensitive.
9. **Rename saved connections** without changing their identity, credentials or bookmarked folders.
10. **Read-only UTF-8 text/code previews** locally and remotely, limited to the first 64 KiB. Markup is escaped, never run; folders, binary/invalid-UTF-8 files and local symlinks are refused. Remote previews require a provider capable of ranged reads.

See [release notes](RELEASE_NOTES.md) and [current verification](VERIFICATION-0.3.0.md) for the changes, checks and limits.

## Open

On this Apple Silicon Mac, open the newly packaged **`release/0.3.0/mac-arm64/JUST SERVER SERVICE.app`**. Packaging does not replace an already installed app. No administrator privileges are required; older packages are retained.

Or run the source with Node.js 22+:

```sh
npm ci
npm run setup:engine
npm start
```

The project contains its own pinned rclone 1.73.0 engine and license. `setup:engine` retrieves a platform-specific build from the official distribution and checks that distribution's SHA-256 file. No system-wide engine is installed. Dependencies and assets resolve within this folder.

`npm run dev` starts a **sample-data browser preview** at http://127.0.0.1:5181. It cannot connect to servers or save real credentials. Use the desktop app for actual files.

## Use

1. Choose **New connection**. Fourteen connection types include SFTP, FTP/FTPS, WebDAV, S3, Google Drive, Dropbox, OneDrive, B2, Azure Blob, OpenStack Swift, Cloudflare R2, Wasabi, SMB and a local folder.
2. Enter service-specific credentials. For SFTP, verify the scanned fingerprint with the server owner before explicitly trusting it. Unknown or changed host keys do not silently connect.
3. **Test & connect** lists the server before saving. Saved accounts are available in the sidebar and startup chooser.
4. Choose a local folder on the right. Drag across panes or select files and use Upload/Download. Review the direction and conflicts, then click **Copy**. Transfers copy rather than move; existing top-level destination names are rejected again in the engine.
5. **Import a profile** accepts user-selected `.duck` and `.cyberduckprofile` XML. Only supported connection settings are imported, never passwords, scripts or OAuth tokens. Review all fields before connecting. The upstream catalog is not redistributed.

Also included: transfer queue and cancellation/retry, filtering, grid/list views, name/type/size comparison, folder creation, rename, confirmed permanent deletion, five color themes, light/dark appearance and keyboard shortcuts.

## Security and boundaries

- Separate bundle ID: `com.collectiviq.justserverservice`; separate data folder: `~/Library/Application Support/JUST SERVER SERVICE` on macOS. No existing JUST SERVER IT vault is read or migrated.
- Remembered credentials use Electron safeStorage (macOS Keychain, Windows DPAPI or supported Linux keyring). Insecure Linux plaintext fallback is rejected. Without secure storage, use session-only accounts.
- OAuth refresh state lives in encrypted per-account engine configs; the key is protected by the credential vault. A failed/corrupt vault is reported, never silently replaced.
- No analytics, developer login, relay, background daemon or automatic updater. This development product must not consume another product's release channel.
- SFTP is SSH file access, not a terminal. OneDrive requires a drive ID/type and some OAuth services may need your own registered OAuth client.
- The app can access files your user can access. OS encryption at rest does not defend against malware already running as your user.

## Drive mounting — experimental

**Mount as drive** uses `rclone mount`, not Mountain Duck's native Apple File Provider or Windows Cloud Files implementation. It requires separately installed **macFUSE** on macOS, **WinFsp** on Windows, or **FUSE3** on Linux. This project does not install a driver.

Select an empty directory, check that the volume appears, keep the app open and unmount safely before closing. The startup message confirms only process survival, not OS mount completion. Cached file contents are local plaintext, independent of credential encryption; pending writes/open files can exceed the 2 GB/24-hour read-cache target. Mounting, offline edits, reconnect recovery and platform overlays are not verified here.

Not implemented: native smart synchronization, always-offline selection, file locking, version history, Cryptomator vaults, expiring share links, external-editor round trips or background service operation.

## Transfer limits

Copies and renames perform conflict checks but are not cross-provider atomic transactions against other programs writing simultaneously. Cloud renames can be copy-then-delete and may be partial after interruption. Delete is permanent, recursive for folders, and **does not use the Trash**. Finish transfers and unmount before renaming/deleting.

Folder copies recurse; symlinks are skipped. Queue pause affects waiting jobs, not the active job. Cancellation can leave provider-specific partial uploads; retry does not promise byte-offset resume. Jobs/history are in memory and do not persist after quit. Large listings are not virtualized. Comparison checks sizes, not content hashes. Plain FTP and HTTP WebDAV do not encrypt credentials or data; prefer SFTP, FTPS or HTTPS.

## Checks and rebuild

```sh
npm test
npm run test:desktop
# In a second terminal with npm run dev running:
npm run test:browser
npm run test:features
npm run dist:mac
```

Tests use isolated scratch directories and remove them afterward. Protocol tests start authenticated loopback FTP, SFTP, WebDAV and S3-compatible servers. This is not certification of real cloud accounts. See `docs/VERIFICATION-0.2.0.md` for results of this build and `docs/RESEARCH.md` for the reference scope and REA evidence.

The macOS development build is locally ad-hoc signed, **not Apple Developer signed or notarized**. Windows/Linux source is retained from the cross-platform foundation but new packages are not produced or certified here.

## Files

- `src/`: desktop UI and clearly labeled browser demo.
- `desktop/`: isolated Electron main/preload, providers, transfers, vault and profile import.
- `engine/`: project-local transport executable, provenance manifest and license.
- `scripts/`: reproducible platform engine setup.
- `tests/`: boundary/security tests, real loopback protocols, desktop and browser checks.
- `docs/`: research, verification and REA Evidence.
- `release/0.3.0/mac-arm64/JUST SERVER SERVICE.app`: current packaged app after `dist:mac`.

Cyberduck and Mountain Duck are independent reference products by iterate GmbH. No affiliation, endorsement, copied interface/artwork or complete feature parity is claimed. See `THIRD_PARTY_NOTICES.md`.

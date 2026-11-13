# JUST SERVER IT

**Created by Stefano Roman Guness.** A private desktop file workspace: remote storage on the left, local files on the right.

This is a working **0.1.x development release**, not a finished Cyberduck/Mountain Duck replacement. It has real filesystem and network transfers, not just a UI mockup. No service credentials were available for production-cloud testing.

**Repository:** https://github.com/stefanoromang/just-server-it · **Downloads:** https://github.com/stefanoromang/just-server-it/releases

## Install for your user only

- **Windows:** the NSIS `.exe` installs under the current user's profile. `perMachine: false` and `allowElevation: false` prevent an administrator-level installation.
- **Mac:** extract the appropriate ZIP and put `JUST SERVER IT.app` in `~/Applications`, not `/Applications`. The optional `scripts/install-user.command` copies the app there and refuses to overwrite an existing installation. No sudo is used.
- **Debian/Linux:** use the AppImage in your home directory. `sh scripts/install-user-linux.sh /path/to/download.AppImage` installs it in `~/.local/opt/just-server-it` with a per-user desktop entry. A `.deb` is intentionally not supplied because conventional Debian package installation is machine-wide.

No background service, root daemon, administrator auto-start task or driver installer is created. Filesystem mounting still depends on separately installed macFUSE/WinFsp/FUSE3, which may itself require an administrator; ordinary browsing/transfers do not.

## Automatic updates — twice weekly

Installed builds check the official GitHub repository every **Monday and Thursday (UTC)** while open and catch up on launch for a missed slot. Nothing runs after the app closes. Preferences has **Check now** and, when ready, **Restart & update**.

Newer releases are downloaded automatically, validated against an **Ed25519-signed manifest** and each asset's SHA-256, then applied on the next safe quit/restart. Active transfers and mounted drives block replacement. The app never elevates privileges and refuses automatic updates from a system-level location. Move the Mac app into `~/Applications` or the Linux AppImage inside your home folder if needed.

The public verification key ships in `desktop/update-public-key.pem`. The private release key is stored only as the repository's `JSI_RELEASE_SIGNING_KEY` Actions secret, with an OS-encrypted recovery copy in the developer's app-data folder. It is **not** committed. Preserve that recovery file; losing the key breaks the update trust chain. Apple/Windows platform signing is separate and not configured in this development release.

Publish a new version by updating `package.json`, keeping the lockfile aligned, and pushing a matching `vX.Y.Z` tag. The native-OS workflow tests, builds Mac arm64/x64, Windows x64 and Linux x64, signs their manifest and publishes one release only after all build jobs succeed. A failed or unsigned pipeline does not publish a usable automatic update. The schedule looks for new **published app releases**; it does not remotely rebuild arbitrary source changes or update rclone independently.

## Open the app

On this Mac, open `release/mac-arm64/JUST SERVER IT.app` after packaging, or run:

```sh
npm start
```

To rebuild from a clean copy (Node.js 22+):

```sh
npm ci
npm run setup:engine
npm start
```

The engine installer downloads pinned rclone 1.73.0 from its official distribution, checks SHA-256 against that distribution's checksum file and installs it **inside this project**. It does not install anything system-wide. This is integrity checking from the same source, not independent signature verification. An internet connection is needed for setup, not for the UI.

`npm run dev` opens a **clearly labeled sample-data browser preview** at `http://127.0.0.1:5173`. It cannot connect to servers or save credentials. Use the desktop app for real work.

## Using it

1. Choose **New connection** and a service. Enter the host/IP and username, or service-specific credentials.
2. For SFTP, scan the fingerprint, verify it through a trusted channel with the server owner, then explicitly trust it. Unknown or changed host keys do not silently connect. `ssh-keyscan` from OpenSSH must be installed (normally available on macOS/Debian; optional OpenSSH Client on Windows).
3. Choose **Test & connect**. A connection must list successfully before it is saved.
4. Choose your local folder on the right. Drag files across or select checkboxes and use the center arrows. Transfers **copy**, never remove the source.
5. Saved accounts appear in the sidebar and a startup chooser. You can use a saved account or create a different one.

Use the **… actions button on any file or folder** in either pane (list or grid view) to **Rename** or **Delete** it. Rename rejects existing destination names. Delete requires confirmation and permanently removes the item, including a folder’s contents; it does not use the Trash. Changing a local symbolic link changes only the link, not its target. Finish transfers and unmount drives before renaming or deleting. Remote operations require write/delete permissions from the storage provider.

You can also filter, sort, compare folder names/types/sizes, switch grid/list views, create folders, inspect file details, show hidden files, reveal local files, change theme, pause the waiting queue, cancel/retry transfers, and import `.duck` / `.cyberduckprofile` XML settings.

### Protocols

| Service | Integration | Verification here |
|---|---|---|
| FTP | Username/password, optional explicit FTPS | Real authenticated FTP list/upload/download against a loopback test server; FTPS not exercised |
| SFTP / SSH | Password, private key, host fingerprint verification | Real authenticated list/upload/download and rejection of an untrusted key; key-auth flow not exercised |
| WebDAV | Username/password, HTTP(S) endpoint | Real authenticated list/upload/download against a loopback server |
| Amazon S3 / compatible | Access key, secret, region, endpoint, optional session token | S3-compatible loopback test; AWS itself not tested |
| Google Drive / Dropbox | Browser OAuth, optional own client registration | Encrypted token persistence tested; live authorization not tested |
| Microsoft OneDrive | Browser OAuth plus explicit drive ID/type | Encrypted token persistence tested; live authorization not tested |
| OpenStack Swift, Backblaze B2, Azure Blob | rclone-backed credential forms | Not tested with live accounts |
| Cloudflare R2, Wasabi | S3-compatible credential forms | Not tested against those vendors |
| SMB / Samba | Host, username, password, domain | Not tested against a real SMB server |
| Local folder | Real second filesystem root | Real desktop and engine transfer tests |

SFTP provides **file access over SSH**, not an interactive SSH terminal. Cloud services do not all have a meaningful fixed IP or a username/password login; their forms use the credentials their APIs require. OneDrive requires a drive ID from Microsoft Graph (`GET /me/drive`); automatic drive discovery is not implemented.

### Saved credentials

- Accounts are stored locally in `accounts.vault`, encrypted through Electron `safeStorage`: Keychain on macOS, DPAPI on Windows, and a supported Secret Service/KWallet backend on Linux.
- Linux's insecure `basic_text` fallback is rejected. If secure storage is unavailable, only session accounts are offered. There is no plaintext password fallback.
- OAuth refresh tokens are kept in per-account **encrypted rclone config files**, so refreshed tokens survive a new engine process. The random decryption key is protected by the account vault. Session-only OAuth config files are removed on normal exit; a crash may leave encrypted, inaccessible residue.
- Credentials go to the engine in its process environment or stdin, not general-purpose shell commands. Same-user privileged processes can still inspect process memory/environment: OS encryption is protection at rest, not a defense against malware running as you.
- Vault failures are shown explicitly; a corrupt or locked vault is never silently replaced.

Account data uses Electron's per-user app data folder (on macOS, normally `~/Library/Application Support/JUST SERVER IT`). The UI has no analytics, relay backend or developer account requirement. Cloud authorization and storage operations naturally contact their providers.

### Mount as drive — experimental

This invokes real `rclone mount` with a per-account VFS cache. It requires **macFUSE on macOS**, **WinFsp on Windows**, or **FUSE3 on Debian**, installed separately by the user. No system driver was installed during development. Select an empty directory and keep the app running while the volume is in use. The initial UI message confirms only that the process stayed alive, not that the OS has completed mounting.

The mount cache targets 2 GB and 24-hour eviction for cached reads; open files or pending writes can exceed those limits. Cached file contents are local plaintext protected by your OS file permissions/full-disk encryption, **not** by the credential vault. Do not delete the cache while uploads are pending. Always unmount safely before closing. Mounting, offline writes, reconnect recovery and platform filesystem integration have **not** been end-to-end verified here.

This is not Mountain Duck's native Apple File Provider/Windows Cloud Files integration. Selective “always offline”, Finder overlays, file locking, version history, Cryptomator vaults, native smart sync and automatic bidirectional sync are not implemented.

### Transfer safety and current limits

- Existing top-level destination names are rejected; `--ignore-existing` also prevents existing files being replaced during copying. rclone performs its normal integrity checks when a backend provides them. There is no cross-provider transactional or atomic no-clobber guarantee if another application writes the same destination concurrently.
- Renames also check for name conflicts (case-insensitively), but are not transactional against concurrent changes by other apps. Cloud renames may copy then delete; interrupted folder operations can be partial. Refresh before retrying after an error. Case-only renames require an intermediate name.
- Folder copies recurse and include empty folders when the backend supports them. Symlinks are skipped. Filename validation intentionally uses portable names; unusual Unix-only filenames may be rejected.
- Queue pause stops **waiting** jobs, not the current job. Cancel may leave backend-specific partial uploads. Retry starts a new transfer attempt; byte-offset resume is not promised.
- The queue and activity history are in memory and do not resume after quitting. The app warns before closing active work.
- One top-level job runs at a time, with up to four file workers inside folder copies. Large directory listings are not virtualized; avoid treating this alpha as a million-object browser.
- Comparison checks names, types and sizes only. “Same size” is not content verification. No destructive sync is exposed.
- Profile imports map supported connection settings only, never passwords/scripts; vendor-specific OAuth/property behavior is not emulated. No unlicensed third-party profile catalog is redistributed.

## Checks

```sh
npm test
npm run test:desktop
# With npm run dev running in another terminal:
npm run test:browser
npm audit --omit=dev
```

Tests create isolated scratch directories and remove them afterward. `test:desktop` launches the actual Electron app, copies real files, checks saved-account restart behavior and captures `docs/desktop.png`. `test:browser` automates the sample-data UI with visible Chrome. Tests use the host's platform-specific engine and scratch directory; protocol checks need OpenSSH. Manual UI verification was performed on macOS, not Windows or Linux.

See [the seven-pass verification record](docs/VERIFICATION.md) and [reference research](docs/RESEARCH.md). UI screenshots are in `docs/`.

## Package for macOS, Windows and Debian

```sh
npm run dist:mac
npm run dist:win
npm run dist:linux
```

Build each on its target operating system after `npm run setup:engine`. Outputs go into `release/`; Linux uses AppImage, Windows uses per-user NSIS, and macOS uses ZIP. `.github/workflows/build.yml` provides native-OS builds and a signed GitHub Release publication job for version tags. Release publication requires the repository's signing secret and all build jobs to pass.

Only the Apple Silicon macOS package was locally smoke-tested. Intel Mac, Windows and Linux builds run on native GitHub Actions hosts; passing packaging does not establish full UI/hardware certification. Apple signing/notarization and Authenticode are not configured. Do not advertise this as a platform-signed production release.

## Project layout

- `src/`: framework-free desktop UI, styles and explicitly labeled browser demo.
- `desktop/`: isolated Electron main/preload, providers, validation, credential vault, transfers, profile imports and encrypted OAuth configuration.
- `engine/`: platform-specific verified rclone executable, manifest and license.
- `scripts/setup-engine.mjs`: reproducible project-local engine acquisition.
- `tests/`: boundary, encryption, real protocol and UI checks.
- `rea-evidence.json`: complete REA observation used for reference research.

## Attribution

Independent application created by **Stefano Roman Guness**. Cyberduck and Mountain Duck are reference products by iterate GmbH; no affiliation or endorsement is claimed. Their code, artwork and proprietary implementation were not copied. Electron, rclone, Lucide, plist and TweetNaCl retain their own licenses; see `THIRD_PARTY_NOTICES.md` and the bundled rclone `COPYING`.

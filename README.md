<p align="center">
  <img src="assets/brand/app-icon.png" width="160" alt="Just Server It — a server connected to a glowing cloud" />
</p>

<h1 align="center">Just Server It</h1>
<p align="center"><strong>Your storage, in orbit. Your files, still yours.</strong><br>Servers. Clouds. Your computer. Finally on speaking terms.</p>
<p align="center">Aurora edition · <strong>0.3.2</strong> · Created by <strong>Stefano Roman Gunness</strong></p>

---

## Less “where did I put it?” More “there it is.”

Just Server It brings remote and local files into one two-pane desktop workspace. Connect your own storage, see both sides, review the trip, and copy. No relay account. No mysterious middleman. No need to give your folders a motivational speech.

The new **Aurora** look follows the supplied server-and-cloud artwork: midnight navy, cool cyan, a hint of violet, and warm amber. Clear labels do the heavy lifting; the glow just gets to look nice.

> **A real app, honestly labeled.** This is a development release with real file operations—not a promise of complete Cyberduck/Mountain Duck parity. The browser preview and screenshots use **sample data**, not connected production accounts.

**0.3.2 story update:** a more inspirational, professional three-step narrative in the app and README, with a clear invitation to connect your storage. The 0.3.1 safety fixes remain included: listing-bound file actions, original drop destinations, escaped paths and synchronized comparison panes. [Safety verification](docs/VERIFICATION-0.3.1.md) · [Story verification](docs/VERIFICATION-0.3.2.md). The workspace gallery retains the Aurora 0.3.0 captures; the creator-story image is a fresh 0.3.2 capture.

**Explore:** [What it does](#what-exactly-is-just-server-it) · [The story behind it](#the-story-behind-it) · [20 new features](#20-new-ways-to-get-out-of-your-own-way) · [Storage services](#bring-your-own-storage) · [Setup](#run-it) · [Privacy](#what-stays-on-your-computer) · [FAQ](#a-few-fair-questions)

## What exactly is Just Server It?

**Just Server It is a desktop file manager and transfer workspace for your own servers, cloud accounts, and local folders.** It combines a remote browser, local browser, connection manager, saved-folder shortcuts, text viewer, and transfer queue in one application. Electron supplies the desktop interface; a project-local rclone engine performs protocol operations.

Think of it as a friendly control room for files you already own—not another place you must upload everything before you can get started.

### Who is it for?

- **Developers and server owners** moving project files over SFTP or reviewing small configuration files without opening a terminal.
- **Designers and creative teams** copying assets between a workstation and shared storage, with both locations visible.
- **People with several storage accounts** who want named connections, pins, bookmarks, and one consistent set of controls.
- **Anyone who prefers a visual workflow**: select → review → copy, with progress and recoverable failures instead of command memorization.

It is **not a hosted storage service, interactive SSH terminal, backup scheduler, or automatic synchronization system**. “Server” in the name means connecting to storage; the app does not deploy or administer servers.

### The workspace, section by section

| Section | What you can actually do |
|---|---|
| **Files** | Browse local/remote folders, navigate back/forward, sort each pane, search/filter visible listings, compare names/types/sizes, create folders, inspect items, rename, confirm deletion, and review transfers. |
| **Connections** | Search saved accounts, pin favorites, test root-folder access, browse files, rename the connection label, or remove its stored credentials. |
| **Bookmarks** | Save and reopen up to 100 local/remote folder locations; search or rename shortcuts without changing the underlying folders. |
| **Transfers** | Follow this session’s queue, filter filenames/statuses, pause waiting work, cancel/retry jobs, prioritize a waiting copy, and export a limited activity report. |
| **Why we built it** | Read the three-step product story, with the same server-and-cloud artwork used by the app icon. |
| **Preferences & Help** | Choose six color themes, light/dark appearance, density, larger text, and hidden-file visibility; find shortcuts, security explanations, and workflow guidance. |

![Aurora dark workspace with remote and local file panes](docs/screenshots/workspace-dark.png)

## The story behind it

**Why Stefano Roman Gunness built Just Server It, in 3 steps.**

### 01 · Reclaim your focus
**Make room for what matters.**

Your best work starts with clarity. Just Server It was built around a simple idea: managing files across servers, clouds, and your computer should support your momentum, not interrupt it. Bring both sides into one workspace and give your next idea more of your attention.

### 02 · Move with confidence
**Turn complexity into a clear next step.**

Progress is easier when you can see the way forward. Browse side by side, choose your direction, and review each transfer before you copy. The goal is not to hide the details that matter. It is to make them understandable, so you can act with purpose.

### 03 · Build on your terms
**Keep control. Create what comes next.**

Modern tools should work around your choices. Connect the storage you use, keep saved credentials protected on your computer, and shape a workspace that fits the way you work. That is the purpose behind Stefano's vision for Just Server It: less friction between your ideas and your next step.

**Your next project deserves a clearer starting point.** Connect your own storage. Explore your files. [Take the next step with Just Server It](#run-it).

*Created by Stefano Roman Gunness. A statement of the product's purpose and direction, not an attributed quote or biographical account.*

![The updated in-app three-step creator story](docs/screenshots/creator-story-0.3.2.png)

## 20 new ways to get out of your own way

| # | New feature | The useful bit |
|---|---|---|
| 1 | **Quick-actions palette** | Open Files, Connections, Bookmarks, Transfers or Preferences with ⌘/Ctrl K. |
| 2 | **Advanced filename search** | Combine `ext:pdf min:1mb max:20mb -draft` with ordinary words. Current folder only. |
| 3 | **Search scope** | Filter both panes, just remote, or just local. |
| 4 | **Differences-only view** | Hide matching names/types/sizes. This is not a content-hash comparison. |
| 5 | **Pattern selection** | Select visible `*.pdf` or `project-??.txt` names without regex gymnastics. |
| 6 | **Clear selection** | Deselect a pane in one click—before an accidental copy adventure. |
| 7 | **Local quick places** | Jump to Home, Documents, Downloads and Desktop. |
| 8 | **Copy paths** | Copy a folder or file location through the native clipboard. Remote paths remain relative to the connection. |
| 9 | **Quick hidden-file toggle** | Reveal dotfiles from Files, without a Preferences detour. |
| 10 | **Pinned connections** | Put frequently used accounts first. Pins survive restart; no credentials are duplicated. |
| 11 | **Connection search** | Find saved accounts by name or service. |
| 12 | **Test access** | Run a real root listing and show item count, response time, or a useful failure. |
| 13 | **Disconnect browser view** | Clear the current remote browser without deleting the account or interrupting a running copy/mount. |
| 14 | **Searchable bookmarks** | Find saved locations by label or path. |
| 15 | **Rename bookmarks** | Better nicknames. Same folders. |
| 16 | **Transfer search + Failed view** | Find a filename or isolate jobs needing attention. |
| 17 | **Cancel waiting jobs** | Stop the waiting list while leaving the current copy alone. |
| 18 | **Queue priority** | Move a waiting transfer ahead of other waiting jobs. It never preempts the running copy. |
| 19 | **Time-remaining estimates** | Show an estimate only when the engine reports usable progress and speed. Not a guarantee. |
| 20 | **Reading toolkit** | Persistent compact/comfortable rows and larger text; text previews gain wrapping, line numbers and copy. |

Still aboard: transfer review, conflict protection, back/forward history, bookmarks, independent sorting, selection totals, encrypted saved credentials, activity export, profile import, grid/list view, and six color themes with light/dark modes.

<details>
<summary><strong>Show me more of the new look</strong></summary>

### Your own little server room
![Connections view with pin and access-test controls](docs/screenshots/connections.png)

### Bright ideas work in daylight, too
![Aurora light workspace](docs/screenshots/workspace-light.png)

### Less menu hunting
![Searchable quick-actions palette](docs/screenshots/quick-actions.png)

All images are actual UI captures from the clearly labeled sample-data preview. The original five-image gallery is preserved alongside the new versioned story screenshot. Rebuild a gallery with `npm run screenshots` while the preview server is running.

The capture script refuses to overwrite an existing gallery. For a new set, use `JSS_SCREENSHOT_DIR=docs/screenshots-next npm run screenshots` and review it before replacing published images.
</details>

## First file flight: three steps

1. **Connect.** Choose New connection, select a service, and test access. For SFTP, verify the host fingerprint with the server owner before trusting it.
2. **Choose both sides.** Remote storage lives on the left. Your computer lives on the right. Bookmarks and quick places save the hiking.
3. **Review, then copy.** Select files, choose Upload or Download, inspect conflicts, then confirm. Transfers copy; they do not remove the source.

**Supported connection forms:** SFTP/SSH, FTP/FTPS, WebDAV, Amazon S3/compatible, Google Drive, Dropbox, OneDrive, Backblaze B2, Azure Blob, OpenStack Swift, Cloudflare R2, Wasabi, SMB, and local folders. Some cloud services require browser OAuth or your own registration; OneDrive requires a drive ID. Forms are not proof that every production provider has been certified.

## Bring your own storage

No one-size-fits-all password box: each service asks for the details its API or protocol needs.

| Connection | Setup details | Verification boundary |
|---|---|---|
| **SFTP / SSH** | Host/IP, port, username; password or private key, optional key passphrase. Scan and independently verify the server’s SSH fingerprint before trusting it. | Authenticated loopback listing/copies/file operations exercised; production servers and every key-auth configuration are not certified. File access only—not a shell. |
| **FTP / FTPS** | Host, port, username/password; explicit TLS option for FTPS. | Plain FTP exercised against an authenticated loopback server. FTPS not exercised. Plain FTP exposes credentials/data on the network. |
| **WebDAV** | HTTP(S) endpoint and username/password; usable with compatible Nextcloud/ownCloud endpoints. | Authenticated loopback WebDAV exercised. Prefer HTTPS; provider-specific behavior is not universally certified. |
| **Amazon S3 / compatible** | Access key, secret, region, optional endpoint/session token, and bucket as the starting folder. | Authenticated S3-compatible loopback exercised, not a production AWS account. |
| **Cloudflare R2 / Wasabi** | Provider endpoint and access keys; provider-appropriate region defaults. | Forms and profile mapping implemented. Live vendor accounts not tested. |
| **Google Drive / Dropbox** | Browser authorization, optionally your own OAuth client registration. | Encrypted token persistence tested; live sign-in/consent not certified. |
| **Microsoft OneDrive** | Browser authorization plus an explicit drive ID and type (`personal`, `business`, or `documentLibrary`). | Drive discovery is not automated; live Graph/OAuth access not certified. |
| **Backblaze B2** | Application key ID/key and a starting bucket where appropriate. | Live account not tested. |
| **Azure Blob** | Storage account with account key or SAS URL. | Live account not tested. |
| **OpenStack Swift** | Authentication URL, username/key, project/tenant and domain details. | Live deployment not tested. |
| **SMB / Samba** | Host, username/password, optional domain, and starting share/path. | Real SMB host not tested. |
| **Local folder** | An absolute folder path or a folder chosen with the native picker. | Real filesystem operations exercised. Useful for external drives, mounted shares, or a safe first test. |

**Bringing a Cyberduck bookmark?** Import a user-selected `.duck` or `.cyberduckprofile` XML file. Supported settings populate a draft for review. Passwords, tokens, scripts, and vendor-specific properties are not imported; the upstream profile catalog is not redistributed. It is settings interoperability, not a cloned vendor implementation.

## Useful little recipes

### Find the final PDF, not its seventeen cousins

Enter `ext:pdf min:1mb max:20mb -draft` in the Files search. Add ordinary words to narrow the filename further. Choose **Local only**, **Remote only**, or **Both panes**. Sizes use decimal units (`1mb = 1,000,000 bytes`). Searches filter the loaded current folder; they do not recursively search a server or inspect file contents.

### Copy a batch without playing checkbox bingo

Choose **Select pattern**, enter `*.pdf` or `project-??.txt`, then review the selected count/bytes. Use Upload or Download and confirm the review. Pattern matching is case-insensitive and applies to visible names only. Folder totals exclude their recursive contents. **Clear** and **Invert selection** are there when the mouse gets ambitious.

### Recover from a failed transfer without guessing

Open Transfers → **Failed**, read the error, and fix the cause—permissions, destination-name conflict, connectivity, or credentials. Then retry one job or all failed jobs. Prioritizing only reorders waiting work; cancelling waiting jobs leaves the active copy alone. A retry is a fresh attempt, not a guarantee of partial-file continuation.

### Peek before you download

Open the item’s actions/details and choose **Preview text** for a supported text/code extension. The read-only viewer shows at most 64 KiB of UTF-8 text, with optional wrapping, line numbers and copy. HTML/code is displayed as text, never executed. Unsupported/binary files need another viewer; this is not an image/PDF/office-document renderer.

### Keep favorites nearby

Pin a connection to bring it to the top; bookmark frequently visited folders. Both survive restart on this computer. Removing a bookmark does not delete the folder. **Disconnect view** clears only the remote browser; it does not remove the saved account, cancel an existing copy, or unmount a drive.

### Shortcuts worth stealing from this page

| Shortcut | Action |
|---|---|
| **⌘ / Ctrl K** | Open the searchable quick-actions palette. |
| **⌘ / Ctrl F** | Focus filename search, returning to Files if needed. |
| **⌘ / Ctrl L** | Enter a folder path for the active pane. |
| **⌘ / Ctrl N** | Start a connection draft. |
| **⌘ / Ctrl R** | Refresh the listings. |
| **⌘ / Ctrl A** | Select visible entries in the focused pane when not editing text. |
| **Space** | Toggle a focused file row’s selection. |
| **Escape** | Close a dialog when no operation is blocking dismissal. |

## Run it

### Build from source

Use **Node.js 22+** and npm. macOS Apple Silicon is the locally packaged/tested target; backend source has cross-platform routes, but this edition does not supply certified Windows/Linux packages.

First clone the repository and check out the Aurora branch (the default branch remains the older product until the PR is explicitly merged):

```sh
git clone --branch feature/just-server-service-0.2.0 --single-branch https://github.com/stefanoromang/just-server-it.git
cd just-server-it
```

Then install and start:

```sh
npm ci
npm run setup:engine
npm start
```

The engine setup installs pinned rclone **inside the project**, not system-wide. It verifies against the official distribution’s checksum file; that is not independent signature verification.

```sh
npm run dev          # sample-data preview at http://127.0.0.1:5181
npm run dist:mac     # Apple Silicon app on this host, locally ad-hoc signed
```

Package: `release/0.3.2/mac-arm64/JUST SERVER SERVICE.app` on Apple Silicon. Open directly or install a new copy with `sh scripts/install-user.command`; the installer refuses to overwrite an existing app. Packaging never silently replaces an installed version. A local package path is not a promise that a downloadable GitHub Release exists.

### Before the first connection

1. Start with a **Local folder** connection and a few disposable files if you want to learn the controls safely.
2. Check that the transfer engine is ready. If missing, run `npm run setup:engine` inside the project.
3. Unlock/approve your system credential store when requested locally. If secure storage is unavailable, use session-only connections; never paste a system password into an issue or chat.
4. Verify SSH fingerprints through a trusted channel and prefer SFTP, FTPS or HTTPS to cleartext transports.

No administrator installation, root daemon, startup task or filesystem driver is created. Network access is needed to obtain dependencies/engine and to reach your chosen storage providers; the packaged UI does not require a developer-hosted service.

**Why the old executable name?** The visual brand now follows your “Just Server It” logo. The bundle ID, executable/storage name `JUST SERVER SERVICE`, and Keychain identity deliberately stay stable so branding does not strand saved accounts. The older JUST SERVER IT product has a separate vault; no automatic credential migration occurs.

## Your files deserve boring safety rules

- Saved credentials use OS-protected encryption. No plaintext fallback, analytics, relay, cloud AI, or developer account is introduced.
- Existing names are skipped in review and checked again by the backend. Other programs can still race those checks; transfers are not distributed transactions.
- **Delete is permanent and recursive for folders. It does not use Trash.** Confirm carefully.
- Queue pause stops waiting jobs, not the active copy. Cancel can leave partial provider uploads. Retry does not promise byte-offset resume.
- Bookmarks/pins/preferences live locally outside the encrypted vault. Activity reports include filenames, but omit account details, raw errors and folder paths.
- Preview text is escaped, never executed, and limited to 64 KiB. Local symlinks/binary/invalid UTF-8 files are refused.
- Drive mounting remains **experimental** and needs separately installed macFUSE/WinFsp/FUSE3. No drivers are installed by this project. Native smart sync, Cryptomator, file locking, version history and offline-write recovery are not implemented/certified.
- The macOS package is **ad-hoc signed, not Apple-notarized**. A changed build may ask for Keychain permission again. Never share that password in chat.

## What stays on your computer?

| Data | Where/how it is used | What to know |
|---|---|---|
| **Remembered accounts** | `accounts.vault` under Electron’s per-user data directory, protected by Electron `safeStorage` and your OS credential store. | macOS Keychain, Windows DPAPI, or a supported Linux keyring; insecure Linux `basic_text` is rejected. A corrupt/locked vault is reported, not silently replaced. |
| **OAuth refresh state** | Per-account encrypted rclone configuration; its decryption key is protected with account data. | Refreshed tokens persist across engine processes. Session-only encrypted files are cleaned on normal exit; crashes can leave inaccessible encrypted residue. |
| **Bookmarks, pins, appearance** | Local app browser storage. | These are **not** encrypted by the account vault; bookmark labels/paths may be sensitive. |
| **Transfer queue/history** | Memory for this running session. | No automatic queue resume or complete audit trail after quit. |
| **Exported activity report** | A JSON file at a location you explicitly choose. | Includes filenames, status, bytes and timestamps; excludes source/destination locations, host/account details and raw error bodies. Review before sharing. |
| **Preview/clipboard content** | Memory, or the OS clipboard when you explicitly copy. | Clipboard managers and other apps may read clipboard data. Preview limits do not turn a sensitive file into a safe public artifact. |
| **Experimental mount cache** | Local per-account cache used by `rclone mount`. | File contents are local plaintext, separate from credential encryption. Pending writes/open files can exceed the 2 GB/24-hour read-cache target. Never delete it while uploads are pending. |

The macOS application-data location is normally `~/Library/Application Support/JUST SERVER SERVICE`. The app does not read the separate older JUST SERVER IT vault. Storage actions and OAuth naturally contact the selected provider; **no analytics, relay backend, developer login, or cloud-AI processing is added**. Encryption at rest cannot protect against malware already running as your OS user.

## A few fair questions

<details>
<summary><strong>Is this a backup or sync tool?</strong></summary>

Not an automatic one. The app offers explicit copies and a name/type/size comparison. There is no scheduled backup, bidirectional sync, remote deletion mirroring, content-hash verification UI, or recovery guarantee. Keep independent backups of important data.
</details>

<details>
<summary><strong>Why did a same-name item get skipped?</strong></summary>

To avoid accidental replacement. Review treats case-insensitive destination-name matches as conflicts, and the backend checks again before a job runs. Rename the item or choose another destination. A different size is not permission to overwrite automatically. Other programs can still change files between checks.
</details>

<details>
<summary><strong>Can I mount storage in Finder or Explorer?</strong></summary>

There is an experimental rclone mount action, requiring a separately installed macFUSE/WinFsp/FUSE3 dependency. Choose an empty mount folder, keep the app running and unmount safely. Process startup is not proof that the OS mount completed. Native File Provider/Cloud Files integration, always-offline controls and reconnect/offline-write recovery are not certified.
</details>

<details>
<summary><strong>Why is my account session-only or asking for Keychain access?</strong></summary>

Secure storage is required to remember credentials. Unlock/approve the system store for the correct app locally. Rebuilt ad-hoc-signed apps may prompt again. If approval fails, do not delete the vault or weaken encryption to make the warning disappear; use session-only access and investigate the OS prompt. Packaged old-vault upgrade compatibility remains a documented verification gap.
</details>

<details>
<summary><strong>Can it browse millions of objects or every folder at once?</strong></summary>

That is not a certified use case. Listings are not virtualized, searches are current-folder only, and response limits can reject very large folders. Open a smaller prefix/subfolder. Folder copies are recursive, but their metadata/size summary is not a recursive inventory preview.
</details>

<details>
<summary><strong>Does it update itself or install background services?</strong></summary>

No. This edition does not inherit the older product’s updater/release signing channel. It does not install a driver or keep a daemon running after exit. Explicitly obtain/build a new version and preserve your existing app/data before replacement.
</details>

## Trust, but test

```sh
npm test
npm run test:desktop
npm run test:ui       # starts its own preview and runs all four browser suites
# With npm run dev running:
npm run test:browser
npm run test:features
npm run test:aurora
npm run test:regressions
npm run screenshots
```

See [0.3.1 verification](docs/VERIFICATION-0.3.1.md), [earlier Aurora verification](docs/VERIFICATION-0.3.0.md), [release notes](docs/RELEASE_NOTES.md), [detailed user guide](docs/USER_GUIDE.md), and [reference/REA research](docs/RESEARCH.md). Loopback protocol tests are not live-provider certification. No claims of perfection, full parity, or hosted CI success without an observed result.

### What has actually passed?

- **34 local automated unit/integration tests**, including authenticated loopback FTP, SFTP, WebDAV and S3-compatible operations.
- **Source Electron desktop workflows** using real temporary files: copies both ways, conflict protections, folder/file operations, encrypted account restart, native clipboard, report export, preview and queue controls.
- **Browser regression and feature suites** covering the original workflows and Aurora additions, six themes in light/dark mode, text/button contrast and responsive layouts.
- **Packaged macOS asset/signature checks**: source artwork equals bundled artwork, native icon matches, version/bundle identity verified, and ad-hoc signature verification passes.
- **GitHub-hosted macOS CI for Aurora commit `4cf5688`** passed dependency/engine setup, tests, production build, production dependency audit and macOS packaging. [Push run](https://github.com/stefanoromang/just-server-it/actions/runs/46085205586) · [PR run](https://github.com/stefanoromang/just-server-it/actions/runs/46085209506).

These checks do **not** certify every real provider, production OAuth, FTPS, SMB, actual mounting/offline recovery, Windows/Linux UI, Apple notarization or old-vault compatibility in the packaged application. The installed 0.3.0 archive/icon/signature were verified separately after installation; that is not a substitute for all packaged runtime tests.

## Under the hood, without the rabbit hole

| Path | Responsibility |
|---|---|
| `src/` | Framework-free UI, Aurora styles, current-folder search/navigation logic, and the explicitly labeled sample-data preview. |
| `desktop/main.cjs` / `preload.cjs` | Electron desktop routing and the isolated renderer bridge; no renderer Node integration. |
| `desktop/engine.cjs` | rclone subprocess operations, path resolution, bounded previews, provider configuration and sanitized errors. |
| `desktop/transfers.cjs` | Queue state, source revalidation, conflict checks, cancellation, retries and prioritization. |
| `desktop/vault.cjs` / `oauth-config.cjs` | OS-protected account persistence and encrypted engine OAuth configuration. |
| `engine/` | Local engine license/provenance; executable obtained by setup and excluded from source Git commits. |
| `assets/brand/` | Supplied original artwork, derived logo/PNG/native icon and no external asset dependency. |
| `tests/` | Boundary, storage, loopback protocol and UI checks using isolated fixtures. |
| `docs/screenshots/` | Five intentionally retained sample-data UI captures for this README. |
| `scripts/` | Engine setup, native icon rebuild, screenshot capture, local signing and no-overwrite user installer. |

### Found a rough edge?

[Open an issue](https://github.com/stefanoromang/just-server-it/issues) with the app version, OS/architecture, connection type, the exact action, expected result and a **redacted** error. Say whether it reproduces with a local test folder. Never attach passwords, access keys, tokens, SSH private keys, credential vaults, private filenames or unsanitized captures. The project has no dedicated vulnerability-reporting policy or response-time guarantee published here; do not post secret material in public issues.

## A few credits before takeoff

Created by **Stefano Roman Gunness**. Supplied server/cloud artwork is preserved in `assets/brand/original.jpeg`; cropped web/native icons are rebuilt with `scripts/prepare-brand.py` (Pillow and macOS `iconutil`). No paid image-generation service was used.

Independent software, not affiliated with or endorsed by Cyberduck or Mountain Duck. Built with Electron, rclone, Lucide, plist and TweetNaCl; see [third-party notices](THIRD_PARTY_NOTICES.md).

**Less window juggling. More file wrangling. Just Server It.**

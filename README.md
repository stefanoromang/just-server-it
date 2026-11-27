<p align="center">
  <img src="assets/brand/app-icon.png" width="160" alt="Just Server It — a server connected to a glowing cloud" />
</p>

<h1 align="center">Just Server It</h1>
<p align="center"><strong>Your storage, in orbit. Your files, still yours.</strong><br>Servers. Clouds. Your computer. Finally on speaking terms.</p>
<p align="center">Aurora edition · <strong>0.3.0</strong> · Created by <strong>Stefano Roman Gunness</strong></p>

---

## Less “where did I put it?” More “there it is.”

Just Server It brings remote and local files into one two-pane desktop workspace. Connect your own storage, see both sides, review the trip, and copy. No relay account. No mysterious middleman. No need to give your folders a motivational speech.

The new **Aurora** look follows the supplied server-and-cloud artwork: midnight navy, cool cyan, a hint of violet, and warm amber. Clear labels do the heavy lifting; the glow just gets to look nice.

> **A real app, honestly labeled.** This is a development release with real file operations—not a promise of complete Cyberduck/Mountain Duck parity. The browser preview and screenshots use **sample data**, not connected production accounts.

![Aurora dark workspace with remote and local file panes](docs/screenshots/workspace-dark.png)

## Why Stefano built it — in three cheerful steps

### 01 · The tangle: files everywhere. Patience, not so much.
A server here. A cloud there. Another window asking where that one file went. The idea was simple: scattered storage deserved a proper meeting place.

### 02 · The bridge: make “over there” feel right here.
Put local and remote files side by side. Make Upload and Download unmistakable. Let people review the copy before their files leave the station.

### 03 · The promise: less fiddling. More “done.”
Keep credentials local, originals intact, and useful tools close at hand. Serious about files. Cheerfully allergic to unnecessary fuss.

*A playful explanation of the product’s purpose—not an invented personal anecdote or attributed quote.*

![The in-app three-step creator story](docs/screenshots/creator-story.png)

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

All five images are actual UI captures from the clearly labeled sample-data preview. Rebuild them with `npm run screenshots` while the preview server is running.

The capture script refuses to overwrite an existing gallery. For a new set, use `JSS_SCREENSHOT_DIR=docs/screenshots-next npm run screenshots` and review it before replacing published images.
</details>

## First file flight: three steps

1. **Connect.** Choose New connection, select a service, and test access. For SFTP, verify the host fingerprint with the server owner before trusting it.
2. **Choose both sides.** Remote storage lives on the left. Your computer lives on the right. Bookmarks and quick places save the hiking.
3. **Review, then copy.** Select files, choose Upload or Download, inspect conflicts, then confirm. Transfers copy; they do not remove the source.

**Supported connection forms:** SFTP/SSH, FTP/FTPS, WebDAV, Amazon S3/compatible, Google Drive, Dropbox, OneDrive, Backblaze B2, Azure Blob, OpenStack Swift, Cloudflare R2, Wasabi, SMB, and local folders. Some cloud services require browser OAuth or your own registration; OneDrive requires a drive ID. Forms are not proof that every production provider has been certified.

## Run it

Node.js 22+ and a supported desktop OS:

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

Package: `release/0.3.0/mac-arm64/JUST SERVER SERVICE.app`. Open directly or install a new copy with `sh scripts/install-user.command`; the installer refuses to overwrite an existing app. Existing installed 0.2.0 is not replaced automatically.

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

## Trust, but test

```sh
npm test
npm run test:desktop
# With npm run dev running:
npm run test:browser
npm run test:features
npm run test:aurora
npm run screenshots
```

See [0.3.0 verification](docs/VERIFICATION-0.3.0.md), [release notes](docs/RELEASE_NOTES.md), [detailed user guide](docs/USER_GUIDE.md), and [reference/REA research](docs/RESEARCH.md). Loopback protocol tests are not live-provider certification. No claims of perfection, full parity, or hosted CI success without an observed result.

## A few credits before takeoff

Created by **Stefano Roman Gunness**. Supplied server/cloud artwork is preserved in `assets/brand/original.jpeg`; cropped web/native icons are rebuilt with `scripts/prepare-brand.py` (Pillow and macOS `iconutil`). No paid image-generation service was used.

Independent software, not affiliated with or endorsed by Cyberduck or Mountain Duck. Built with Electron, rclone, Lucide, plist and TweetNaCl; see [third-party notices](THIRD_PARTY_NOTICES.md).

**Less window juggling. More file wrangling. Just Server It.**

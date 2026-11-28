# 0.3.1 — review fixes and regression coverage

## Scope

Addresses all five findings from the Aurora review. No new product features, dependencies, credential migration, driver install or main-branch merge.

1. **Wrong-folder actions:** clear stale entries and selections before a listing starts; file details and transfers capture the actual listing location. Old listing responses are ignored using the existing request generation. Internal drags carry their original source location.
2. **Wrong-server external drops:** capture the remote destination at drop time, before reading local metadata. Transfer preparation and confirmation retain that destination, even when another account becomes selected. Review now identifies the connection and root/path on both sides.
3. **HTML folder names:** escape the visible path, not just its title attribute. Review labels also escape connection names and paths. Target regression proves HTML-like names remain text, not live inputs.
4. **Stale differences:** redraw both dependent panes when either listing starts, succeeds or fails. Drop selections that are no longer visible after a comparison update. Test both response orders and one-sided refresh/error handling.
5. **CI gaps:** add a browser-workflows job that installs bundled Chromium, starts an owned strict-port preview, runs the existing browser/feature/Aurora suites plus targeted review regressions, and stops the server on success/failure. CI runs headless; local defaults remain visible Chrome. Existing backend/macOS packaging checks remain separate.

## Regression record

`npm run test:regressions` first failed on the unmodified UI with **“Old rows must not be actionable at a new path”**. After fixes, all eight scenarios passed:

- Delayed navigation exposes no old actionable row; current-path deletion/rename cancellation causes no mutation.
- Out-of-order responses cannot replace the newest listing.
- HTML-like remote folder names are escaped in the path and transfer review.
- Drop on Server A, switch to Server B during source preparation, confirm: request still targets A and review says A.
- One-sided refresh updates both differences views.
- Comparison finishes consistently when local responds first.
- Comparison finishes consistently when remote responds first.
- Failed listing does not leave a counterpart falsely hidden as matching.

Fixtures replace only the desktop bridge in an isolated browser context. They never upload/delete production files or use real credentials. Existing desktop tests separately exercise actual backend copies, rename/delete safeguards, native exports/clipboard and encrypted-account persistence.

## Checks

- Existing source-desktop suite: passed against 0.3.1, including real files and restart persistence.
- Targeted regression suite: 8 passed.
- Full backend suite: **34 passed, 0 failed**.
- Aggregate `npm run test:ui`: all four suites passed locally in visible Chrome, including the eight regression scenarios.
- First headless `CI=true` run caught colored Vite output hiding the readiness marker. The runner now strips terminal control sequences using Node's standard library before matching; it still prints the original server output. Failed run recorded, not counted as passing.
- Headless `CI=true npm run test:ui` rerun: all four suites passed in local Chrome; final regression file includes destination-listing-account assertions. GitHub separately uses its installed bundled Chromium on Linux.
- Production dependency audit: **0 reported vulnerabilities**.
- Apple Silicon 0.3.1 package built; version, unchanged bundle identity and native icon checked. `codesign --verify --deep --strict` passed (local ad-hoc signature only). Previous 0.3.0 package preserved.
- Hosted Linux bundled-Chromium workflow job: passed all four UI suites in both push and pull-request runs. Hosted macOS backend/build/audit/package job: passed in both runs. [Push verification](https://github.com/stefanoromang/just-server-it/actions/runs/46099148080) · [PR verification](https://github.com/stefanoromang/just-server-it/actions/runs/46099152249). These runs verified code commit `ade4c96`; this final record update changes documentation only.

## Approved user-level installation

The user explicitly approved installing the safety patch. The existing app was not running, so no active work was force-closed. Preserved the installed 0.3.0 bundle at `release/installed-backups/0.3.0-20261127-214927/JUST SERVER SERVICE.app`, installed 0.3.1 at `~/Applications/JUST SERVER SERVICE.app`, verified its version, unchanged bundle ID, deep/strict code signature and exact app archive equality with the tested build, then opened it. The installer did not read, replace or migrate account vaults/settings. Startup was requested; this is not a new claim of complete packaged Keychain/old-vault certification.

Package output is versioned under `release/0.3.1/` to preserve finished 0.3.0 deliverables. macOS signing remains ad-hoc, not notarized. Packaged Keychain/old-vault, production providers, real mounting/recovery and Windows/Linux UI certification remain outside these five fixes.

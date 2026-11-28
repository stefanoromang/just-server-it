# Verification — JUST SERVER SERVICE 0.1.0

Historical record. For the current release, see [0.2.0 verification](VERIFICATION-0.2.0.md).

Environment: macOS Apple Silicon, Node.js 26.12.1. Fresh checks on 18 November 2026.

| Check | Observed result |
|---|---|
| `npm run build` | Passed; production UI built by Vite 6.4.6 |
| `npm test` | 20 passed, 0 failed, 0 skipped |
| `npm run test:desktop` | Passed in real Electron with the project-local engine |
| `npm run test:browser` | Passed in visible Chrome |
| `npm audit --omit=dev` | 0 reported production dependency vulnerabilities |
| Connected user Chrome | Opened preview and read its current accessibility snapshot; screenshot request timed out |
| Fresh REA inspection | Official R2 profile parsed, Evidence exported and REA session closed |
| macOS packaging | Passed; Apple Silicon `.app` produced |
| Local code-signature check | Passed `codesign --verify --deep --strict`; ad-hoc signature, not developer notarization |
| Packaged-app desktop test | Passed the same real-file and persistence checks against `release/mac-arm64/JUST SERVER SERVICE.app` |

The first test run caught a missing `tweetnacl` dependency required by encrypted OAuth configs. Restored the dependency and its license notice; the full rerun passed. No encryption fallback was introduced.

### What the tests exercised

- Real local copies in both directions, nested/empty folders, source preservation, name-conflict rejection, queue pause/cancel/retry, connected-root confinement and symlink handling.
- Authenticated loopback **FTP, SFTP, WebDAV and S3-compatible** listing, transfers, renaming and deletion. These are test servers, not vendor cloud accounts.
- Encrypted vault persistence/corruption handling and encrypted rclone OAuth config compatibility/refresh persistence.
- Profile import boundary checks, rejection of XML entity declarations and R2 vendor identification with a blank hostname.
- Separate package/bundle/data identity and absence of the old updater/public key.
- Desktop form validation, real upload/download, folder creation, rename conflict protection, cancel/confirmed deletion in both panes, queued-work protection and saved-account reconnect after restart.
- Browser drag gesture, filtering, comparison labels, grid/list switching, modal dismissal and zero renderer exceptions.
- Five themes in both modes, measured 4.5:1 text/button token contrast, appearance persistence, safe invalid-setting defaults, no horizontal page overflow at 1440/1024/768/390/375 pixels, and icon-control labels. Reduced-motion mode was enabled, not a complete animation audit.

Screenshots were inspected from the automated runs; they show controlled local test files or explicitly labeled sample data, never a production account. They are not shipped as extra deliverables.

The transfer engine was copied with its existing manifest and license from the author's earlier project and exercised here. Its original upstream archive was not re-downloaded or independently signature-verified in this task; an attempted current checksum fetch returned HTTP 403. The manifest is provenance, not a new independent verification.

The original project's Git working-tree status was unchanged before/after this work. Research/test Chrome tabs were closed; temporary profile input and screenshots were removed. The preview dev server was stopped after testing.

Not in scope for local certification: production cloud credentials, live OAuth grants, FTPS, SMB, actual filesystem mounting and offline-write recovery, Windows/Linux builds, Apple notarization.

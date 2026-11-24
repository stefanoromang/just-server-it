# Reference research — 18 November 2026

## Public references checked in the user's connected Chrome

- https://cyberduck.io/ describes a server/cloud browser, saved bookmarks, transfers and integration with system credentials/editors. It lists FTP, SFTP, WebDAV, S3 and cloud providers. Its code is GPL; no competitor source or images were copied into this app.
- https://mountainduck.io/ describes drive access in Finder/Explorer, status-bar activity, caching, background uploads, offline access, locking/version features and Cryptomator. Version 5 advertises native File Provider/Cloud Files integration without a device driver.
- https://github.com/iterate-ch/profiles contains connection declarations for the companion apps, not protocol implementations. Its README links to https://docs.cyberduck.io/protocols/profiles/.

These are observed public product claims, not runtime tests of the competitors. Cyberduck and Mountain Duck were not found in `/Applications` or `~/Applications` during this task; neither executable was analyzed or run. A historical report in the older project was not treated as current evidence.

## Fresh REA inspection

Downloaded a single public profile from:

https://raw.githubusercontent.com/iterate-ch/profiles/master/Cloudflare%20R2%20Storage%20(S3).cyberduckprofile

Tool sequence: `open_binary` → `inspect_plist` → `export_evidence_bundle` → `close_binary`.

- Evidence: `ev_4a5ce93668578c89114e1f7f3cda5fd9f5511e51920f9c3c501794e99f382c17`
- SHA-256: `f5906ed46642bdcc82eff0152b73c6afb2bb0e98d4586d5ff7363e2159b7637c`
- Observed: `Protocol=s3`, `Vendor=s3-cloudflare-r2`, `Scheme=https`, blank `Default Hostname`, account-specific hostname placeholder, region declarations and vendor-specific properties.
- Confidence: observed. Authority: shipped-artifact. Parser reported no limitations for the selected plist.
- Boundary: metadata proves declarations only, not provider connectivity, executable behavior or the meaning of every vendor-specific property.

The complete Evidence is in `rea-evidence.json`; its input scratch path is historical and was removed after analysis. The profile catalog is not bundled.

## Implementation choices

Reuse the same author's existing transfer/vault/UI foundation rather than rebuild secure storage and network operations. Copy only needed source, tests and project-local engine into a new folder. Give the new product a separate bundle/data/Keychain identity. Exclude the older product's GitHub updater and release credentials entirely.

Use the official R2 vendor declaration to select the R2 form even when hostname is blank; require users to supply their endpoint. Ignore vendor-specific properties instead of pretending to emulate them. A dedicated regression test covers this metadata mapping.

Keep a compact two-pane file workspace with existing system typography, visible keyboard focus, a skip-to-workspace link, restrained iconography, five themes and reduced-motion support. Do not add a marketing website or an unrelated server-hosting daemon.

## Checklist

| Question | State | Boundary |
|---|---|---|
| What is Cyberduck's core public workflow? | Answered from website | No executable/runtime verification |
| What differs in Mountain Duck? | Answered from website | Native mounting/sync remains unimplemented |
| What does the profiles repository supply? | Answered from README and selected plist | One selected profile, not exhaustive catalog |
| Was REA used for fresh artifact evidence? | Answered | Selected public profile metadata |
| Does the new product have working file operations? | See VERIFICATION.md | Local/loopback tests, not production accounts |
| Is it full feature parity? | No | Explicit exclusions in README |

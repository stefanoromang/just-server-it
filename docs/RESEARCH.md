# Reference research

## Observed public product claims

Reviewed during development:

- https://cyberduck.io/ — remote storage browser, bookmarks, transfer queue, cloud protocols, system keychain credentials, recursive transfers, synchronization preview, Cryptomator, sharing and external editors.
- https://mountainduck.io/ — remote drives in Finder/File Explorer, VFS-like on-demand caching, offline files, background writes, activity, sharing and versioning. The public site describes version 5's native File Provider/Cloud Files mode.
- https://github.com/iterate-ch/profiles — third-party connection profiles, not independent protocol implementations. A Cloudflare R2 profile was inspected from its raw XML; it declares S3, endpoint/region options and vendor-specific properties.
- https://rclone.org/install/ and bundled `rclone --help` — cross-platform portable engine and platform mount-driver requirements.
- rclone v1.73.0 `fs/config/crypt.go` and `fs/config/configfile/configfile.go` — encrypted config format and token refresh persistence.

These are documentation observations, not verification of all competitors' runtime behavior.

## REA shipped-artifact inspection

Target: the already-installed `/Applications/Cyberduck.app`.

Tool sequence: `open_bundle_resources`, `inspect_plist`, `export_evidence_bundle`, `close_binary`. No competitor executable was run, modified or decompiled. Mountain Duck was not installed; its binary was not analyzed.

Evidence ID:

`ev_6daad83438ce5664f0b3d3ba28d6e8404fa49b63cdeb9faf671de79478811951`

Observed:

- Bundle ID `ch.sudo.cyberduck`.
- Version `9.6.0`, build `46406`.
- Document registrations for `.duck`, `.cyberduckprofile`, `.cyberducktransfer` and other formats.
- URL handler declarations for FTP, FTPS, SFTP, WebDAV, S3 and others.
- A declared Java runtime launcher and macOS native shell/resource integration.

Confidence: observed resource metadata. Authority: shipped-artifact. Limitations: resource-only inspection has no executable digest binding and establishes no network/protocol runtime behavior. The complete inline Evidence is preserved in `../rea-evidence.json`.

## Independent design decisions

JUST SERVER IT uses an independent, compact two-pane interface rather than reproducing the competitors' UI or code. Electron provides cross-platform desktop access; rclone supplies transport implementations; a local encrypted vault protects saved accounts. Local file browsing and authenticated FTP, SFTP, WebDAV and S3-compatible transfers were separately exercised by tests.

No claim of complete feature parity, superior performance or best-in-market quality is established by this research.

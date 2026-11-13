# JUST SERVER IT — development release

Created by **Stefano Roman Guness**. Server/cloud files on the left, local files on the right. Copy with drag-and-drop or the transfer arrows.

## Downloads — no administrator installation

- **Windows x64:** run the `.exe`. It installs for your current user only; elevation is disabled.
- **Mac Apple Silicon:** download the `mac-arm64.zip`; **Intel Mac:** use `mac-x64.zip`. Extract and move `JUST SERVER IT.app` to `~/Applications`, not `/Applications`. The optional `install-user.command`, placed next to the extracted app, does this without sudo and refuses to overwrite an existing app.
- **Linux Debian x64:** download `.AppImage`, make executable, keep it inside your home directory. Optional: `sh install-user-linux.sh /path/to/download.AppImage` installs into `~/.local/opt/just-server-it` and adds a per-user menu entry. FUSE support may be needed to run AppImages.

All builds include the project-local rclone engine. No root service, machine-wide auto-start task or system-wide installer is created.

## Updates

The installed app automatically checks this repository's latest stable release **Monday and Thursday**, catches up on launch if it was closed, verifies an **Ed25519-signed manifest** and each download's SHA-256, and installs a valid update on the next safe app quit/restart. Transfers and mounted drives prevent automatic replacement. It never asks for administrator elevation.

Checks run while the app is open; no background service runs after you close it. You can check manually in Preferences. Future releases must be built with an incremented version and published through the signing workflow. An unsigned or tampered update is rejected.

## Current scope

Real local/FTP/SFTP/WebDAV/S3-compatible list/upload/download tests pass. Local saved accounts survive encrypted-vault restart. Includes 14 connection choices, SSH host-key verification, profile/bookmark settings import, transfer queue, conflict protection, search, comparison, themes and grid/list views.

**Alpha limitations:** live third-party cloud consent flows and drive mounting are not fully tested. Windows/Linux installers are native-CI builds, not manually certified on user hardware. Mounting separately requires macFUSE/WinFsp/FUSE3. No native File Provider/Cloud Files sync, Cryptomator, sharing or version-history parity. Mac builds are not Apple-signed/notarized; Windows builds are not Authenticode-signed, so normal OS trust warnings may appear. The app uses a separate pinned release-signing key to authenticate automatic updates.

See README.md and docs/VERIFICATION.md for exact checks and limitations. This is not a claim of complete Cyberduck/Mountain Duck feature parity.

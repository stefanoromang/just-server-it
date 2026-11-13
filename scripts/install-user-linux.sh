#!/bin/sh
set -eu
test "$(id -u)" -ne 0 || { echo 'Run this as your normal user, not root.'; exit 1; }
SOURCE=${1:?Usage: sh install-user-linux.sh /path/to/JUST-SERVER-IT-version-linux-x64.AppImage}
DEST="$HOME/.local/opt/just-server-it/JUST-SERVER-IT.AppImage"
test ! -e "$DEST" || { echo 'Already installed. Use the app updater; existing installations are not overwritten.'; exit 1; }
mkdir -p "$(dirname "$DEST")" "$HOME/.local/share/applications"
cp "$SOURCE" "$DEST"
chmod 755 "$DEST"
cat > "$HOME/.local/share/applications/just-server-it.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=JUST SERVER IT
Comment=Server and cloud storage workspace by Stefano Roman Guness
Exec="$DEST" %U
Terminal=false
Categories=Utility;FileTransfer;
EOF
echo "Installed for your user only: $DEST"

#!/bin/sh
set -eu
HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
DEST="$HOME/Applications/JUST SERVER IT.app"
test "$(id -u)" -ne 0 || { echo 'Run this as your normal user, not root.'; exit 1; }
test -d "$HERE/JUST SERVER IT.app" || { echo 'Place this script next to JUST SERVER IT.app, extracted from the Mac ZIP.'; exit 1; }
test ! -e "$DEST" || { echo 'An app is already installed. Use its built-in updater; this installer will not overwrite it.'; exit 1; }
mkdir -p "$HOME/Applications"
/usr/bin/ditto "$HERE/JUST SERVER IT.app" "$DEST"
/usr/bin/open "$DEST"
echo "Installed for your user only: $DEST"

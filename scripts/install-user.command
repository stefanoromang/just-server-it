#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
SOURCE="$PWD/release/0.3.1/mac-arm64/JUST SERVER SERVICE.app"
DEST="$HOME/Applications/JUST SERVER SERVICE.app"
test -d "$SOURCE" || { echo 'Build the Apple Silicon app with npm run dist:mac first.'; exit 1; }
test ! -e "$DEST" || { echo 'An installed app already exists. Close it and back it up before replacing it.'; exit 1; }
mkdir -p "$HOME/Applications"
/usr/bin/ditto "$SOURCE" "$DEST"
/usr/bin/codesign --verify --deep --strict "$DEST"
echo "Installed for your user: $DEST"

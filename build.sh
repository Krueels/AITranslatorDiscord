#!/bin/sh
# Builds the installer for each system and renders the icons. Needs Go and rsvg-convert.
set -e
cd "$(dirname "$0")"
export GOCACHE="$PWD/.build/cache" GOPATH="$PWD/.build/go" GOTMPDIR="$PWD/.build/tmp" CGO_ENABLED=0
mkdir -p "$GOTMPDIR" extension/installers extension/icons
for target in windows/amd64/windows.exe linux/amd64/linux-x64 linux/arm64/linux-arm64 \
              darwin/arm64/mac-arm64 darwin/amd64/mac-x64; do
  os=${target%%/*}; rest=${target#*/}; arch=${rest%/*}; name=${rest#*/}
  (cd native && GOOS=$os GOARCH=$arch go build -trimpath -ldflags="-s -w" -o "../extension/installers/translator-$name" .)
done
for size in 16 32 48 128; do
  rsvg-convert -w $size -h $size assets/logo.svg -o extension/icons/$size.png
done

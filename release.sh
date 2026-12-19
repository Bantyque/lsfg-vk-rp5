#!/usr/bin/env bash
# Builds the frontend and packs lsfg-vk-rp5.zip (the Decky plugin, layer included).
# Run layer/build.sh first so that bin/liblsfg-vk-layer.so exists.
set -euo pipefail
cd "$(dirname "$0")"

[ -f bin/liblsfg-vk-layer.so ] || { echo "bin/liblsfg-vk-layer.so missing: run layer/build.sh first"; exit 1; }
npm install
npm run build

out="$(mktemp -d)/lsfg-vk-rp5"
mkdir -p "$out/dist" "$out/bin"
cp main.py plugin.json package.json LICENSE README.md "$out/"
cp dist/index.js "$out/dist/"
cp bin/liblsfg-vk-layer.so "$out/bin/"
cp layer/ubwc-storage.patch "$out/bin/"

rm -f lsfg-vk-rp5.zip
(cd "$(dirname "$out")" && zip -qr "$OLDPWD/lsfg-vk-rp5.zip" lsfg-vk-rp5)
echo "Created lsfg-vk-rp5.zip"

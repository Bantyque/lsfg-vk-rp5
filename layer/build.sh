#!/usr/bin/env bash
# Cross-compiles the patched lsfg-vk Vulkan layer for aarch64 and puts it in ../bin/.
# Requires (Debian/Ubuntu): git cmake ninja-build g++-aarch64-linux-gnu libvulkan-dev
set -euo pipefail

LSFG_VK_REPO="https://github.com/PancakeTAS/lsfg-vk.git"
LSFG_VK_COMMIT="8b0da26"   # revision the layer was built and tested from

here="$(cd "$(dirname "$0")" && pwd)"
work="${WORK_DIR:-$here/.build}"

rm -rf "$work"
git clone "$LSFG_VK_REPO" "$work/lsfg-vk"
cd "$work/lsfg-vk"
git checkout "$LSFG_VK_COMMIT"
git apply "$here/ubwc-storage.patch"
git apply "$here/timing-log.patch"
git apply "$here/base-fps-limit.patch"
git apply "$here/live-config.patch"

cmake -S . -B build -G Ninja \
  -DCMAKE_BUILD_TYPE=Release \
  -DCMAKE_TOOLCHAIN_FILE="$here/aarch64.cmake" \
  -DLSFGVK_BUILD_CLI=OFF
cmake --build build

mkdir -p "$here/../bin"
aarch64-linux-gnu-strip build/lsfg-vk-layer/liblsfg-vk-layer.so \
  -o "$here/../bin/liblsfg-vk-layer.so"
echo "Built: $here/../bin/liblsfg-vk-layer.so"

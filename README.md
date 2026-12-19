# LSFG-VK RP5

A minimal [Decky Loader](https://decky.xyz) plugin that brings **Lossless Scaling frame generation**
([lsfg-vk](https://github.com/PancakeTAS/lsfg-vk)) to the **Retroid Pocket 5** (Snapdragon 865, Adreno 650 / Turnip).

It works like the "Decky LSFG-VK" plugin from the store, but ships its own **aarch64** build of the
Vulkan layer, so nothing has to be downloaded or compiled on the device.

> Tested on: Retroid Pocket 5, Pocknix OS 0.5.0, Mesa 26.3.2 (Turnip). Other Adreno/Turnip aarch64
> setups may work but are untested.

## Features

- Layer bundled inside the plugin, one-click install / uninstall
- Generates the `~/lsfg` launch wrapper for you
- Frame multiplier (2x / 3x / 4x), flow scale, performance mode, FP16 toggle
- Optional base FPS limit (added to `~/lsfg`)
- The layer is only loaded into games started through `~/lsfg`, so the rest of the system is not affected
- Built-in diagnostics

## Requirements

- Decky Loader
- [Lossless Scaling](https://store.steampowered.com/app/993090/Lossless_Scaling/) installed in Steam
  (the plugin uses its `Lossless.dll`; it is **not** included here)

## Install

1. Download `lsfg-vk-rp5.zip` from the [Releases](../../releases) page.
2. Install it with Decky's developer option "Install plugin from ZIP", or over SSH:
   ```bash
   unzip lsfg-vk-rp5.zip -d /tmp/
   sudo cp -r /tmp/lsfg-vk-rp5 ~/homebrew/plugins/
   sudo systemctl restart plugin_loader
   ```
3. Open the plugin and press **Install lsfg-vk**.

## Usage

1. For every game you want frame generation in, set the Steam launch options to:
   ```
   ~/lsfg %command%
   ```
   (use the **Copy** button, or **Set for running game** while the game is running).
2. Adjust the settings in the plugin panel. Changes apply on the next game launch.

### Settings

| Setting | Notes |
|---|---|
| Frame multiplier | 2x is the sensible choice on an SD865 |
| Flow scale | Lower is faster, higher is better quality (0.25 - 1.0) |
| Performance mode | Lighter model, recommended on this hardware |
| FP16 | Turn off if you see artifacts |
| Base FPS limit | Sets `DXVK_FRAME_RATE` in `~/lsfg`; caps the game's own FPS before frame generation (e.g. 30 base -> 60 output at 2x). Only affects DXVK games (D3D9-11 through Proton). For DX12 or native Vulkan games use the in-game limiter |

## Why a patched layer?

On Turnip, the stock lsfg-vk layer produced full-screen noise (the workaround `TU_DEBUG=noubwc`
removed it but cost a lot of performance). The cause is that the layer exports images with
`TRANSFER | SAMPLED` usage while the backend imports them with `STORAGE | SAMPLED`; Turnip enables
UBWC compression only for images without storage usage, so both sides end up with different memory
layouts. The patch in [`layer/ubwc-storage.patch`](layer/ubwc-storage.patch) adds
`VK_IMAGE_USAGE_STORAGE_BIT` to the exported images so both sides agree. No `TU_DEBUG` is needed.

## Build from source

```bash
# Debian/Ubuntu: git cmake ninja-build g++-aarch64-linux-gnu libvulkan-dev nodejs npm zip
./layer/build.sh   # clones lsfg-vk @ 8b0da26, applies the patch, cross-compiles to bin/
./release.sh       # builds the frontend and creates lsfg-vk-rp5.zip
```

## Troubleshooting

- Open the plugin and press **Run checks** in *Diagnostics*.
- A "conflicting manifests" warning means another lsfg-vk plugin left its Vulkan layer manifest behind;
  remove the listed file.
- If the system gets slow in idle, make sure no other plugin installs a global (always-on) lsfg-vk layer.

## Credits and license

- [lsfg-vk](https://github.com/PancakeTAS/lsfg-vk) by PancakeTAS (GPL-3.0). The bundled layer is a build of it
  with the patch above, so this project is released under the **GPL-3.0** as well (see `LICENSE`).
- [Lossless Scaling](https://store.steampowered.com/app/993090/Lossless_Scaling/) is a commercial product
  by THS; this project is not affiliated with it and does not distribute it.

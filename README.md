# LSFG-VK RP5

[Decky Loader](https://decky.xyz) plugin that adds Lossless Scaling frame generation
([lsfg-vk](https://github.com/PancakeTAS/lsfg-vk)) to the **Retroid Pocket 5**.
The aarch64 Vulkan layer is bundled, so there is nothing to download or compile on the device.

Tested on: Retroid Pocket 5, Pocknix OS, Mesa Turnip (Adreno 650).

## Requirements

- Decky Loader
- [Lossless Scaling](https://store.steampowered.com/app/993090/Lossless_Scaling/) installed in Steam (the plugin uses its `Lossless.dll`, which is not included here)

## Installation

1. Download `lsfg-vk-rp5.zip` from the [Releases](../../releases) page.
2. In Decky Loader open **Settings → Developer** and choose **Install plugin from ZIP**, then select the file.
3. Open the plugin and press **Install lsfg-vk**.

## Usage

Set the launch options of each game you want frame generation in to:

```
~/lsfg %command%
```

(the plugin has a **Copy** button for it). Change the multiplier, flow scale and other options in the plugin panel; they apply on the next game launch.

## Build from source

```bash
./layer/build.sh   # builds the patched aarch64 layer into bin/
./release.sh       # builds the plugin and creates lsfg-vk-rp5.zip
```

The layer is lsfg-vk with small patches in [`layer/`](layer/): one fixes full-screen noise on Turnip, one adds the base FPS limiter, one adds an optional frame timing log, and one adds the live settings file (`base_fps`, `bypass`) (the **Timing log** toggle writes `~/lsfg-vk-timing.log`).

# ANGER Audio Implementation

## Current architecture

`src/systems/AudioManager.ts` is the single audio entry point. Gameplay calls typed `playSFX` keys at state transitions; it never creates another manager or plays attack/block sounds each update frame.

- If a final SFX is mapped in `SFX_ASSETS` and exists in Phaser's audio cache, it plays through `scene.sound`.
- If no file is mapped or loaded, a short procedural oscillator/filtered-noise recipe with an envelope is used.
- Menu and boss ambience currently use a low-volume procedural Web Audio bed; final music playback is not yet mapped.
- Master, music, and SFX gain nodes are updated live from `SettingsManager`; a compressor helps control combined peaks.
- `MUTE ALL` is saved with the other settings. Legacy saved settings without `muted` migrate to `false`.

## Adding final SFX

1. Add original or properly licensed OGG/MP3 files under `public/assets/audio/sfx/`.
2. Add the key-to-file mapping to `SFX_ASSETS` in `AudioManager.ts`. For format alternatives, use an array such as `['...ogg', '...mp3']`.
3. Keep the existing gameplay `playSFX('key')` calls. `MainMenu.preload` loads mapped entries before the scenes start.
4. Verify a missing or failed file still falls back to its procedural recipe; do not remove the fallback until a production asset is confirmed.
5. Update `AUDIO_ASSET_LIST.md` only after the actual file and runtime result are verified.

## Adding final music

1. Add original/licensed menu and boss tracks under `public/assets/audio/music/`.
2. Add a typed music asset manifest and preload both tracks through Phaser in `MainMenu`.
3. Keep `startMusic(mode)` as the scene-facing API; route `menu` and `boss` to their corresponding loops and retain the synthesized bed if a file is missing.
4. Validate transition, pause/resume, mute, master/music volume, and tab visibility with both tracks.

## Gameplay integration guide

- `MainMenu`, `Settings`, and `HowToPlay` bind generic UI hover/click/back events to the manager.
- `Fight` emits player attack swishes on the `ACTIVE` phase, hit confirmations only after a reachable hit, and boss telegraph/attack cues on AI state transitions.
- Guard raise, normal/perfect block, break/recovery, counter opportunity, damage, and defeat each have distinct keys.
- Footsteps are timer-throttled. Stamina and low-health alerts are edge-triggered and use 20%/30% hysteresis.
- Do not add SFX calls directly to a render or draw loop. Add event keys to `SFXKey`, `SOUND_BANK`, this guide, and the asset list together.

## Settings and troubleshooting

The sliders persist in `SettingsManager`; updating a slider calls `AudioManager.setSettings` immediately. MUTE ALL silences both buses. The first pointer or keyboard gesture unlocks/resumes Web Audio, while hidden/page-exit events suspend it. Missing Web Audio support is reported to the console and does not stop gameplay.

If a final SFX is silent, check that its key is present in `SFX_ASSETS`, its path is served from `public/`, Phaser preload completed, and MUTE ALL/master/category volume permit output. Menu and boss music are still procedural; final tracks are pending. The procedural fallback should remain audible when a final SFX file is absent.

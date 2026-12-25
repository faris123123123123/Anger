# ANGER — Architecture

## Baseline analysis

The original project started directly in `Fight`. `Fight.ts` owned input, movement, stamina, dodge, attack timing, boss behavior, collision checks, drawing, and HUD. Keyboard actions were hard-coded there, and a body-gap correction prevented natural pass-through. There were no loaded image/audio assets or persistent settings.

## Current structure

- `src/main.ts` — Phaser/Vite bootstrapping and scene registration.
- `src/scenes/MainMenu.ts` — title screen, brand link, and transitions.
- `src/scenes/Fight.ts` — fight state, update ordering, hit resolution, and procedural rendering.
- `src/scenes/Settings.ts` — audio, control remapping, and gameplay preferences.
- `src/scenes/HowToPlay.ts` — current controls and defense guide.
- `src/systems/KeyboardManager.ts` — validated key bindings and edge/held-state handling.
- `src/systems/MobileControls.ts` — pointer-owned joystick and touch actions.
- `src/systems/InputManager.ts` — merges keyboard and touch into `GameInputState`.
- `src/systems/CombatSystem.ts` — timed player attack phases and directional range checks.
- `src/systems/BossAI.ts` — boss states, attack sequences, and three health phases.
- `src/systems/SettingsManager.ts` — local-storage validation and persistence.
- `src/systems/AudioManager.ts` — synthesized ambient music and sound effects.
- `src/systems/FullscreenManager.ts` — browser fullscreen API and CSS fullscreen fallback.
- `src/systems/ViewportManager.ts` — shared canvas resize lifecycle, camera framing, and safe-area bounds.
- `src/ui/HUD.ts` — health, stamina, phase, and guard display.
- `src/config/` — control defaults and combat balance/settings.

## Runtime flow

The lobby starts `Fight`; settings and instructions are separate scenes. Fight reads one normalized input state each frame. It updates player movement/attack timing, advances GRUSS's AI, resolves one hit per active hitbox, updates effects, and redraws the HUD and pixel-art scene. Pause settings launch above the paused fight and resume it on exit.

## Persistence and lifecycle

Controls and settings use separate versionless local-storage keys (`anger-controls`, `anger-settings`). Stored values are parsed and validated; invalid data falls back to defaults. Keyboard and pointer listeners are removed on scene shutdown. Restart constructs fresh player and boss state.

The renderer keeps the 480×270 arena as its logical design space. The resize-mode canvas fills its parent; `ViewportManager` scales the camera to preserve proportions and includes a small framing margin without changing collision boundaries. It coalesces window, container, orientation, visual-viewport, and pixel-density notifications, then updates active cameras and safe-area-aware HUD/touch anchors without restarting scenes. The portrait prompt is CSS-only, and fullscreen uses the browser API when permitted with the existing pseudo-fullscreen fallback.

## Deployment

Vite's existing defaults are sufficient: `npm run build` type-checks and emits static files to `dist/`. No Vercel project or deployment status was available to verify.

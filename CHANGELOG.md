# Changelog

## Unreleased

- Added the ANGER title screen, brand identity, instructions, and scene transitions.
- Replaced hard-coded movement/combat keys with persistent, remappable bindings and duplicate validation.
- Added a unified keyboard/touch input path, virtual joystick, multi-pointer action buttons, and pointer cleanup.
- Removed artificial body separation so characters can cross through each other while directional hitboxes remain active.
- Added typed attack phases, MIDDLE/UPPER guard controls, energy drain/costs, perfect block, durability, shield break/recovery, and dodge counterplay.
- Added state-driven GRUSS patterns with three HP phases and increasingly long attack combinations.
- Added health/stamina/phase/guard HUD, pause/restart/game-over flow, hit-stop, shake, flashes, particles, and procedural animation.
- Added persistent audio/gameplay settings and synthesized ambient/effect audio without external assets.
- Added PRD, design, architecture, balance, and controls documentation.
- Fixed keyboard remapping persistence, scene listener cleanup, and fight-state reset on restart.
- Locked GRUSS's target direction at each attack telegraph and made both guard levels cover its full attack set with stamina-based anti-spam costs.

## Known limitations

- Procedural geometry and synthesized tones are placeholders; there are no imported sprite sheets, animations, or recorded music.
- Touch input was not tested on a physical mobile device.
- Production build emits a large Phaser bundle warning; the build succeeds.
- No Vercel deployment was performed or verified.

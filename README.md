# ANGER

ANGER is a landscape, pixel-art boss-fighting game by FARISHADMADE. It is built with Phaser 3.90, TypeScript, and Vite.

## Run locally

```sh
npm ci
npm run dev
```

Create a production build with `npm run build`. Vite writes the static site to `dist/`.

## Play

The title screen links to the fight, settings, and instructions. Default keyboard bindings and mobile touch controls are listed in [CONTROLS.md](./CONTROLS.md). Controls, audio levels, and gameplay preferences are saved in browser local storage.

Universal browser gamepad support is available for PlayStation, Xbox, and compatible generic controllers. Connection status, dynamic prompts, remapping, deadzone, sensitivity, and optional vibration are documented in [CONTROLLER_SYSTEM.md](./CONTROLLER_SYSTEM.md). Hardware-specific test status is tracked in [CONTROLLER_TESTING.md](./CONTROLLER_TESTING.md).

The game currently uses procedural pixel-art shapes and synthesized audio; it does not ship external artwork or sound assets.

## Project notes

- [PRD.md](./PRD.md) — implemented product scope and limitations
- [DESIGN.md](./DESIGN.md) — visual and gameplay design
- [ARCHITECTURE.md](./ARCHITECTURE.md) — scene and system structure
- [BALANCE.md](./BALANCE.md) — current combat tuning
- [CHANGELOG.md](./CHANGELOG.md) — implementation history

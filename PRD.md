# ANGER — Product Requirements

## Product

A compact, landscape 2D pixel-art fighting game in which the player learns GRUSS's attack tells, chooses the matching defense, and counters during recovery. The experience is implemented for modern desktop and mobile browsers with Phaser 3.90.

## Implemented requirements

- Branded title screen with Play, Settings, How to Play, and FARISHADMADE social link.
- Fight loop with player health and stamina, one boss health bar, and three boss phases.
- Three readable boss attacks: overhead, sweep, and rising strike.
- Separate middle/upper guard controls, stamina and shared shield durability, energy-based anti-spam lockout, perfect-block counter window, and dodge invulnerability.
- User-remappable keyboard controls with duplicate/invalid-key prevention and local persistence.
- Mobile joystick and multi-pointer action controls on touch-capable browsers.
- Pause, restart, return-to-menu, victory, and defeat flows.
- Persistent audio and gameplay preferences.

## Audience and platform

Players using a desktop keyboard or a touch-capable mobile browser. The game uses a 480 × 270 logical landscape canvas scaled with `FIT`.

## Acceptance criteria

- The game starts at the lobby, not directly in combat.
- Keyboard and touch produce the same gameplay input state.
- Player and boss can pass through each other without suppressing directional attack hitboxes.
- Each boss attack visibly telegraphs before its active damage window.
- A correct guard blocks the attack; a matching dodge avoids the rising strike; a mistimed or wrong defense can damage the player.
- Build and type-check complete with `npm run build`.

## Current limitations

- Character art, backgrounds, particles, and audio are procedural placeholders rather than production sprite sheets and recorded music.
- Automated gameplay tests and physical-device touch testing are not included.
- Landscape is maintained by the game canvas aspect ratio; the browser does not force device orientation.
- A Git push confirms source delivery only; no Vercel deployment has been run or verified.

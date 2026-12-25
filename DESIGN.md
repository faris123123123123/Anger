# ANGER — Game Design

## Visual identity

Use a dark, restrained pixel-art palette with deep violet-black backgrounds, worn red accents, pale text, and cyan guard feedback. The lobby carries the ANGER title, “CONTROL YOUR RAGE.” subtitle, an animated fighter silhouette, and FARISHADMADE credit. Shapes are drawn procedurally until dedicated sprite sheets are added.

## Core loop

1. Read GRUSS's wind-up and floor/height telegraph.
2. Select HIGH for an overhead, LOW for a sweep, or dodge the rising strike.
3. Use a successful defense to preserve health and create a short counter opportunity.
4. Attack during safe openings while managing stamina.

## Combat rules

Player attacks progress through startup, active, and recovery. Each swing can damage GRUSS once, only while active and inside its forward hit range. The boss follows a state-driven approach, telegraph, attack, and recovery loop; phase 2 and 3 increase movement, reduce recovery/rest, and add attack combinations.

HIGH and LOW guard are selected independently of the guard button. A correctly timed, matching guard spends stamina and durability. Perfect guard adds a longer stagger and counter damage window. Empty durability temporarily disables guard and recovers after the break timer. Dodge grants short invulnerability and can pass through the boss.

## Interface

The combat HUD shows both health bars, stamina, phase, selected guard, and durability. Pause and end-state overlays provide direct scene navigation. Settings are grouped into Audio, Controls, and Gameplay tabs.

## Audio and feedback

Oscillators generate a low ambient drone and short synthesized effects because the repository contains no audio assets. Hit-stop, screen shake, damage flashes, particles, and optional device vibration reinforce successful and failed interactions.

## Mobile layout

Touch browsers receive a left virtual joystick and right-side action buttons. Each pointer owns one control until release/cancel, allowing movement and an action on separate fingers. The logical canvas remains landscape and scales to the available viewport.

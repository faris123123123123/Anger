# ANGER Audio Design

## Identity

ANGER's audio should feel dark, restrained, heavy, and threatening. Impacts carry most of the weight: player attacks stay quick and readable, GRUSS attacks sound larger and lower, and guard feedback has a bright metallic edge over a short low impact. UI sounds are brief and quiet so they do not compete with combat.

The current sound bank is procedurally synthesized in the existing `AudioManager` using short oscillator and filtered-noise envelopes. These sounds are integrated prototypes, not final recordings or licensed audio assets. Replaceable music and SFX files remain pending.

## Gameplay cues

| Moment | Audio direction |
| --- | --- |
| UI hover / click / navigation | Quiet mechanical tick, short click, or dark transition |
| Player movement | Sparse low footstep, only while walking |
| Light / heavy attack | Short filtered swish; heavy uses a lower, longer body |
| Confirmed hit | Low impact plus a restrained high transient; never on attack startup alone |
| Damage / low health | Low, brief impact; threshold warning uses hysteresis |
| Dodge | Short filtered-noise sweep |
| Guard raise | One metallic movement cue; holding guard is silent |
| Block / perfect block | Separate metallic impact recipes, with a brighter perfect-block cue |
| Stamina | One warning below 20%, recovery cue above 30%, and a distinct exhausted cue |
| GRUSS telegraph | Separate overhead, sweep, and rising-strike motifs |
| GRUSS attack / hit / stagger | Deep attack swish, heavy impact, and low reaction cue |
| Boss phases | Music bed shifts register and intensity; transition has its own impact cue |
| Pause / resume / end state | Short state-change cues; music is paused during pause and end overlays |

Telegraph cues begin when the AI enters `TELEGRAPH`; attack swishes begin when it becomes active. Player attack swishes begin at the active combat phase, while hit confirmation is emitted only after `resolvePlayerAttack` confirms reach.

## Mix and phases

The shared audio graph has master, music, and SFX buses and a dynamics compressor. The Settings sliders update the live buses; MUTE ALL is persistent. Footsteps are timer-throttled, and health/stamina warnings use state transitions rather than per-frame playback.

The current ambient bed is a quiet procedural drone. Its note set/intensity changes across menu and the three GRUSS phases without applying arbitrary pitch changes to individual effects. Final menu and boss music tracks are not present yet.

## Platform and asset notes

Audio begins or resumes after a pointer or keyboard gesture to comply with browser autoplay restrictions. The Web Audio context suspends while the tab is hidden or the page is left. Final audio should be original, commissioned, or appropriately licensed; do not add unlicensed or copyrighted recordings.

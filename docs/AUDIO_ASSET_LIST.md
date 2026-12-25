# ANGER Audio Asset List

No external audio recordings are currently included. Every SFX key below has a procedural prototype in `AudioManager`; each planned file is still **Pending** and the prototype must not be presented as a final asset.

SFX files should use `public/assets/audio/sfx/<category>/<name>.ogg` with an MP3 fallback where needed. Add the file paths to `SFX_ASSETS` in `src/systems/AudioManager.ts`; `MainMenu.preload` loads mapped files, and `playSFX` automatically uses a loaded Phaser sound or falls back to the procedural prototype.

| Audio key | Planned file | Gameplay event | Status |
| --- | --- | --- | --- |
| `uiHover` | `ui/hover.ogg` | Interactive control hover | Integrated procedural placeholder; final file Pending |
| `uiClick` | `ui/click.ogg` | UI press | Integrated procedural placeholder; final file Pending |
| `uiOpen` | `ui/open.ogg` | Open menu/page | Integrated procedural placeholder; final file Pending |
| `uiBack` | `ui/back.ogg` | Back navigation | Integrated procedural placeholder; final file Pending |
| `playerFootstep` | `player/footstep.ogg` | Throttled player walk step | Integrated procedural placeholder; final file Pending |
| `playerLightAttack` | `player/light-attack.ogg` | Light attack enters active phase | Integrated procedural placeholder; final file Pending |
| `playerHeavyAttack` | `player/heavy-attack.ogg` | Heavy attack enters active phase | Integrated procedural placeholder; final file Pending |
| `playerHitConfirm` | `combat/player-hit-confirm.ogg` | Player attack hits GRUSS | Integrated procedural placeholder; final file Pending |
| `playerDamage` | `player/damage.ogg` | Player takes a normal hit | Integrated procedural placeholder; final file Pending |
| `playerHeavyDamage` | `player/heavy-damage.ogg` | Player takes a heavy hit | Integrated procedural placeholder; final file Pending |
| `playerLowHealth` | `player/low-health.ogg` | Health crosses 20% | Integrated procedural placeholder; final file Pending |
| `playerDodge` | `player/dodge.ogg` | Dodge begins | Integrated procedural placeholder; final file Pending |
| `shieldRaise` | `shield/raise.ogg` | Middle or upper guard raised | Integrated procedural placeholder; final file Pending |
| `shieldBlock` | `shield/block.ogg` | Successful ordinary block | Integrated procedural placeholder; final file Pending |
| `shieldPerfectBlock` | `shield/perfect-block.ogg` | Successful perfect block | Integrated procedural placeholder; final file Pending |
| `shieldFail` | `shield/failed-block.ogg` | Incorrect guard | Integrated procedural placeholder; final file Pending |
| `shieldBreak` | `shield/break.ogg` | Guard durability breaks | Integrated procedural placeholder; final file Pending |
| `shieldRecover` | `shield/recover.ogg` | Broken guard recovers | Integrated procedural placeholder; final file Pending |
| `counterOpportunity` | `combat/counter-opportunity.ogg` | Counter window opens | Integrated procedural placeholder; final file Pending |
| `staminaLow` | `stamina/low.ogg` | Stamina falls to 20% or less | Integrated procedural placeholder; final file Pending |
| `staminaExhausted` | `stamina/exhausted.ogg` | Stamina reaches zero | Integrated procedural placeholder; final file Pending |
| `staminaRecovery` | `stamina/recovery.ogg` | Stamina recovers above 30% | Integrated procedural placeholder; final file Pending |
| `bossFootstep` | `boss/footstep.ogg` | GRUSS approaches | Integrated procedural placeholder; final file Pending |
| `bossBreath` | `boss/breath.ogg` | Sparse GRUSS idle cue | Integrated procedural placeholder; final file Pending |
| `bossTelegraphOverhead` | `boss/telegraph-overhead.ogg` | Overhead telegraph begins | Integrated procedural placeholder; final file Pending |
| `bossTelegraphSweep` | `boss/telegraph-sweep.ogg` | Sweep telegraph begins | Integrated procedural placeholder; final file Pending |
| `bossTelegraphRising` | `boss/telegraph-rising.ogg` | Rising-strike telegraph begins | Integrated procedural placeholder; final file Pending |
| `bossAttackOverhead` | `boss/attack-overhead.ogg` | Overhead enters active phase | Integrated procedural placeholder; final file Pending |
| `bossAttackSweep` | `boss/attack-sweep.ogg` | Sweep enters active phase | Integrated procedural placeholder; final file Pending |
| `bossAttackRising` | `boss/attack-rising.ogg` | Rising strike enters active phase | Integrated procedural placeholder; final file Pending |
| `bossAttackHit` | `boss/attack-hit.ogg` | GRUSS attack hits the player | Integrated procedural placeholder; final file Pending |
| `bossBlocked` | `boss/blocked.ogg` | GRUSS attack is blocked | Integrated procedural placeholder; final file Pending |
| `bossHitConfirm` | `boss/hit-confirm.ogg` | GRUSS takes a hit | Integrated procedural placeholder; final file Pending |
| `bossStagger` | `boss/stagger.ogg` | GRUSS is staggered | Integrated procedural placeholder; final file Pending |
| `bossPhaseTransition` | `boss/phase-transition.ogg` | GRUSS changes phase | Integrated procedural placeholder; final file Pending |
| `bossDefeat` | `boss/defeat.ogg` | GRUSS is defeated | Integrated procedural placeholder; final file Pending |
| `gameOver` | `gameflow/game-over.ogg` | Player defeat | Integrated procedural placeholder; final file Pending |
| `pause` | `gameflow/pause.ogg` | Fight pauses | Integrated procedural placeholder; final file Pending |
| `resume` | `gameflow/resume.ogg` | Fight resumes | Integrated procedural placeholder; final file Pending |
| `restart` | `gameflow/restart.ogg` | Rematch starts | Integrated procedural placeholder; final file Pending |
| `returnToMenu` | `gameflow/return-to-menu.ogg` | Return to main menu | Integrated procedural placeholder; final file Pending |
| `menu theme` | `music/menu_theme.ogg` | Main menu ambience | Pending |
| `boss battle` | `music/boss_battle.ogg` | Boss fight music | Pending |

## Status definitions

- **Pending**: no corresponding audio file or integrated sound exists.
- **Placeholder**: temporary sound exists but is not integrated into the game.
- **Integrated**: connected to the game; does not imply final production quality.
- **Tested**: verified in the target runtime.
- **Final**: approved production asset with provenance/licensing recorded.

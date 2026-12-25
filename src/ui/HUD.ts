import Phaser from 'phaser';
import { BossPhase, ShieldType } from '../config/balance';

export interface HudState {
  playerHp: number;
  playerMaxHp: number;
  stamina: number;
  maxStamina: number;
  bossHp: number;
  bossMaxHp: number;
  phase: BossPhase;
  guard: ShieldType | null;
  durability: number;
  maxDurability: number;
  shieldBroken: boolean;
  guardExhausted: boolean;
}

export class HUD {
  private readonly graphics: Phaser.GameObjects.Graphics;
  private readonly playerLabel: Phaser.GameObjects.Text;
  private readonly bossLabel: Phaser.GameObjects.Text;
  private readonly phaseLabel: Phaser.GameObjects.Text;
  private readonly shieldLabel: Phaser.GameObjects.Text;

  constructor(private readonly scene: Phaser.Scene) {
    this.graphics = scene.add.graphics().setScrollFactor(0).setDepth(10);
    this.playerLabel = scene.add.text(10, 5, 'ANGER', this.labelStyle(10)).setDepth(11);
    this.bossLabel = scene.add.text(470, 5, 'GRUSS', this.labelStyle(10))
      .setOrigin(1, 0).setDepth(11);
    this.phaseLabel = scene.add.text(240, 6, 'PHASE I', this.labelStyle(8))
      .setOrigin(0.5, 0).setDepth(11);
    this.shieldLabel = scene.add.text(240, 244, '', this.labelStyle(8))
      .setOrigin(0.5, 0.5).setDepth(11);
  }

  update(state: HudState): void {
    const g = this.graphics.clear();
    this.drawBar(g, 10, 20, 150, state.playerHp / state.playerMaxHp, 0xd74545);
    this.drawBar(g, 10, 29, 110, state.stamina / state.maxStamina, 0x58c777);
    this.drawBar(g, 290, 20, 180, state.bossHp / state.bossMaxHp, 0xba3d62);
    g.fillStyle(0x17141e, 0.95).fillRoundedRect(174, 231, 132, 25, 4);
    g.lineStyle(1, state.shieldBroken ? 0xf05a4f : 0x766b78, 0.9)
      .strokeRoundedRect(174, 231, 132, 25, 4);
    for (let i = 0; i < state.maxDurability; i += 1) {
      g.fillStyle(i < state.durability ? 0x7dc7cf : 0x3c3742)
        .fillRect(276 + i * 6, 240, 4, 7);
    }
    this.phaseLabel.setText(`PHASE ${['', 'I', 'II', 'III'][state.phase]}`);
    this.shieldLabel.setText(
      state.shieldBroken
        ? 'SHIELD BROKEN'
        : state.guardExhausted
          ? 'GUARD EXHAUSTED'
          : state.guard === null
            ? 'GUARD READY'
            : `${state.guard === ShieldType.UPPER ? 'UPPER' : 'MIDDLE'} GUARD`,
    );
    this.shieldLabel.setColor(
      state.shieldBroken || state.guardExhausted ? '#ff7770' : '#e5e3eb',
    );
  }

  private drawBar(
    graphics: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    width: number,
    ratio: number,
    color: number,
  ): void {
    graphics.fillStyle(0x302a37).fillRect(x, y, width, 6);
    graphics.fillStyle(color).fillRect(x, y, width * Phaser.Math.Clamp(ratio, 0, 1), 6);
    graphics.lineStyle(1, 0x726777).strokeRect(x, y, width, 6);
  }

  private labelStyle(fontSize: number): Phaser.Types.GameObjects.Text.TextStyle {
    return { fontFamily: 'monospace', fontSize: `${fontSize}px`, color: '#f0eaf2' };
  }
}

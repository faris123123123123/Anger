import Phaser from 'phaser';
import { BossPhase, ShieldType } from '../config/balance';
import { viewportManager } from '../systems/ViewportManager';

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
  private layoutVersion = -1;
  private playerBar = { x: 0, y: 0, width: 0 };
  private staminaBar = { x: 0, y: 0, width: 0 };
  private bossBar = { x: 0, y: 0, width: 0 };
  private shieldBox = { x: 0, y: 0 };
  private readonly unsubscribeViewport: () => void;

  constructor(private readonly scene: Phaser.Scene) {
    this.graphics = scene.add.graphics().setScrollFactor(0).setDepth(10);
    this.playerLabel = scene.add.text(10, 5, 'ANGER', this.labelStyle(10))
      .setScrollFactor(0).setDepth(11);
    this.bossLabel = scene.add.text(470, 5, 'GRUSS', this.labelStyle(10))
      .setOrigin(1, 0).setScrollFactor(0).setDepth(11);
    this.phaseLabel = scene.add.text(240, 6, 'PHASE I', this.labelStyle(8))
      .setOrigin(0.5, 0).setScrollFactor(0).setDepth(11);
    this.shieldLabel = scene.add.text(240, 244, '', this.labelStyle(8))
      .setOrigin(0.5, 0.5).setScrollFactor(0).setDepth(11);
    this.unsubscribeViewport = viewportManager.subscribe(this.layout);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this);
  }

  update(state: HudState): void {
    if (this.layoutVersion !== viewportManager.version) this.layout();
    const g = this.graphics.clear();
    this.drawBar(
      g,
      this.playerBar.x,
      this.playerBar.y,
      this.playerBar.width,
      state.playerHp / state.playerMaxHp,
      0xd74545,
    );
    this.drawBar(
      g,
      this.staminaBar.x,
      this.staminaBar.y,
      this.staminaBar.width,
      state.stamina / state.maxStamina,
      0x58c777,
    );
    this.drawBar(
      g,
      this.bossBar.x,
      this.bossBar.y,
      this.bossBar.width,
      state.bossHp / state.bossMaxHp,
      0xba3d62,
    );
    g.fillStyle(0x17141e, 0.95).fillRoundedRect(this.shieldBox.x, this.shieldBox.y, 132, 25, 4);
    g.lineStyle(1, state.shieldBroken ? 0xf05a4f : 0x766b78, 0.9)
      .strokeRoundedRect(this.shieldBox.x, this.shieldBox.y, 132, 25, 4);
    for (let i = 0; i < state.maxDurability; i += 1) {
      g.fillStyle(i < state.durability ? 0x7dc7cf : 0x3c3742)
        .fillRect(this.shieldBox.x + 102 + i * 6, this.shieldBox.y + 9, 4, 7);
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

  private readonly layout = (): void => {
    const bounds = viewportManager.fixedBounds;
    const centerX = (bounds.safeLeft + bounds.safeRight) / 2;
    const top = bounds.safeTop + 5;
    const margin = 10;
    const playerWidth = Math.min(150, (bounds.safeRight - bounds.safeLeft) * 0.34);
    const bossWidth = Math.min(180, (bounds.safeRight - bounds.safeLeft) * 0.4);

    this.playerBar = { x: bounds.safeLeft + margin, y: top + 15, width: playerWidth };
    this.staminaBar = {
      x: bounds.safeLeft + margin,
      y: top + 24,
      width: Math.min(110, playerWidth),
    };
    this.bossBar = {
      x: bounds.safeRight - margin - bossWidth,
      y: top + 15,
      width: bossWidth,
    };
    this.shieldBox = {
      x: centerX - 66,
      y: bounds.safeBottom - 39,
    };
    this.playerLabel.setPosition(this.playerBar.x, top);
    this.bossLabel.setPosition(bounds.safeRight - margin, top);
    this.phaseLabel.setPosition(centerX, top + 1);
    this.shieldLabel.setPosition(centerX, this.shieldBox.y + 13);
    this.layoutVersion = viewportManager.version;
  };

  private destroy(): void {
    this.unsubscribeViewport();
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

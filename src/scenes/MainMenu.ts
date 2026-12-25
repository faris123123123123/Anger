import Phaser from 'phaser';
import { audioManager, SFX_ASSETS } from '../systems/AudioManager';
import { fullscreenManager } from '../systems/FullscreenManager';
import { settingsManager } from '../systems/SettingsManager';
import { viewportManager } from '../systems/ViewportManager';

export class MainMenu extends Phaser.Scene {
  constructor() {
    super('MainMenu');
  }

  preload(): void {
    Object.entries(SFX_ASSETS).forEach(([key, files]) => {
      if (files) this.load.audio(key, files);
    });
  }

  create(): void {
    viewportManager.layoutCamera(this);
    audioManager.setSettings(settingsManager.getSettings());
    audioManager.startMusic('menu');
    audioManager.bindScene(this);
    this.drawBackdrop();
    this.createFighter();

    const title = this.add.text(240, 40, 'ANGER', {
      fontFamily: 'monospace',
      fontSize: '38px',
      fontStyle: 'bold',
      color: '#f4edf0',
      stroke: '#681e2c',
      strokeThickness: 5,
    }).setOrigin(0.5);
    this.tweens.add({ targets: title, y: 44, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.add.text(240, 72, 'CONTROL YOUR RAGE.', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#d18487',
      letterSpacing: 2,
    }).setOrigin(0.5);

    const fullscreen = this.add.text(470, 12, '', {
      fontFamily: 'monospace',
      fontSize: '7px',
      color: '#d18487',
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
    const unsubscribe = fullscreenManager.subscribe((isFullscreen, isPseudoFullscreen) => {
      fullscreen.setText(isFullscreen ? (isPseudoFullscreen ? 'EXIT CSS FULL' : 'EXIT FULLSCREEN') : 'FULLSCREEN');
    });
    fullscreen.on('pointerdown', () => {
      void fullscreenManager.toggle();
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, unsubscribe);

    this.button(240, 126, 'PLAY', () => this.go('Fight'));
    this.button(240, 160, 'SETTINGS', () => this.go('Settings'));
    this.button(240, 194, 'HOW TO PLAY', () => this.go('HowToPlay'));
    this.add.text(240, 231, 'CREATED BY FARISHADMADE', {
      fontFamily: 'monospace',
      fontSize: '7px',
      color: '#928b9a',
    }).setOrigin(0.5);
    const instagram = this.add.text(240, 246, '@farishadmade', {
      fontFamily: 'monospace',
      fontSize: '7px',
      color: '#ca858c',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    instagram.on('pointerdown', () => {
      window.open('https://www.instagram.com/farishadmade/', '_blank', 'noopener,noreferrer');
    });
    instagram.on('pointerover', () => instagram.setColor('#ffffff'));
    instagram.on('pointerout', () => instagram.setColor('#ca858c'));
  }

  private drawBackdrop(): void {
    const bounds = viewportManager.bounds;
    const width = bounds.right - bounds.left;
    const g = this.add.graphics();
    g.fillGradientStyle(0x17121d, 0x17121d, 0x09090f, 0x09090f, 1);
    g.fillRect(bounds.left, bounds.top, width, bounds.bottom - bounds.top);
    g.fillStyle(0x39212c, 0.65).fillRect(bounds.left, 176, width, 2);
    g.fillStyle(0x211923, 0.95).fillRect(bounds.left, 178, width, bounds.bottom - 178);
    for (let i = 0; i < 38; i += 1) {
      const x = bounds.left + ((i * 83 + 17) % width);
      const y = 18 + ((i * 47) % 148);
      const star = this.add.rectangle(x, y, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1, 0xd7b4aa, 0.25 + (i % 4) * 0.12);
      this.tweens.add({ targets: star, alpha: 0.15, duration: 800 + (i % 6) * 250, yoyo: true, repeat: -1 });
    }
    g.fillStyle(0x30212a, 0.7);
    for (let x = Math.floor(bounds.left / 74) * 74; x < bounds.right; x += 74) {
      const height = 28 + (Math.abs(x * 7) % 38);
      g.fillRect(x + 10, 178 - height, 45, height);
      g.fillStyle(0x120f17, 0.7).fillRect(x + 17, 184 - height, 4, 5);
      g.fillStyle(0x30212a, 0.7);
    }
    g.fillStyle(0x56313a, 0.28).fillRect(160, 80, 160, 2);
  }

  private createFighter(): void {
    const g = this.add.graphics().setPosition(342, 147);
    g.fillStyle(0x17111a).fillRect(-13, 14, 26, 34);
    g.fillStyle(0x2d1c25).fillRect(-10, -5, 20, 21);
    g.fillStyle(0x9b363b).fillRect(-9, -23, 18, 19);
    g.fillStyle(0xd2a89a).fillRect(1, -19, 7, 3);
    g.fillStyle(0x39232a).fillRect(-11, 48, 8, 18).fillRect(4, 48, 8, 18);
    g.lineStyle(3, 0xaaa4a0).lineBetween(12, 4, 31, -15);
    g.fillStyle(0xd8d1c4).fillRect(24, -23, 11, 12);
    this.tweens.add({ targets: g, y: 143, duration: 560, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.add.ellipse(342, 218, 48, 9, 0x08070b, 0.65);
  }

  private button(x: number, y: number, label: string, callback: () => void): void {
    const background = this.add.rectangle(x, y, 132, 25, 0x281821, 0.9)
      .setStrokeStyle(1, 0x77404a)
      .setInteractive({ useHandCursor: true });
    const text = this.add.text(x, y, label, {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#f0e9ec',
    }).setOrigin(0.5);
    background.on('pointerover', () => {
      background.setFillStyle(0x56303a, 1);
      this.tweens.add({ targets: [background, text], scale: 1.04, duration: 80 });
    });
    background.on('pointerout', () => {
      background.setFillStyle(0x281821, 0.9);
      this.tweens.add({ targets: [background, text], scale: 1, duration: 80 });
    });
    background.on('pointerdown', () => {
      audioManager.startMusic();
      audioManager.play('menu');
      this.tweens.add({
        targets: [background, text],
        scale: 0.96,
        duration: 60,
        yoyo: true,
        onComplete: callback,
      });
    });
  }

  private go(scene: string): void {
    this.cameras.main.fadeOut(220, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(scene);
    });
  }
}

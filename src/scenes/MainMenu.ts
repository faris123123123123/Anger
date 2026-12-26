import Phaser from 'phaser';
import { audioManager, SFX_ASSETS } from '../systems/AudioManager';
import { drawCharacter } from '../config/characters';
import { settingsManager } from '../systems/SettingsManager';
import { InputManager } from '../systems/InputManager';

export class MainMenu extends Phaser.Scene {
  private leftArt!: Phaser.GameObjects.Graphics;
  private rightArt!: Phaser.GameObjects.Graphics;
  private embersArt!: Phaser.GameObjects.Graphics;
  private narration!: Phaser.GameObjects.Text;
  private hoveredButton = '';
  private lastScene = -1;
  private timelineOffset = 0;
  private currentTime = 0;
  private visualEffects = true;
  private screenShake = true;
  private inputManager!: InputManager;
  private menuIndex = 0;
  private transitioning = false;
  private readonly pendingMenuKeys = new Set<'up' | 'down' | 'confirm' | 'back'>();
  private menuButtons: Array<{ background: Phaser.GameObjects.Rectangle; text: Phaser.GameObjects.Text; callback: () => void }> = [];

  constructor() {
    super('MainMenu');
  }

  preload(): void {
    Object.entries(SFX_ASSETS).forEach(([key, files]) => {
      if (files) this.load.audio(key, files);
    });
  }

  create(): void {
    this.hoveredButton = '';
    this.lastScene = -1;
    this.timelineOffset = 0;
    this.currentTime = 0;
    this.menuIndex = 0;
    this.transitioning = false;
    this.pendingMenuKeys.clear();
    this.menuButtons = [];

    const settings = settingsManager.getSettings();
    this.visualEffects = settings.visualEffects;
    this.screenShake = settings.screenShake;
    audioManager.setSettings(settings);
    audioManager.startMusic('menu');
    audioManager.bindScene(this);
    this.inputManager = new InputManager(this, settingsManager.getControls());
    const keyboard = this.input.keyboard!;
    keyboard.on('keydown', this.onMenuKeyDown, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      keyboard.off('keydown', this.onMenuKeyDown, this);
    });
    this.drawBackdrop();
    this.leftArt = this.add.graphics().setDepth(1);
    this.rightArt = this.add.graphics().setDepth(1);
    this.embersArt = this.add.graphics().setDepth(2);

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

    this.button(240, 126, 'PLAY', () => this.go('Fight'));
    this.button(240, 98, '1V1 (2 PEMAIN)', () => this.go('CharacterSelect'));
    this.button(240, 160, 'SETTINGS', () => this.go('Settings'));
    this.button(240, 194, 'HOW TO PLAY', () => this.go('HowToPlay'));
    this.narration = this.add.text(240, 218, '', {
      fontFamily: 'monospace',
      fontSize: '7px',
      color: '#d8c3c8',
      align: 'center',
    }).setOrigin(0.5).setDepth(3);
    [82, 398].forEach((x) => {
      this.add.zone(x, 145, 164, 122).setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.advanceLobbyScene());
    });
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
    this.renderLobby(0);
  }

  update(time: number): void {
    this.currentTime = time / 1000 + this.timelineOffset;
    this.renderLobby(this.currentTime);
    const direction = this.inputManager.getMenuDirection();
    if (direction === 'up') this.moveMenuFocus(-1);
    if (direction === 'down') this.moveMenuFocus(1);
    const keyboardConfirm = this.pendingMenuKeys.delete('confirm');
    const keyboardBack = this.pendingMenuKeys.delete('back');
    if (this.pendingMenuKeys.delete('up')) this.moveMenuFocus(-1);
    if (this.pendingMenuKeys.delete('down')) this.moveMenuFocus(1);
    if (this.inputManager.menuConfirmPressed() || keyboardConfirm) {
      this.activateMenuFocus();
    }
    if (this.inputManager.menuBackPressed() || keyboardBack) {
      this.advanceLobbyScene();
    }
  }

  private onMenuKeyDown(event: KeyboardEvent): void {
    if (event.repeat) return;
    if (event.code === 'ArrowUp') this.pendingMenuKeys.add('up');
    else if (event.code === 'ArrowDown') this.pendingMenuKeys.add('down');
    else if (event.code === 'Enter' || event.code === 'Space') this.pendingMenuKeys.add('confirm');
    else if (event.code === 'Escape') this.pendingMenuKeys.add('back');
  }

  private drawBackdrop(): void {
    const g = this.add.graphics();
    g.fillGradientStyle(0x17121d, 0x17121d, 0x09090f, 0x09090f, 1);
    g.fillRect(0, 0, 480, 270);
    g.fillStyle(0x39212c, 0.65).fillRect(0, 176, 480, 2);
    g.fillStyle(0x211923, 0.95).fillRect(0, 178, 480, 92);
    for (let i = 0; i < 38; i += 1) {
      const x = (i * 83 + 17) % 480;
      const y = 18 + ((i * 47) % 148);
      const star = this.add.rectangle(x, y, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1, 0xd7b4aa, 0.25 + (i % 4) * 0.12);
      this.tweens.add({ targets: star, alpha: 0.15, duration: 800 + (i % 6) * 250, yoyo: true, repeat: -1 });
    }
    g.fillStyle(0x30212a, 0.7);
    for (let x = 0; x < 480; x += 74) {
      const height = 28 + ((x * 7) % 38);
      g.fillRect(x + 10, 178 - height, 45, height);
      g.fillStyle(0x120f17, 0.7).fillRect(x + 17, 184 - height, 4, 5);
      g.fillStyle(0x30212a, 0.7);
    }
    g.fillStyle(0x56313a, 0.28).fillRect(160, 80, 160, 2);
  }

  private renderLobby(time: number): void {
    const loopTime = time % 24;
    const scene = loopTime < 5 ? 0 : loopTime < 10 ? 1 : loopTime < 15 ? 2 : loopTime < 21 ? 3 : 4;
    const start = [0, 5, 10, 15, 21][scene];
    const progress = loopTime - start;
    if (scene !== this.lastScene) {
      this.lastScene = scene;
      this.onLobbyScene(scene);
    }

    const lines = [
      'Di kota yang lupa cara tenang, satu amarah terbangun.',
      'Ember datang. Baginya, api adalah jawaban.',
      'Lalu tanah bergetar. Gruss tidak pernah terburu-buru.',
      'Pedang, api, dan baja. Tak ada yang mau mengalah.',
      'Siapa yang menguasai amarahnya?',
    ];
    const visible = Math.floor(progress * 18);
    this.narration.setText(lines[scene].slice(0, visible));

    const left = this.leftArt.clear();
    const right = this.rightArt.clear();
    const effects = this.embersArt.clear();
    this.drawFloatingEmbers(effects, time);

    if (this.hoveredButton === '1V1 (2 PEMAIN)') {
      drawCharacter(left, 'anger', 82, 185, 1, { t: time, attack: 0.45 });
      drawCharacter(right, 'ember', 398, 185, -1, { t: time, attack: 0.45 });
      return;
    }
    if (this.hoveredButton === 'PLAY') {
      drawCharacter(left, 'gruss', 82, 185, 1, { t: time * 0.5, attack: 0.78 });
      drawCharacter(right, 'gruss', 398, 185, -1, { t: time * 0.5, attack: 0.78 });
      this.drawEyes(right, 398, 143, 0.8);
      return;
    }

    if (scene === 0) {
      const reveal = Phaser.Math.Clamp((progress - 0.55) / 0.65, 0, 1);
      left.fillStyle(0x08070b, 0.35).fillRect(0, 82, 165, 112);
      this.drawEyes(left, 75, 146, 0.35 + Math.sin(time * 2) * 0.12);
      if (reveal > 0) {
        drawCharacter(left, 'anger', 75, 185, 1, { t: time, flash: reveal < 0.4 });
      }
    } else if (scene === 1) {
      const reveal = Phaser.Math.Clamp((progress - 2.6) / 1.1, 0, 1);
      const radius = 7 + progress * 12;
      for (let i = 0; i < 7; i += 1) {
        const angle = time * 2.4 + (i * Math.PI * 2) / 7;
        const x = 398 + Math.cos(angle) * radius;
        const y = 150 + Math.sin(angle) * radius;
        effects.fillStyle(i % 2 ? 0xff8a1f : 0xffd35a, 0.9)
          .fillCircle(x, y, 2 + reveal * 2);
      }
      if (reveal > 0) drawCharacter(right, 'ember', 398, 185, -1, { t: time, flash: reveal < 0.3 });
    } else if (scene === 2) {
      const step = Phaser.Math.Clamp(progress / 4, 0, 1);
      const x = 455 - step * 57;
      drawCharacter(right, 'gruss', x, 185, -1, { t: time * 0.45, walking: step < 0.85 });
      for (let i = 0; i < 5; i += 1) {
        const dustY = 180 - ((time * 18 + i * 13) % 34);
        const dustX = x - 17 + Math.sin(time * 2 + i) * 10;
        right.fillStyle(0xb4a39a, 0.35 - ((180 - dustY) / 34) * 0.22).fillCircle(dustX, dustY, 2 + i % 2);
      }
    } else if (scene === 3) {
      const dash = this.visualEffects ? Math.sin((progress / 6) * Math.PI * 2) : 0;
      drawCharacter(left, 'anger', 28 + Phaser.Math.Clamp(progress * 20, 0, 92), 185, 1, {
        t: time, walking: dash > 0.15, attack: dash,
      });
      drawCharacter(right, 'ember', 340, 185, 1, { t: time });
      drawCharacter(right, 'gruss', 454, 185, -1, { t: time * 0.45, attack: progress > 3.3 ? 0.8 : 0 });
      const targetX = 454;
      if (progress < 3.3) {
        right.fillStyle(0xe63b49, 0.16).fillCircle(targetX, 183, 27);
        right.lineStyle(1.5, 0xf04a56, 0.8).strokeCircle(targetX, 183, 27);
      } else {
        right.fillStyle(0x9d7bff, 0.16).fillCircle(targetX, 158, 31);
        right.lineStyle(2, 0xbca4ff, 0.85).strokeCircle(targetX, 158, 31);
        if (progress < 4.1) {
          const meteorY = 90 + ((progress - 3.3) / 0.8) * 80;
          right.fillStyle(0xff8a1f, 0.8).fillCircle(targetX, meteorY, 6);
          right.fillStyle(0xffd35a).fillCircle(targetX, meteorY, 3);
        }
      }
    } else {
      const flash = this.visualEffects && progress < 0.45
        ? 0.22 * (1 - progress / 0.45)
        : 0;
      drawCharacter(left, 'anger', 28, 185, 1, { t: time });
      drawCharacter(left, 'ember', 83, 185, 1, { t: time });
      drawCharacter(right, 'gruss', 398, 185, -1, { t: time * 0.45 });
      if (flash > 0) {
        left.fillStyle(0xffffff, flash).fillRect(0, 82, 165, 112);
        right.fillStyle(0xffffff, flash).fillRect(315, 82, 165, 112);
      }
      if (progress > 1.5) {
        const fade = Phaser.Math.Clamp((progress - 1.5) / 1.4, 0, 0.82);
        left.fillStyle(0x09090f, fade).fillRect(0, 82, 165, 112);
        right.fillStyle(0x09090f, fade).fillRect(315, 82, 165, 112);
      }
    }
  }

  private onLobbyScene(scene: number): void {
    if (scene === 2 && this.visualEffects && this.screenShake) this.cameras.main.shake(300, 0.0018);
    if (scene === 1) audioManager.playSFX('bossTelegraphRising', { volume: 0.3 });
    if (scene === 2) audioManager.playSFX('bossFootstep', { volume: 0.35 });
    if (scene === 3) {
      audioManager.playSFX('playerDodge', { volume: 0.3 });
      audioManager.playSFX('bossTelegraphRising', { volume: 0.3 });
      audioManager.playSFX('shieldRaise', { volume: 0.3 });
    }
  }

  private drawEyes(g: Phaser.GameObjects.Graphics, x: number, y: number, alpha: number): void {
    if (this.visualEffects) g.fillStyle(0xf13f4d, alpha * 0.2).fillEllipse(x + 2, y + 5, 34, 18);
    g.fillStyle(0xf13f4d, alpha).fillRect(x - 9, y, 5, 2).fillRect(x + 4, y, 5, 2);
  }

  private drawFloatingEmbers(g: Phaser.GameObjects.Graphics, time: number): void {
    if (!this.visualEffects) return;
    for (let i = 0; i < 10; i += 1) {
      const side = i % 2 === 0;
      const minX = side ? 8 : 324;
      const width = 150;
      const x = minX + ((i * 37 + Math.sin(time * 0.7 + i) * 7) % width);
      const y = 245 - ((time * (8 + (i % 4) * 2) + i * 23) % 170);
      const radius = i % 3 === 0 ? 1.6 : 1;
      g.fillStyle(i % 2 ? 0xff8a1f : 0xffd35a, 0.52).fillCircle(x, y, radius);
    }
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
      if (label === '1V1 (2 PEMAIN)' || label === 'PLAY') this.hoveredButton = label;
      background.setFillStyle(0x56303a, 1);
      this.tweens.add({ targets: [background, text], scale: 1.04, duration: 80 });
    });
    background.on('pointerout', () => {
      if (this.hoveredButton === label) this.hoveredButton = '';
      background.setFillStyle(0x281821, 0.9);
      this.tweens.add({ targets: [background, text], scale: 1, duration: 80 });
    });
    background.on('pointerdown', () => {
      if (this.transitioning) return;
      this.transitioning = true;
      audioManager.startMusic('menu');
      this.tweens.add({
        targets: [background, text],
        scale: 0.96,
        duration: 60,
        yoyo: true,
        onComplete: () => {
          this.transitioning = false;
          callback();
        },
      });
    });
    this.menuButtons.push({ background, text, callback });
    this.updateMenuFocus();
  }

  private advanceLobbyScene(): void {
    const current = this.currentTime % 24;
    const next = current < 5 ? 5 : current < 10 ? 10 : current < 15 ? 15 : current < 21 ? 21 : 24;
    this.timelineOffset += next - current;
    this.lastScene = -1;
  }

  private moveMenuFocus(step: number): void {
    if (!this.menuButtons.length) return;
    this.menuIndex = (this.menuIndex + step + this.menuButtons.length) % this.menuButtons.length;
    this.updateMenuFocus();
  }

  private updateMenuFocus(): void {
    this.menuButtons.forEach(({ background, text }, index) => {
      const active = index === this.menuIndex;
      background.setFillStyle(active ? 0x56303a : 0x281821, 0.98);
      background.setStrokeStyle(1, active ? 0xf4c2c5 : 0x77404a);
      text.setColor(active ? '#ffffff' : '#f0e9ec');
    });
  }

  private activateMenuFocus(): void {
    const item = this.menuButtons[this.menuIndex];
    if (item) item.callback();
  }

  private go(scene: string): void {
    if (this.transitioning) return;
    this.transitioning = true;
    if (scene !== 'Fight') audioManager.playSFX('uiOpen');
    this.cameras.main.fadeOut(220, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(scene);
    });
  }
}

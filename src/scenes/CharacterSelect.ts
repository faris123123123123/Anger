import Phaser from 'phaser';
import { CHARACTERS, CharacterId, drawCharacter } from '../config/characters';

const IDS = Object.keys(CHARACTERS) as CharacterId[];

export class CharacterSelect extends Phaser.Scene {
  private transitioning = false;

  constructor() { super('CharacterSelect'); }

  create(): void {
    this.transitioning = false;
    const picks: CharacterId[] = [this.registry.get('p1') ?? 'anger', this.registry.get('p2') ?? 'ember'];
    const style = { fontFamily: 'monospace', fontSize: '8px', color: '#f4edf0', align: 'center' };
    this.add.text(240, 24, 'PILIH KARAKTER', { ...style, fontSize: '16px' }).setOrigin(0.5);
    const g = this.add.graphics();
    const labels = [120, 360].map((x) => this.add.text(x, 160, '', style).setOrigin(0.5, 0));
    const render = () => {
      g.clear();
      picks.forEach((id, i) => {
        const x = i ? 360 : 120;
        g.fillStyle(0x281821).fillRect(x - 80, 50, 160, 160);
        drawCharacter(g, id, x, 142, i ? -1 : 1);
        labels[i].setText(`P${i + 1}: ${CHARACTERS[id].name}\n\n${CHARACTERS[id].info}`);
      });
    };
    const cycle = (i: number, step: number) => {
      picks[i] = IDS[(IDS.indexOf(picks[i]) + step + IDS.length) % IDS.length];
      render();
    };
    const start = () => {
      if (this.transitioning) return;
      this.transitioning = true;
      this.registry.set({ p1: picks[0], p2: picks[1] });
      this.scene.start('Versus');
    };
    const back = () => {
      if (this.transitioning) return;
      this.transitioning = true;
      this.scene.start('MainMenu');
    };
    const openSettings = () => {
      this.scene.launch('Settings', { returnScene: 'CharacterSelect', resumeScene: true });
      this.scene.pause();
    };
    const openHelp = () => {
      this.scene.launch('HowToPlay', { returnScene: 'CharacterSelect', resumeScene: true });
      this.scene.pause();
    };
    const kb = this.input.keyboard!;
    kb.addCapture(['LEFT', 'RIGHT']);
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.repeat) return;
      if (event.code === 'KeyA') cycle(0, -1);
      else if (event.code === 'KeyD') cycle(0, 1);
      else if (event.code === 'ArrowLeft') cycle(1, -1);
      else if (event.code === 'ArrowRight') cycle(1, 1);
      else if (event.code === 'Enter') start();
    };
    kb.on('keydown', onKeyDown);
    const onEscape = (event: KeyboardEvent): void => {
      if (event.code === 'Escape' && !event.repeat) back();
    };
    window.addEventListener('keydown', onEscape);
    [120, 360].forEach((x, i) => this.add.zone(x, 130, 160, 160).setInteractive({ useHandCursor: true }).on('pointerdown', () => cycle(i, 1)));
    this.add.text(48, 230, '[ MENU ]', {
      ...style, fontSize: '8px', color: '#f4c2c5',
      backgroundColor: '#39212c', padding: { x: 5, y: 4 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', back);
    this.add.text(139, 230, '[ SETTINGS ]', {
      ...style, fontSize: '8px', color: '#f4c2c5',
      backgroundColor: '#39212c', padding: { x: 5, y: 4 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', openSettings);
    const startButton = this.add.rectangle(240, 230, 106, 28, 0x56303a)
      .setStrokeStyle(1, 0xf4c2c5)
      .setInteractive({ useHandCursor: true });
    this.add.text(240, 230, '[ MULAI ]', { ...style, fontSize: '12px' }).setOrigin(0.5);
    startButton.on('pointerover', () => startButton.setFillStyle(0x77404a));
    startButton.on('pointerout', () => startButton.setFillStyle(0x56303a));
    startButton.on('pointerdown', start);
    this.add.text(360, 230, '[ HOW TO PLAY ]', {
      ...style, fontSize: '7px', color: '#f4c2c5',
      backgroundColor: '#39212c', padding: { x: 5, y: 4 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', openHelp);
    this.add.text(240, 254, 'P1: A/D · P2: ←/→ · klik kartu · ENTER mulai · klik MENU', { ...style, color: '#928b9a', fontSize: '7px' }).setOrigin(0.5);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      kb.removeCapture(['LEFT', 'RIGHT']);
      kb.off('keydown', onKeyDown);
      window.removeEventListener('keydown', onEscape);
    });
    render();
  }
}

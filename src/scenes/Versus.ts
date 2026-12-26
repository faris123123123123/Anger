import Phaser from 'phaser';
import { CHARACTERS, CharacterId, drawCharacter } from '../config/characters';
import { audioManager } from '../systems/AudioManager';
import { settingsManager } from '../systems/SettingsManager';

type Fighter = {
  id: CharacterId; name: string; x: number; y: number; vy: number; face: number;
  hp: number; energy: number; cd: number; special: number; swing: number; hurt: number; walking: boolean;
  keys: Record<string, Phaser.Input.Keyboard.Key>;
};
type Ball = { x: number; y: number; dir: number; owner: Fighter; big: boolean };

const FLOOR = 220;
const COUNTDOWN_DURATION = 4;

export class Versus extends Phaser.Scene {
  private fighters: Fighter[] = [];
  private balls: Ball[] = [];
  private g!: Phaser.GameObjects.Graphics;
  private hud!: Phaser.GameObjects.Text;
  private countdownText!: Phaser.GameObjects.Text;
  private countdownRemaining = COUNTDOWN_DURATION;
  private over = false;
  private time0 = 0;
  private lastCount = '';

  constructor() { super('Versus'); }

  create(): void {
    const controls = settingsManager.getVersusControls();
    const make = (id: CharacterId, x: number, face: number, map: Record<string, string>): Fighter => ({
      id, name: CHARACTERS[id].name, x, face, y: FLOOR, vy: 0, hp: 100, energy: 0, cd: 0, special: 0, swing: 0, hurt: 0, walking: false,
      keys: this.input.keyboard!.addKeys(map) as Fighter['keys'],
    });
    this.over = false;
    this.lastCount = '';
    audioManager.startMusic('boss');
    this.balls = [];
    this.countdownRemaining = COUNTDOWN_DURATION;
    this.fighters = [
      make(this.registry.get('p1') ?? 'anger', 110, 1, {
        left: controls.p1Left, right: controls.p1Right, jump: controls.p1Jump,
        hit: controls.p1Hit, skill: controls.p1Skill, ult: controls.p1Ult,
      }),
      make(this.registry.get('p2') ?? 'ember', 370, -1, {
        left: controls.p2Left, right: controls.p2Right, jump: controls.p2Jump,
        hit: controls.p2Hit, skill: controls.p2Skill, ult: controls.p2Ult,
      }),
    ];
    this.g = this.add.graphics();
    this.hud = this.add.text(240, 34, '', { fontFamily: 'monospace', fontSize: '8px', color: '#f4edf0', align: 'center' }).setOrigin(0.5, 0);
    this.add.text(240, 246,
      `P1 ${controls.p1Left}/${controls.p1Right} MOVE · ${controls.p1Jump} JUMP · ${controls.p1Hit} HIT · ${controls.p1Skill} SKILL · ${controls.p1Ult} ULT\nP2 ${controls.p2Left}/${controls.p2Right} MOVE · ${controls.p2Jump} JUMP · ${controls.p2Hit} HIT · ${controls.p2Skill} SKILL · ${controls.p2Ult} ULT\nR REMATCH · C CHARACTERS · CLICK MENU / ESC`,
      { fontFamily: 'monospace', fontSize: '6px', color: '#928b9a', align: 'center', lineSpacing: 1 },
    ).setOrigin(0.5);
    this.add.text(462, 44, 'MENU', {
      fontFamily: 'monospace', fontSize: '7px', color: '#f4c2c5',
      backgroundColor: '#39212c', padding: { x: 4, y: 3 },
    }).setOrigin(1, 0).setDepth(3).setInteractive({ useHandCursor: true })
      .on('pointerdown', this.onMenuKey);
    this.countdownText = this.add.text(240, 112, '3', {
      fontFamily: 'monospace', fontSize: '28px', color: '#ffffff', align: 'center',
      stroke: '#120d14', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(2);
    const keyboard = this.input.keyboard!;
    keyboard.addCapture(['LEFT', 'RIGHT', 'UP', 'DOWN', 'SPACE']);
    keyboard.on('keydown-ESC', this.onMenuKey, this);
    keyboard.on('keydown-R', this.onRematchKey, this);
    keyboard.on('keydown-C', this.onCharactersKey, this);
    window.addEventListener('blur', this.releaseKeys);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown, this);
  }

  update(_t: number, delta: number): void {
    const dt = Math.min(delta, 33) / 1000;
    if (!this.over) {
      if (this.countdownRemaining > 0) {
        this.countdownRemaining = Math.max(0, this.countdownRemaining - dt);
      } else {
        this.fighters.forEach((f, i) => this.step(f, this.fighters[1 - i], dt));
        this.balls = this.balls.filter((b) => {
          b.x += b.dir * (b.big ? 190 : 230) * dt;
          const foe = this.fighters.find((f) => f !== b.owner)!;
          // Bola biasa bisa dilompati; ultimate lebih tinggi.
          if (Math.abs(b.x - foe.x) < (b.big ? 22 : 12) && foe.y - b.y < (b.big ? 56 : 40) && foe.y > b.y - 10) {
            this.damage(foe, b.big ? 26 : 10, b.dir);
            return false;
          }
          return b.x > -30 && b.x < 510;
        });
        this.checkWinner();
      }
    }
    this.time0 += dt;
    this.draw();
    this.updateCountdownText();
  }

  private step(f: Fighter, foe: Fighter, dt: number): void {
    const down = Phaser.Input.Keyboard.JustDown;
    f.cd -= dt; f.special -= dt; f.swing -= dt; f.hurt -= dt;
    f.energy = Math.min(100, f.energy + 4 * dt);

    const move = Number(f.keys.right.isDown) - Number(f.keys.left.isDown);
    f.walking = move !== 0 && f.y >= FLOOR;
    if (move) f.face = move;
    f.x = Phaser.Math.Clamp(f.x + move * 100 * dt, 16, 464);
    if (down(f.keys.jump) && f.y >= FLOOR) { f.vy = -250; audioManager.playSFX('playerDodge'); }
    f.vy += 680 * dt;
    f.y = Math.min(FLOOR, f.y + f.vy * dt);

    if (down(f.keys.hit) && f.cd <= 0) {
      f.cd = 0.45; f.swing = 0.22;
      audioManager.playSFX('playerLightAttack');
      if (this.inReach(f, foe, 44)) this.damage(foe, 8, f.face);
    }
    if (down(f.keys.skill) && f.special <= 0) {
      f.special = 1.5; f.swing = 0.22;
      audioManager.playSFX('bossAttackSweep');
      this.balls.push({ x: f.x + f.face * 14, y: f.y - 2, dir: f.face, owner: f, big: false });
    }
    if (down(f.keys.ult) && f.energy >= 100) {
      f.energy = 0; f.swing = 0.35;
      audioManager.playSFX('bossPhaseTransition');
      this.cameras.main.shake(180, 0.008);
      this.balls.push({ x: f.x + f.face * 20, y: f.y, dir: f.face, owner: f, big: true });
    }
  }

  private inReach(f: Fighter, foe: Fighter, range: number): boolean {
    const gap = (foe.x - f.x) * f.face;
    return gap > -8 && gap < range && Math.abs(f.y - foe.y) < 36;
  }

  private damage(f: Fighter, amount: number, dir: number): void {
    if (f.hurt > 0) return;
    f.hp -= amount; f.hurt = 0.3;
    audioManager.playSFX(amount > 20 ? 'playerHeavyDamage' : 'playerDamage');
    this.cameras.main.shake(70, 0.004);
    f.x = Phaser.Math.Clamp(f.x + dir * 14, 16, 464);
    f.energy = Math.min(100, f.energy + amount);
    const attacker = this.fighters.find((o) => o !== f)!;
    attacker.energy = Math.min(100, attacker.energy + amount * 1.2);
  }

  private checkWinner(): void {
    const [a, b] = this.fighters;
    if (a.hp > 0 && b.hp > 0) return;
    this.over = true;
    audioManager.playSFX('bossDefeat');
    const result = a.hp <= 0 && b.hp <= 0 ? 'SERI' : `${a.hp > 0 ? a.name : b.name} MENANG`;
    this.add.text(240, 108, result, {
      fontFamily: 'monospace', fontSize: '16px', color: '#ffffff', align: 'center',
      stroke: '#120d14', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(2);
    this.makeWinnerButton(115, 145, 'R REMATCH', () => this.scene.restart());
    this.makeWinnerButton(240, 145, 'C CHARACTERS', () => this.scene.start('CharacterSelect'));
    this.makeWinnerButton(365, 145, 'ESC MENU', () => this.scene.start('MainMenu'));
  }

  private makeWinnerButton(x: number, y: number, label: string, callback: () => void): void {
    this.add.text(x, y, label, {
      fontFamily: 'monospace', fontSize: '8px', color: '#f4c2c5', align: 'center',
      backgroundColor: '#39212c', padding: { x: 5, y: 5 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true })
      .on('pointerdown', callback);
  }

  private updateCountdownText(): void {
    const countdown = this.countdownRemaining;
    const text = countdown <= 0 ? '' : countdown > 3 ? '3' : countdown > 2 ? '2' : countdown > 1 ? '1' : 'FIGHT';
    if (text && text !== this.lastCount) audioManager.playSFX(text === 'FIGHT' ? 'counterOpportunity' : 'uiClick');
    this.lastCount = text;
    this.countdownText.setText(text).setVisible(text.length > 0);
  }

  private readonly onMenuKey = (): void => {
    this.scene.start('MainMenu');
  };

  private readonly onRematchKey = (): void => {
    if (this.over) this.scene.restart();
  };

  private readonly onCharactersKey = (): void => {
    if (this.over) this.scene.start('CharacterSelect');
  };

  private readonly releaseKeys = (): void => {
    this.input.keyboard?.resetKeys();
  };

  private readonly onVisibilityChange = (): void => {
    if (document.hidden) this.releaseKeys();
  };

  private onShutdown(): void {
    const keyboard = this.input.keyboard;
    keyboard?.off('keydown-ESC', this.onMenuKey, this);
    keyboard?.off('keydown-R', this.onRematchKey, this);
    keyboard?.off('keydown-C', this.onCharactersKey, this);
    keyboard?.resetKeys();
    keyboard?.removeCapture(['LEFT', 'RIGHT', 'UP', 'DOWN', 'SPACE']);
    window.removeEventListener('blur', this.releaseKeys);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
  }

  private draw(): void {
    const g = this.g.clear();
    g.fillStyle(0x17121d).fillRect(0, 0, 480, 270);
    g.fillStyle(0x211923).fillRect(0, FLOOR, 480, 50);
    this.fighters.forEach((f, i) => {
      const x = Math.round(f.x), y = Math.round(f.y);
      const attack = Math.max(0, Math.min(1, f.swing / 0.22));
      g.fillStyle(0x000000, 0.35).fillEllipse(x, FLOOR + 3, 30, 6);
      drawCharacter(g, f.id, x, y, f.face, { t: this.time0, walking: f.walking, attack, flash: f.hurt > 0.2 });
      if (attack > 0) {
        const mid = f.face > 0 ? 0 : Math.PI;
        g.lineStyle(5 * attack, CHARACTERS[f.id].fx, attack).beginPath();
        g.arc(x + f.face * 10, y - 22, 30, mid - 1.1, mid + 0.9).strokePath();
      }
      const left = i === 0 ? 12 : 288;
      g.fillStyle(0x39212c).fillRect(left, 14, 180, 8).fillRect(left, 25, 180, 3);
      g.fillStyle(0xc9434c).fillRect(left, 14, 1.8 * Math.max(0, f.hp), 8);
      g.fillStyle(f.energy >= 100 ? 0xffffff : 0xffc23d).fillRect(left, 25, 1.8 * f.energy, 3);
    });
    this.balls.forEach((b) => {
      const r = (b.big ? 20 : 7) + Math.sin(this.time0 * 30);
      const color = CHARACTERS[b.owner.id].fx;
      g.fillStyle(color, 0.35).fillCircle(b.x - b.dir * r, b.y - 22, r * 0.7);
      g.fillStyle(color).fillCircle(b.x, b.y - 22, r);
      g.fillStyle(0xffffff, 0.8).fillCircle(b.x + b.dir * 2, b.y - 22, r / 3);
    });
    this.hud.setText(`P1 ${this.fighters[0].name}            vs            P2 ${this.fighters[1].name}`);
  }
}

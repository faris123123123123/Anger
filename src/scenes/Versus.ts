import Phaser from 'phaser';
import { CHARACTERS, CharacterId, drawCharacter } from '../config/characters';
import { settingsManager } from '../systems/SettingsManager';

type Fighter = {
  id: CharacterId; name: string; speed: number; fire: boolean; x: number; y: number; vy: number; face: number;
  hp: number; energy: number; cd: number; special: number; swing: number; burn: number; hurt: number;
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

  constructor() { super('Versus'); }

  create(): void {
    const controls = settingsManager.getVersusControls();
    const make = (id: CharacterId, x: number, face: number, map: Record<string, string>): Fighter => ({
      id, name: CHARACTERS[id].name, fire: CHARACTERS[id].fire, speed: CHARACTERS[id].speed, x, face, y: FLOOR, vy: 0, hp: 100, energy: 0, cd: 0, special: 0, swing: 0, burn: 0, hurt: 0,
      keys: this.input.keyboard!.addKeys(map) as Fighter['keys'],
    });
    this.over = false;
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
            this.damage(foe, b.big ? 28 : 10, b.dir, b.big ? 3 : 1.5);
            return false;
          }
          return b.x > -30 && b.x < 510;
        });
        this.checkWinner();
      }
    }
    this.draw();
    this.updateCountdownText();
  }

  private step(f: Fighter, foe: Fighter, dt: number): void {
    const down = Phaser.Input.Keyboard.JustDown;
    f.cd -= dt; f.special -= dt; f.swing -= dt; f.hurt -= dt;
    if (f.burn > 0) { f.burn -= dt; f.hp -= 3 * dt; }
    f.energy = Math.min(100, f.energy + 4 * dt);

    const move = Number(f.keys.right.isDown) - Number(f.keys.left.isDown);
    if (move) f.face = move;
    f.x = Phaser.Math.Clamp(f.x + move * f.speed * dt, 16, 464);
    if (down(f.keys.jump) && f.y >= FLOOR) f.vy = -250;
    f.vy += 680 * dt;
    f.y = Math.min(FLOOR, f.y + f.vy * dt);

    if (down(f.keys.hit) && f.cd <= 0) {
      f.cd = 0.45; f.swing = 0.15;
      if (this.inReach(f, foe, 40)) this.damage(foe, f.fire ? 6 : 9, f.face, f.fire ? 2 : 0);
    }
    if (down(f.keys.skill) && f.special <= 0) {
      if (f.fire) {
        f.special = 1.4;
        this.balls.push({ x: f.x + f.face * 14, y: f.y - 2, dir: f.face, owner: f, big: false });
      } else {
        // Anger: terjangan pedang.
        f.special = 2; f.swing = 0.25;
        const from = f.x;
        f.x = Phaser.Math.Clamp(f.x + f.face * 75, 16, 464);
        if (foe.x >= Math.min(from, f.x) - 20 && foe.x <= Math.max(from, f.x) + 20 && Math.abs(f.y - foe.y) < 36) this.damage(foe, 12, f.face, 0);
      }
    }
    if (down(f.keys.ult) && f.energy >= 100) {
      f.energy = 0; f.swing = 0.35;
      this.cameras.main.shake(180, 0.008);
      if (f.fire) this.balls.push({ x: f.x + f.face * 20, y: f.y, dir: f.face, owner: f, big: true });
      else if (this.inReach(f, foe, 80)) this.damage(foe, 30, f.face, 0);
    }
  }

  private inReach(f: Fighter, foe: Fighter, range: number): boolean {
    const gap = (foe.x - f.x) * f.face;
    return gap > -8 && gap < range && Math.abs(f.y - foe.y) < 36;
  }

  private damage(f: Fighter, amount: number, dir: number, burn: number): void {
    if (f.hurt > 0) return;
    f.hp -= amount; f.hurt = 0.3; f.burn = Math.max(f.burn, burn);
    f.x = Phaser.Math.Clamp(f.x + dir * 14, 16, 464);
    f.energy = Math.min(100, f.energy + amount);
    const attacker = this.fighters.find((o) => o !== f)!;
    attacker.energy = Math.min(100, attacker.energy + amount * 1.2);
  }

  private checkWinner(): void {
    const [a, b] = this.fighters;
    if (a.hp > 0 && b.hp > 0) return;
    this.over = true;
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
      drawCharacter(g, f.id, x, y, f.face, f.hurt > 0.2);
      if (f.swing > 0) g.fillStyle(f.fire ? 0xff8a1f : 0xd8d1c4, 0.9).fillRect(f.face > 0 ? x + 9 : x - 39, y - 26, 30, 6);
      if (f.burn > 0) g.fillStyle(0xffa51f).fillRect(x - 12, y - 22, 3, 7).fillRect(x + 9, y - 32, 3, 7);
      const left = i === 0 ? 12 : 288;
      g.fillStyle(0x39212c).fillRect(left, 14, 180, 8).fillRect(left, 25, 180, 3);
      g.fillStyle(0xc9434c).fillRect(left, 14, 1.8 * Math.max(0, f.hp), 8);
      g.fillStyle(f.energy >= 100 ? 0xffffff : 0xffc23d).fillRect(left, 25, 1.8 * f.energy, 3);
    });
    this.balls.forEach((b) => {
      const r = b.big ? 20 : 7;
      g.fillStyle(0xe4621f).fillCircle(b.x, b.y - 22, r);
      g.fillStyle(0xffd35a).fillCircle(b.x + b.dir * 2, b.y - 22, r / 2);
    });
    this.hud.setText(`P1 ${this.fighters[0].name}            vs            P2 ${this.fighters[1].name}`);
  }
}

import Phaser from 'phaser';
import { PLAYER, ATTACKS, DODGE, BOSS, BOSS_ATTACKS } from '../config/balance';

type Move = { startup: number; active: number; recovery: number; damage: number; range: number };
type State = 'IDLE' | 'STARTUP' | 'ACTIVE' | 'RECOVERY';
interface Fighter { x: number; hp: number; face: number; state: State; t: number; move?: Move; hit: boolean; flash: number; hurt: number; push: number }
const fighter = (x: number, hp: number, face: number): Fighter => ({ x, hp, face, state: 'IDLE', t: 0, hit: false, flash: 0, hurt: 0, push: 0 });
const FLOOR = 220, BUFFER = 180, BODY_GAP = 24;

export class Fight extends Phaser.Scene {
  private p!: Fighter; private b!: Fighter;
  private queued?: 'light' | 'heavy' | 'dodge'; private queuedFor = 0; private freeze = 0; private stamina = 0; private rest = 0; private dodge = 0; private dodgeDir = 1; private spent = 0; private over = false;
  private g!: Phaser.GameObjects.Graphics; private msg!: Phaser.GameObjects.Text;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;

  create() {
    this.p = fighter(120, PLAYER.hp, 1); this.b = fighter(360, BOSS.hp, -1);
    this.stamina = PLAYER.stamina; this.rest = 1200; this.dodge = 0; this.over = false; this.freeze = 0; this.queued = undefined;
    this.g = this.add.graphics();
    this.add.text(10, 4, 'ANGER', { fontSize: '10px' });
    this.add.text(470, 4, 'GRUSS', { fontSize: '10px' }).setOrigin(1, 0);
    this.add.text(240, 252, 'A/D move   J light   K heavy   SPACE dodge   R retry', { fontSize: '9px', color: '#8a85a0' }).setOrigin(0.5);
    this.msg = this.add.text(240, 90, '', { fontSize: '20px' }).setOrigin(0.5);
    this.keys = this.input.keyboard!.addKeys('A,D,LEFT,RIGHT,J,K,SPACE,R') as Fight['keys'];
  }

  private start(f: Fighter, move: Move) { f.move = move; f.state = 'STARTUP'; f.t = move.startup; f.hit = false; }

  // Advances one attack and registers at most one hit per swing.
  private step(f: Fighter, foe: Fighter, dt: number, immune: boolean) {
    if (f.state === 'IDLE' || !f.move) return;
    const gap = (foe.x - f.x) * f.face;
    if (f.state === 'ACTIVE' && !f.hit && !immune && gap > -10 && gap < f.move.range) {
      f.hit = true; foe.hp = Math.max(0, foe.hp - f.move.damage); foe.flash = 120;
      this.cameras.main.shake(90, f.move.damage / 4000);
      this.freeze = 40 + f.move.damage * 2; foe.push = f.face * f.move.damage * (foe === this.p ? 9 : 3);
      if (foe === this.p) { foe.state = 'IDLE'; foe.hurt = 260; this.queued = undefined; }
    }
    f.t -= dt;
    if (f.t > 0) return;
    if (f.state === 'STARTUP') { f.state = 'ACTIVE'; f.t = f.move.active; }
    else if (f.state === 'ACTIVE') { f.state = 'RECOVERY'; f.t = f.move.recovery; }
    else f.state = 'IDLE';
  }

  update(time: number, delta: number) {
    const k = this.keys, p = this.p, b = this.b, dt = Math.min(delta, 33), down = Phaser.Input.Keyboard.JustDown;
    if (down(k.R)) { this.scene.restart(); return; }
    if (this.over) return;
    const dir = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0);
    const light = down(k.J), heavy = down(k.K), evade = down(k.SPACE);
    const pressed = evade ? 'dodge' : heavy ? 'heavy' : light ? 'light' : undefined;
    if (pressed) { this.queued = pressed; this.queuedFor = BUFFER; } else if ((this.queuedFor -= dt) <= 0) this.queued = undefined;
    if (this.freeze > 0) { this.freeze -= dt; return; }
    for (const f of [p, b]) { f.x += f.push * dt / 1000; f.push *= Math.pow(0.85, dt / 16); f.hurt -= dt; }
    if (this.dodge > 0) { this.dodge -= dt; if (this.dodge > 0) p.x += this.dodgeDir * DODGE.speed * dt / 1000; }
    else if (p.state === 'IDLE' && p.hurt <= 0 && this.dodge <= -DODGE.recovery) {
      const atk = this.queued === 'heavy' ? ATTACKS.heavy : this.queued === 'light' ? ATTACKS.light : undefined;
      if (this.queued === 'dodge' && this.stamina >= DODGE.cost) { this.stamina -= DODGE.cost; this.spent = time; this.dodge = DODGE.time; this.dodgeDir = dir || -p.face; this.queued = undefined; }
      else if (atk && this.stamina >= atk.cost) { this.stamina -= atk.cost; this.spent = time; p.face = b.x > p.x ? 1 : -1; this.start(p, atk); this.queued = undefined; }
      else { p.x += dir * PLAYER.speed * dt / 1000; p.face = b.x > p.x ? 1 : -1; }
    } else this.dodge -= dt;
    if (time - this.spent > PLAYER.regenDelay) this.stamina = Math.min(PLAYER.stamina, this.stamina + PLAYER.regen * dt / 1000);

    if (b.state === 'IDLE') {
      b.face = p.x > b.x ? 1 : -1;
      const gap = Math.abs(p.x - b.x);
      if (gap > 60) b.x += b.face * BOSS.speed * dt / 1000;
      this.rest -= dt;
      const canOverhead = gap < BOSS_ATTACKS.overhead.range - 6, canSweep = gap < BOSS_ATTACKS.sweep.range - 10;
      if (this.rest <= 0 && canSweep) {
        this.start(b, canOverhead && Math.random() < 0.55 ? BOSS_ATTACKS.overhead : BOSS_ATTACKS.sweep);
        this.rest = BOSS.rest;
      }
    }
    if (this.dodge <= 0 && Math.abs(p.x - b.x) < BODY_GAP) p.x = b.x + (p.x < b.x ? -1 : 1) * BODY_GAP;
    p.x = Phaser.Math.Clamp(p.x, 16, 464); b.x = Phaser.Math.Clamp(b.x, 30, 450);
    // Against a wall there is no room on that side, so move the player across.
    if (this.dodge <= 0 && Math.abs(p.x - b.x) < BODY_GAP) p.x = b.x + (b.x < 240 ? 1 : -1) * BODY_GAP;
    const immune = this.dodge > DODGE.time - DODGE.invulnerable;
    this.step(p, b, dt, false); this.step(b, p, dt, immune);
    p.flash -= dt; b.flash -= dt;
    if (p.hp === 0 || b.hp === 0) { this.over = true; this.msg.setText(b.hp === 0 ? 'GRUSS IS DOWN\nR to retry' : 'DEFEATED\nR to retry').setAlign('center'); }
    this.draw(time);
  }

  // Placeholder pixel art drawn in code, to be replaced by sprite sheets.
  private body(f: Fighter, s: number, color: number, time: number, axe: boolean) {
    const g = this.g, c = f.flash > 0 ? 0xffffff : color, bob = f.state === 'IDLE' ? Math.round(Math.sin(time / 260)) : 0;
    const y = FLOOR - 36 * s + bob;
    g.fillStyle(c).fillRect(f.x - 7 * s, y + 10 * s, 14 * s, 16 * s).fillRect(f.x - 5 * s, y, 10 * s, 10 * s);
    g.fillStyle(0x2a2438).fillRect(f.x - 6 * s, y + 26 * s, 4 * s, 10 * s - bob).fillRect(f.x + 2 * s, y + 26 * s, 4 * s, 10 * s - bob);
    const sweep = f.move === BOSS_ATTACKS.sweep;
    // Angles for wind-up, strike and recovery. Overhead goes up then down; sweep goes behind then across.
    const [wind, strike, after] = sweep ? [3.0, 0.1, -0.3] : axe ? [-1.6, 0.75, 0.85] : [-2.2, 0.2, 0.8];
    const a = f.state === 'STARTUP' ? wind : f.state === 'ACTIVE' ? strike : f.state === 'RECOVERY' ? after : -0.9;
    const len = (axe ? 34 : 24) * s, hx = f.x + f.face * 7 * s, hy = y + 16 * s;
    const tx = hx + Math.cos(a) * len * f.face, ty = hy + Math.sin(a) * len;
    g.lineStyle(axe ? 4 : 3, axe ? 0x7a5a3a : 0xd8dbe8).lineBetween(hx, hy, tx, ty);
    if (axe) g.fillStyle(0xb8bccb).fillRect(tx - 7, ty - 7, 14, 14);
  }

  private bar(x: number, y: number, w: number, v: number, color: number) {
    this.g.fillStyle(0x2a2438).fillRect(x, y, w, 6).fillStyle(color).fillRect(x, y, w * v, 6);
  }

  private draw(time: number) {
    const g = this.g.clear();
    g.fillStyle(0x221d31);
    for (let x = 0; x < 480; x += 64) g.fillRect(x + 8, 110 + (x % 128) / 4, 40, 110);
    g.fillStyle(0x0b0a10).fillRect(0, FLOOR, 480, 50);
    if (this.b.state === 'STARTUP') {
      const m = this.b.move!, sw = m === BOSS_ATTACKS.sweep;
      // Red floor strip = overhead. Orange band at waist height = sweep.
      g.fillStyle(sw ? 0xff9f1a : 0xff3b30, 0.35).fillRect(this.b.x, sw ? FLOOR - 28 : FLOOR - 4, this.b.face * m.range, sw ? 8 : 4);
    }
    this.body(this.p, 1, this.dodge > 0 ? 0x6fa8ff : 0xc0392b, time, false);
    this.body(this.b, 1.6, 0x5b6470, time, true);
    this.bar(10, 18, 150, this.p.hp / PLAYER.hp, 0xe04848);
    this.bar(10, 27, 110, this.stamina / PLAYER.stamina, 0x4ec26b);
    this.bar(290, 18, 180, this.b.hp / BOSS.hp, 0xb03060);
  }
}

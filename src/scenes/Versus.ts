import Phaser from 'phaser';
import {
  CHARACTERS,
  CharacterId,
  drawCharacter,
  VERSUS_RULES,
  VERSUS_STATS,
} from '../config/characters';
import { audioManager } from '../systems/AudioManager';
import { settingsManager } from '../systems/SettingsManager';
import { GamepadInput } from '../systems/GamepadInput';
import type { VersusControllerAction } from '../systems/GamepadInput';

type Fighter = {
  id: CharacterId;
  name: string;
  x: number;
  y: number;
  vy: number;
  face: number;
  hp: number;
  energy: number;
  lightCooldown: number;
  skillCooldown: number;
  lightWindup: number;
  dashRemaining: number;
  dashHitRegistered: boolean;
  comboElapsed: number;
  comboHits: number;
  rageRemaining: number;
  shieldRemaining: number;
  shieldCooldown: number;
  quakeRemaining: number;
  swing: number;
  swingDuration: number;
  hurt: number;
  walking: boolean;
  keys: Record<string, Phaser.Input.Keyboard.Key>;
  controller?: GamepadInput;
  controllerSlot: 'p1' | 'p2';
};

type Projectile =
  | { kind: 'fireball'; x: number; y: number; dir: number; owner: Fighter }
  | {
      kind: 'meteor';
      targetX: number;
      y: number;
      elapsed: number;
      phase: 'warning' | 'falling' | 'impact';
      owner: Fighter;
    };

const FLOOR = 220;
const COUNTDOWN_DURATION = 4;

export class Versus extends Phaser.Scene {
  private fighters: Fighter[] = [];
  private projectiles: Projectile[] = [];
  private g!: Phaser.GameObjects.Graphics;
  private hud!: Phaser.GameObjects.Text;
  private countdownText!: Phaser.GameObjects.Text;
  private countdownRemaining = COUNTDOWN_DURATION;
  private over = false;
  private paused = false;
  private pauseObjects: Phaser.GameObjects.GameObject[] = [];
  private time0 = 0;
  private lastCount = '';

  constructor() { super('Versus'); }

  create(): void {
    const controls = settingsManager.getVersusControls();
    const make = (
      id: CharacterId,
      x: number,
      face: number,
      map: Record<string, string>,
      controllerSlot: 'p1' | 'p2',
      controllerIndex: number,
    ): Fighter => ({
      id,
      name: CHARACTERS[id].name,
      x,
      face,
      y: FLOOR,
      vy: 0,
      hp: VERSUS_RULES.hp,
      energy: 0,
      lightCooldown: 0,
      skillCooldown: 0,
      lightWindup: 0,
      dashRemaining: 0,
      dashHitRegistered: false,
      comboElapsed: 0,
      comboHits: 0,
      rageRemaining: 0,
      shieldRemaining: 0,
      shieldCooldown: 0,
      quakeRemaining: 0,
      swing: 0,
      swingDuration: 0,
      hurt: 0,
      walking: false,
      keys: this.input.keyboard!.addKeys(map) as Fighter['keys'],
      controllerSlot,
      controller: new GamepadInput(this, controllerIndex),
    });

    this.over = false;
    this.paused = false;
    this.clearPause();
    this.time0 = 0;
    this.lastCount = '';
    this.projectiles = [];
    this.countdownRemaining = COUNTDOWN_DURATION;
    audioManager.startMusic('boss');
    this.fighters = [
      make(this.registry.get('p1') ?? 'anger', 110, 1, {
        left: controls.p1Left, right: controls.p1Right, jump: controls.p1Jump,
        hit: controls.p1Hit, skill: controls.p1Skill, ult: controls.p1Ult,
      }, 'p1', 0),
      make(this.registry.get('p2') ?? 'ember', 370, -1, {
        left: controls.p2Left, right: controls.p2Right, jump: controls.p2Jump,
        hit: controls.p2Hit, skill: controls.p2Skill, ult: controls.p2Ult,
      }, 'p2', 1),
    ];
    this.g = this.add.graphics();
    this.hud = this.add.text(240, 34, '', {
      fontFamily: 'monospace', fontSize: '8px', color: '#f4edf0', align: 'center',
    }).setOrigin(0.5, 0);
    this.add.text(240, 246,
      `P1 ${controls.p1Left}/${controls.p1Right} MOVE · ${controls.p1Jump} JUMP · ${controls.p1Hit} HIT · ${controls.p1Skill} SKILL · ${controls.p1Ult} ULT\nP2 ${controls.p2Left}/${controls.p2Right} MOVE · ${controls.p2Jump} JUMP · ${controls.p2Hit} HIT · ${controls.p2Skill} SKILL · ${controls.p2Ult} ULT\nR REMATCH · C CHARACTERS · CLICK MENU / ESC`,
      { fontFamily: 'monospace', fontSize: '6px', color: '#928b9a', align: 'center', lineSpacing: 1 },
    ).setOrigin(0.5);
    this.add.text(462, 44, 'MENU', {
      fontFamily: 'monospace', fontSize: '7px', color: '#f4c2c5',
      backgroundColor: '#39212c', padding: { x: 4, y: 3 },
    }).setOrigin(1, 0).setDepth(3).setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.onMenuKey());
    this.countdownText = this.add.text(240, 112, '3', {
      fontFamily: 'monospace', fontSize: '28px', color: '#ffffff', align: 'center',
      stroke: '#120d14', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(2);

    const keyboard = this.input.keyboard!;
    keyboard.addCapture(['LEFT', 'RIGHT', 'UP', 'DOWN', 'SPACE']);
    keyboard.on('keydown', this.onKeyboardCommand, this);
    window.addEventListener('keydown', this.onEscape);
    window.addEventListener('blur', this.releaseKeys);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown, this);
  }

  update(_t: number, delta: number): void {
    if (!this.paused && this.fighters.some((fighter) => fighter.controller?.pausePressed())) {
      this.openPause();
      return;
    }
    if (this.paused) {
      if (this.fighters.some((fighter) => fighter.controller?.pausePressed())) {
        this.closePause();
      }
      this.draw();
      return;
    }
    const dt = Math.min(delta, 33) / 1000;
    if (!this.over) {
      if (this.countdownRemaining > 0) {
        this.countdownRemaining = Math.max(0, this.countdownRemaining - dt);
      } else {
        this.fighters.forEach((fighter, i) => this.step(fighter, this.fighters[1 - i], dt));
        this.updateProjectiles(dt);
        this.checkWinner();
      }
      this.time0 += dt;
    }
    this.draw();
    this.updateCountdownText();
  }

  private step(f: Fighter, foe: Fighter, dt: number): void {
    const down = Phaser.Input.Keyboard.JustDown;
    const controllerPressed = (action: VersusControllerAction): boolean =>
      f.controller?.consumeVersusPressed(f.controllerSlot, action) ?? false;
    f.lightCooldown = Math.max(0, f.lightCooldown - dt);
    f.skillCooldown = Math.max(0, f.skillCooldown - dt);
    f.shieldCooldown = Math.max(0, f.shieldCooldown - dt);
    f.hurt = Math.max(0, f.hurt - dt);
    f.swing = Math.max(0, f.swing - dt);

    const rageWasActive = f.rageRemaining > 0;
    if (rageWasActive) f.rageRemaining = Math.max(0, f.rageRemaining - dt);
    if (!rageWasActive) f.energy = Math.min(100, f.energy + VERSUS_RULES.energyRegen * dt);

    const shieldWasActive = f.shieldRemaining > 0;
    if (shieldWasActive) {
      f.shieldRemaining = Math.max(0, f.shieldRemaining - dt);
      if (f.shieldRemaining === 0) f.shieldCooldown = VERSUS_STATS.gruss.shieldCooldown;
    }

    const quakeWasActive = f.quakeRemaining > 0;
    if (quakeWasActive) {
      f.quakeRemaining = Math.max(0, f.quakeRemaining - dt);
      if (f.quakeRemaining === 0) this.resolveQuake(f, foe);
    }

    if (f.lightWindup > 0) {
      f.lightWindup = Math.max(0, f.lightWindup - dt);
      if (f.lightWindup === 0) {
        f.swing = VERSUS_STATS.gruss.lightAnimationDuration;
        f.swingDuration = VERSUS_STATS.gruss.lightAnimationDuration;
        audioManager.playSFX('playerHeavyAttack');
        if (this.inReach(f, foe, VERSUS_STATS.gruss.lightRange)) {
          this.damage(foe, VERSUS_STATS.gruss.lightDamage, f.face);
        }
      }
    }

    if (f.id === 'anger' && f.comboHits > 0 && f.comboHits < VERSUS_STATS.anger.skillHits) {
      f.comboElapsed += dt;
      const nextHitAt = (f.comboHits * VERSUS_STATS.anger.skillDuration) / VERSUS_STATS.anger.skillHits;
      if (f.comboElapsed >= nextHitAt) this.resolveAngerComboHit(f, foe);
    }

    if (shieldWasActive || quakeWasActive) {
      f.walking = false;
      return;
    }

    if (f.dashRemaining > 0) {
      const previousX = f.x;
      const dashStep = VERSUS_STATS.anger.dashDistance *
        (Math.min(dt, f.dashRemaining) / VERSUS_STATS.anger.dashDuration);
      f.x = Phaser.Math.Clamp(f.x + f.face * dashStep, 16, 464);
      f.dashRemaining = Math.max(0, f.dashRemaining - dt);
      f.walking = false;
      const crossedFoe =
        (foe.x - previousX) * f.face >= -VERSUS_STATS.anger.dashHitMargin &&
        (foe.x - f.x) * f.face <= VERSUS_STATS.anger.dashHitMargin;
      if (!f.dashHitRegistered && crossedFoe && Math.abs(f.y - foe.y) < 36) {
        f.dashHitRegistered = true;
        this.damage(foe, VERSUS_STATS.anger.lightDamage, f.face);
      }
      return;
    }

    if ((down(f.keys.skill) || controllerPressed('skill')) && f.skillCooldown <= 0) {
      if (f.id === 'anger') {
        f.skillCooldown = VERSUS_STATS.anger.skillCooldown;
        f.comboElapsed = 0;
        f.comboHits = 0;
        this.resolveAngerComboHit(f, foe);
      } else if (f.id === 'ember') {
        f.skillCooldown = VERSUS_STATS.ember.skillCooldown;
        f.swing = VERSUS_STATS.ember.skillAnimationDuration;
        f.swingDuration = VERSUS_STATS.ember.skillAnimationDuration;
        audioManager.playSFX('bossAttackSweep');
        this.projectiles.push({
          kind: 'fireball',
          x: f.x + f.face * VERSUS_STATS.ember.projectileSpawnOffset,
          y: f.y - VERSUS_STATS.ember.projectileYoffset,
          dir: f.face,
          owner: f,
        });
      } else if (f.shieldCooldown <= 0) {
        f.lightWindup = 0;
        f.shieldRemaining = VERSUS_STATS.gruss.shieldDuration;
        audioManager.playSFX('shieldRaise');
        f.walking = false;
        return;
      }
    }

    if ((down(f.keys.ult) || controllerPressed('ult')) && f.energy >= 100) {
      if (f.id === 'anger') {
        f.energy = 0;
        f.rageRemaining = VERSUS_STATS.anger.ultDuration;
        audioManager.playSFX('bossPhaseTransition');
        this.cameras.main.shake(180, 0.006);
      } else if (f.id === 'ember') {
        f.energy = 0;
        f.swing = VERSUS_STATS.ember.ultAnimationDuration;
        f.swingDuration = VERSUS_STATS.ember.ultAnimationDuration;
        audioManager.playSFX('bossTelegraphRising');
        this.projectiles.push({
          kind: 'meteor',
          targetX: foe.x,
          y: VERSUS_STATS.ember.meteorSpawnY,
          elapsed: 0,
          phase: 'warning',
          owner: f,
        });
      } else {
        f.energy = 0;
        f.lightWindup = 0;
        f.quakeRemaining = VERSUS_STATS.gruss.quakeWindup;
        f.swing = VERSUS_STATS.gruss.quakeAnimationDuration;
        f.swingDuration = VERSUS_STATS.gruss.quakeAnimationDuration;
        audioManager.playSFX('bossTelegraphSweep');
        f.walking = false;
        return;
      }
    }

    const keyboardMove = Number(f.keys.right.isDown) - Number(f.keys.left.isDown);
    const controllerMove =
      (f.controller?.getVersusMoveX(f.controllerSlot, 'right') ?? 0) -
      (f.controller?.getVersusMoveX(f.controllerSlot, 'left') ?? 0);
    const move = Phaser.Math.Clamp(keyboardMove + controllerMove, -1, 1);
    f.walking = move !== 0 && f.y >= FLOOR;
    if (move) f.face = move;
    const speed = f.id === 'anger'
      ? VERSUS_STATS.anger.speed * (f.rageRemaining > 0 ? VERSUS_STATS.anger.ultSpeedMultiplier : 1)
      : VERSUS_STATS[f.id].speed;
    f.x = Phaser.Math.Clamp(f.x + move * speed * dt, 16, 464);
    if ((down(f.keys.jump) || controllerPressed('jump')) && f.y >= FLOOR) {
      f.vy = -VERSUS_RULES.jumpVelocity;
      audioManager.playSFX('playerDodge');
    }
    f.vy += VERSUS_RULES.gravity * dt;
    f.y = Math.min(FLOOR, f.y + f.vy * dt);

    if ((down(f.keys.hit) || controllerPressed('hit')) && f.lightCooldown <= 0) {
      if (f.id === 'anger') {
        f.lightCooldown = VERSUS_STATS.anger.lightCooldown * (f.rageRemaining > 0
          ? VERSUS_STATS.anger.ultCooldownMultiplier
          : 1);
        f.swing = VERSUS_STATS.anger.dashDuration;
        f.swingDuration = VERSUS_STATS.anger.dashDuration;
        f.dashRemaining = VERSUS_STATS.anger.dashDuration;
        f.dashHitRegistered = false;
        audioManager.playSFX('playerDodge');
        audioManager.playSFX('playerLightAttack');
        f.walking = false;
        return;
      } else if (f.id === 'ember') {
        f.lightCooldown = VERSUS_STATS.ember.lightCooldown;
        f.swing = VERSUS_STATS.ember.lightAnimationDuration;
        f.swingDuration = VERSUS_STATS.ember.lightAnimationDuration;
        audioManager.playSFX('playerLightAttack');
        if (this.inReach(f, foe, VERSUS_STATS.ember.lightRange)) {
          this.damage(foe, VERSUS_STATS.ember.lightDamage, f.face);
        }
      } else {
        f.lightCooldown = VERSUS_STATS.gruss.lightCooldown;
        f.lightWindup = VERSUS_STATS.gruss.lightWindup;
        audioManager.playSFX('bossTelegraphOverhead');
      }
    }
  }

  private resolveAngerComboHit(f: Fighter, foe: Fighter): void {
    f.comboHits += 1;
    f.swing = VERSUS_STATS.anger.skillAnimationDuration;
    f.swingDuration = VERSUS_STATS.anger.skillAnimationDuration;
    audioManager.playSFX('playerLightAttack');
    if (this.inReach(f, foe, VERSUS_STATS.anger.skillRange)) {
      this.damage(foe, VERSUS_STATS.anger.skillDamage, f.face, true);
    }
    if (f.comboHits >= VERSUS_STATS.anger.skillHits) f.comboElapsed = 0;
  }

  private resolveQuake(f: Fighter, foe: Fighter): void {
    f.swing = VERSUS_STATS.gruss.quakeAnimationDuration;
    f.swingDuration = VERSUS_STATS.gruss.quakeAnimationDuration;
    audioManager.playSFX('bossAttackOverhead');
    this.cameras.main.shake(240, 0.012);
    const foeGrounded = foe.y >= FLOOR - VERSUS_STATS.gruss.quakeGroundTolerance;
    if (foeGrounded && Math.abs(foe.x - f.x) <= VERSUS_STATS.gruss.quakeRange) {
      this.damage(foe, VERSUS_STATS.gruss.quakeDamage, f.face);
    }
  }

  private updateProjectiles(dt: number): void {
    this.projectiles = this.projectiles.filter((projectile) => {
      if (projectile.kind === 'fireball') {
        projectile.x += projectile.dir * VERSUS_STATS.ember.projectileSpeed * dt;
        const foe = this.fighters.find((fighter) => fighter !== projectile.owner)!;
        if (
          Math.abs(projectile.x - foe.x) < VERSUS_STATS.ember.projectileHitRadius &&
          Math.abs(foe.y - projectile.y) < VERSUS_STATS.ember.projectileHeightTolerance
        ) {
          this.damage(foe, VERSUS_STATS.ember.skillDamage, projectile.dir);
          return false;
        }
        return projectile.x > -30 && projectile.x < 510;
      }

      projectile.elapsed += dt;
      if (projectile.phase === 'warning' && projectile.elapsed >= VERSUS_STATS.ember.meteorWarning) {
        projectile.phase = 'falling';
        projectile.elapsed = 0;
      } else if (projectile.phase === 'falling') {
        const progress = Math.min(1, projectile.elapsed / VERSUS_STATS.ember.meteorFallDuration);
        projectile.y = VERSUS_STATS.ember.meteorSpawnY +
          (FLOOR - VERSUS_STATS.ember.meteorFloorOffset - VERSUS_STATS.ember.meteorSpawnY) * progress;
        if (progress >= 1) {
          projectile.phase = 'impact';
          projectile.elapsed = 0;
          audioManager.playSFX('bossAttackRising');
          this.cameras.main.shake(200, 0.01);
          const foe = this.fighters.find((fighter) => fighter !== projectile.owner)!;
          const dx = foe.x - projectile.targetX;
          const dy = foe.y - FLOOR;
          if (Math.hypot(dx, dy) <= VERSUS_STATS.ember.ultRadius) {
            this.damage(foe, VERSUS_STATS.ember.ultDamage, projectile.owner.face);
          }
        }
      } else if (
        projectile.phase === 'impact' &&
        projectile.elapsed >= VERSUS_STATS.ember.meteorImpactDuration
      ) {
        return false;
      }
      return true;
    });
  }

  private inReach(f: Fighter, foe: Fighter, range: number): boolean {
    const gap = (foe.x - f.x) * f.face;
    return gap > -8 && gap < range && Math.abs(f.y - foe.y) < 36;
  }

  private damage(f: Fighter, amount: number, dir: number, comboStrike = false): boolean {
    if (f.shieldRemaining > 0) {
      audioManager.playSFX('shieldBlock');
      return false;
    }
    if (f.hurt > 0 && !comboStrike) return false;
    f.hp = Math.max(0, f.hp - amount);
    f.hurt = VERSUS_RULES.damageInvulnerability;
    audioManager.playSFX(amount >= VERSUS_RULES.heavyDamageSoundThreshold
      ? 'playerHeavyDamage'
      : 'playerDamage');
    this.cameras.main.shake(70, 0.004);
    f.x = Phaser.Math.Clamp(f.x + dir * VERSUS_RULES.damageKnockback, 16, 464);
    if (f.rageRemaining <= 0) {
      f.energy = Math.min(100, f.energy + amount * VERSUS_RULES.energyFromDamage);
    }
    const attacker = this.fighters.find((fighter) => fighter !== f)!;
    if (attacker.rageRemaining <= 0) {
      attacker.energy = Math.min(
        100,
        attacker.energy + amount * VERSUS_RULES.energyFromDamage * VERSUS_RULES.attackerEnergyMultiplier,
      );
    }
    return true;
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
    if (this.over) {
      this.scene.start('MainMenu');
    } else if (this.paused) {
      this.closePause();
    } else {
      this.openPause();
    }
  };

  private readonly onKeyboardCommand = (event: KeyboardEvent): void => {
    if (event.repeat) return;
    if (event.code === 'KeyR') this.onRematchKey();
    else if (event.code === 'KeyC') this.onCharactersKey();
  };

  private readonly onEscape = (event: KeyboardEvent): void => {
    if (event.code === 'Escape' && !event.repeat && this.scene.isActive()) this.onMenuKey();
  };

  private openPause(): void {
    this.paused = true;
    audioManager.pauseMusic();
    audioManager.playSFX('pause');
    this.clearPause();
    const shade = this.add.rectangle(240, 135, 480, 270, 0x09080d, 0.78)
      .setDepth(30).setInteractive();
    const title = this.add.text(240, 73, 'PAUSED', {
      fontFamily: 'monospace', fontSize: '15px', color: '#f1e4e9', align: 'center',
    }).setOrigin(0.5).setDepth(31);
    this.pauseObjects.push(shade, title);
    const buttons: Array<{ label: string; callback: () => void }> = [
      { label: 'RESUME', callback: () => this.closePause() },
      {
        label: 'SETTINGS',
        callback: () => {
          audioManager.playSFX('uiOpen');
          this.scene.launch('Settings', { returnScene: 'Versus', resumeScene: true });
          this.scene.pause();
        },
      },
      {
        label: 'HOW TO PLAY',
        callback: () => {
          audioManager.playSFX('uiOpen');
          this.scene.launch('HowToPlay', { returnScene: 'Versus', resumeScene: true });
          this.scene.pause();
        },
      },
      { label: 'REMATCH', callback: () => this.scene.restart() },
      { label: 'MAIN MENU', callback: () => this.scene.start('MainMenu') },
    ];
    buttons.forEach(({ label, callback }, index) => {
      const y = 99 + index * 27;
      const button = this.add.rectangle(240, y, 132, 21, 0x3c202b, 0.98)
        .setStrokeStyle(1, 0x8e4a56)
        .setDepth(31)
        .setInteractive({ useHandCursor: true });
      const text = this.add.text(240, y, label, {
        fontFamily: 'monospace', fontSize: '8px', color: '#f4e8ec',
      }).setOrigin(0.5).setDepth(32);
      button.on('pointerover', () => button.setFillStyle(0x65313b));
      button.on('pointerout', () => button.setFillStyle(0x3c202b));
      button.on('pointerdown', callback);
      this.pauseObjects.push(button, text);
    });
  }

  private closePause(): void {
    this.paused = false;
    audioManager.resumeMusic();
    audioManager.playSFX('resume');
    this.clearPause();
  }

  private clearPause(): void {
    this.pauseObjects.forEach((object) => object.destroy());
    this.pauseObjects = [];
  }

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
    keyboard?.off('keydown', this.onKeyboardCommand, this);
    keyboard?.resetKeys();
    keyboard?.removeCapture(['LEFT', 'RIGHT', 'UP', 'DOWN', 'SPACE']);
    window.removeEventListener('keydown', this.onEscape);
    window.removeEventListener('blur', this.releaseKeys);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
  }

  private draw(): void {
    const g = this.g.clear();
    g.fillStyle(0x17121d).fillRect(0, 0, 480, 270);
    g.fillStyle(0x211923).fillRect(0, FLOOR, 480, 50);

    this.projectiles.forEach((projectile) => {
      if (projectile.kind === 'fireball') return;
      if (projectile.phase === 'warning') {
        const pulse = 0.55 + Math.sin(this.time0 * 14) * 0.15;
        g.fillStyle(0xd52d49, 0.16).fillCircle(projectile.targetX, FLOOR - 2, VERSUS_STATS.ember.ultRadius);
        g.lineStyle(2, 0xff3d58, pulse).strokeCircle(projectile.targetX, FLOOR - 2, VERSUS_STATS.ember.ultRadius);
      } else if (projectile.phase === 'falling') {
        g.fillStyle(0xff4b27, 0.35).fillCircle(projectile.targetX, projectile.y, 18);
        g.fillStyle(0xff9a32).fillCircle(projectile.targetX, projectile.y, 11);
        g.fillStyle(0xffe59a).fillCircle(projectile.targetX, projectile.y + 2, 5);
      } else {
        const radius = VERSUS_STATS.ember.ultRadius *
          (0.55 + projectile.elapsed / VERSUS_STATS.ember.meteorImpactDuration * 0.45);
        g.fillStyle(0xff4b27, 0.24).fillCircle(projectile.targetX, FLOOR - 2, radius);
        g.lineStyle(2, 0xffbd55, 0.85).strokeCircle(projectile.targetX, FLOOR - 2, radius);
      }
    });

    this.fighters.forEach((f, i) => {
      const x = Math.round(f.x);
      const y = Math.round(f.y);
      if (f.id === 'gruss' && f.quakeRemaining > 0) {
        g.fillStyle(0xe5474f, 0.22).fillRect(
          Math.max(0, f.x - VERSUS_STATS.gruss.quakeRange),
          FLOOR - 8,
          Math.min(480, f.x + VERSUS_STATS.gruss.quakeRange) - Math.max(0, f.x - VERSUS_STATS.gruss.quakeRange),
          11,
        );
        g.lineStyle(2, 0xff5c62, 0.8).lineBetween(
          Math.max(0, f.x - VERSUS_STATS.gruss.quakeRange), FLOOR - 9,
          Math.min(480, f.x + VERSUS_STATS.gruss.quakeRange), FLOOR - 9,
        );
      }
      if (f.id === 'anger' && f.rageRemaining > 0) {
        g.fillStyle(0xc53d58, 0.3).fillEllipse(x - f.face * 11, y - 24, 25, 38);
      }
      if (f.id === 'gruss' && f.shieldRemaining > 0) {
        g.fillStyle(0x9d7bff, 0.18).fillCircle(x, y - 24, 32);
        g.lineStyle(2, 0xbca4ff, 0.9).strokeCircle(x, y - 24, 32);
      }

      const attack = f.quakeRemaining > 0
        ? 0.2 + (1 - f.quakeRemaining / VERSUS_STATS.gruss.quakeWindup) * 0.65
        : f.lightWindup > 0
          ? 0.2 + (1 - f.lightWindup / VERSUS_STATS.gruss.lightWindup) * 0.65
          : f.swingDuration > 0
            ? Math.max(0, Math.min(1, f.swing / f.swingDuration))
            : 0;
      g.fillStyle(0x000000, 0.35).fillEllipse(x, FLOOR + 3, 30, 6);
      if (f.id === 'anger' && f.dashRemaining > 0) {
        g.fillStyle(CHARACTERS.anger.fx, 0.22).fillEllipse(x - f.face * 16, y - 23, 27, 34);
        g.lineStyle(5, CHARACTERS.anger.fx, 0.45)
          .lineBetween(x - f.face * 24, y - 22, x - f.face * 5, y - 22);
      }
      drawCharacter(g, f.id, x, y, f.face, {
        t: this.time0,
        walking: f.walking,
        attack,
        flash: f.hurt > 0.2,
      });
      if (attack > 0) {
        const mid = f.face > 0 ? 0 : Math.PI;
        g.lineStyle(f.id === 'gruss' ? 7 * attack : 5 * attack, CHARACTERS[f.id].fx, attack)
          .beginPath();
        g.arc(x + f.face * 10, y - 22, f.id === 'gruss' ? 34 : 30, mid - 1.1, mid + 0.9).strokePath();
      }
      if (f.id === 'anger' && f.comboHits > 0 && f.comboHits < VERSUS_STATS.anger.skillHits) {
        g.lineStyle(3, CHARACTERS.anger.fx, 0.65).beginPath();
        g.arc(x + f.face * 10, y - 22, 27 + f.comboHits * 3, f.face > 0 ? -0.8 : Math.PI - 0.8, f.face > 0 ? 0.8 : Math.PI + 0.8).strokePath();
      }

      const left = i === 0 ? 12 : 288;
      g.fillStyle(0x39212c).fillRect(left, 14, 180, 8).fillRect(left, 25, 180, 3);
      g.fillStyle(0xc9434c).fillRect(left, 14, 1.8 * Math.max(0, f.hp), 8);
      g.fillStyle(f.energy >= 100 ? 0xffffff : 0xffc23d).fillRect(left, 25, 1.8 * f.energy, 3);
      if (f.id === 'anger' && f.rageRemaining > 0) {
        g.fillStyle(0x39212c).fillRect(left, 30, 54, 3);
        g.fillStyle(0xe85272).fillRect(left, 30, 54 * f.rageRemaining / VERSUS_STATS.anger.ultDuration, 3);
      }
      if (f.id === 'gruss' && f.shieldCooldown > 0) {
        g.fillStyle(0x39212c).fillRect(left + 60, 30, 54, 3);
        g.fillStyle(0x9d7bff).fillRect(left + 60, 30, 54 * f.shieldCooldown / VERSUS_STATS.gruss.shieldCooldown, 3);
      }
    });

    this.projectiles.forEach((projectile) => {
      if (projectile.kind !== 'fireball') return;
      const r = 7 + Math.sin(this.time0 * 30);
      const color = CHARACTERS[projectile.owner.id].fx;
      g.fillStyle(color, 0.35).fillCircle(projectile.x - projectile.dir * r, projectile.y - 22, r * 0.7);
      g.fillStyle(color).fillCircle(projectile.x, projectile.y - 22, r);
      g.fillStyle(0xffffff, 0.8).fillCircle(projectile.x + projectile.dir * 2, projectile.y - 22, r / 3);
    });
    this.hud.setText(`P1 ${this.fighters[0].name}            vs            P2 ${this.fighters[1].name}`);
  }
}

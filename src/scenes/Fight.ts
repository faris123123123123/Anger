import Phaser from 'phaser';
import {
  ARENA,
  BOSS,
  BossAttackType,
  BossPhase,
  DODGE,
  PLAYER,
  PLAYER_ATTACKS,
  SHIELD,
  ShieldType,
} from '../config/balance';
import type { GameSettings } from '../config/settings';
import { audioManager } from '../systems/AudioManager';
import { BossAI, BossState } from '../systems/BossAI';
import { CombatSystem } from '../systems/CombatSystem';
import type { AttackRuntime } from '../systems/CombatSystem';
import { InputManager } from '../systems/InputManager';
import type { GameInputState } from '../systems/InputManager';
import { settingsManager } from '../systems/SettingsManager';
import { HUD } from '../ui/HUD';

type PlayerMove = typeof PLAYER_ATTACKS[keyof typeof PLAYER_ATTACKS];
type QueuedAction = 'light' | 'heavy' | 'dodge';

interface PlayerState {
  x: number;
  hp: number;
  face: number;
  stamina: number;
  attack: AttackRuntime;
  currentMove?: PlayerMove;
  hurt: number;
  hitInvulnerable: number;
  flash: number;
  push: number;
  dodgeRemaining: number;
  dodgeElapsed: number;
  dodgeRecovery: number;
  dodgeDirection: number;
  guard: ShieldType | null;
  shieldDurability: number;
  shieldBroken: number;
  guardExhausted: number;
  shieldHeldTime: number;
  counterWindow: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
}

const PLAYER_START_X = 116;
const BOSS_START_X = 362;
const BODY_SCALE_BOSS = 1.55;

export class Fight extends Phaser.Scene {
  private player!: PlayerState;
  private bossAI!: BossAI;
  private bossX = BOSS_START_X;
  private bossHp = BOSS.hp;
  private bossFlash = 0;
  private bossFace = -1;
  private inputManager!: InputManager;
  private readonly combat = new CombatSystem();
  private hud!: HUD;
  private graphics!: Phaser.GameObjects.Graphics;
  private message!: Phaser.GameObjects.Text;
  private queue?: QueuedAction;
  private queueTime = 0;
  private staminaSpentAt = 0;
  private freeze = 0;
  private lastGuardInput: ShieldType | null = null;
  private playerFootstepTimer = 0;
  private bossFootstepTimer = 0;
  private bossBreathTimer = 1600;
  private staminaAudioState: 'normal' | 'low' | 'exhausted' = 'normal';
  private lowHealthWarningPlayed = false;
  private paused = false;
  private gameOver = false;
  private pauseObjects: Phaser.GameObjects.GameObject[] = [];
  private particles: Particle[] = [];
  private messageTime = 0;
  private settings!: GameSettings;
  private overlayIndex = 0;
  private overlayButtons: Array<{ background: Phaser.GameObjects.Rectangle; text: Phaser.GameObjects.Text; callback: () => void }> = [];
  private controllerPrompt!: Phaser.GameObjects.Text;

  constructor() {
    super('Fight');
  }

  create(): void {
    this.settings = settingsManager.getSettings();
    audioManager.setSettings(this.settings);
    audioManager.startMusic('boss');
    audioManager.setBossIntensity(BossPhase.NORMAL);
    this.player = {
      x: PLAYER_START_X,
      hp: PLAYER.hp,
      face: 1,
      stamina: PLAYER.stamina,
      attack: { phase: 'IDLE', remaining: 0, hitRegistered: false },
      hurt: 0,
      hitInvulnerable: 0,
      flash: 0,
      push: 0,
      dodgeRemaining: 0,
      dodgeElapsed: DODGE.duration,
      dodgeRecovery: 0,
      dodgeDirection: 1,
      guard: null,
      shieldDurability: SHIELD.maxDurability,
      shieldBroken: 0,
      guardExhausted: 0,
      shieldHeldTime: 0,
      counterWindow: 0,
    };
    this.bossX = BOSS_START_X;
    this.bossHp = BOSS.hp;
    this.bossFlash = 0;
    this.bossFace = -1;
    this.bossAI = new BossAI();
    this.queue = undefined;
    this.queueTime = 0;
    this.staminaSpentAt = this.time.now;
    this.freeze = 0;
    this.lastGuardInput = null;
    this.playerFootstepTimer = 0;
    this.bossFootstepTimer = 0;
    this.bossBreathTimer = 1600;
    this.staminaAudioState = 'normal';
    this.lowHealthWarningPlayed = false;
    this.paused = false;
    this.gameOver = false;
    this.particles = [];
    this.messageTime = 0;
    this.graphics = this.add.graphics();
    this.hud = new HUD(this);
    this.add.text(468, 43, 'MENU', {
      fontFamily: 'monospace',
      fontSize: '7px',
      color: '#f4c2c5',
      backgroundColor: '#39212c',
      padding: { x: 4, y: 3 },
    }).setOrigin(1, 0).setDepth(13).setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        if (!this.paused && !this.gameOver) this.openPause();
      });
    this.inputManager = new InputManager(this, settingsManager.getControls());
    this.controllerPrompt = this.add.text(240, 258, '', {
      fontFamily: 'monospace',
      fontSize: '6px',
      color: '#bdaeb7',
      align: 'center',
    }).setOrigin(0.5).setDepth(13).setScrollFactor(0);
    this.message = this.add.text(240, 76, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#f1d7da',
      align: 'center',
      stroke: '#120d14',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(12);
    this.draw(0);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown, this);
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta, 33);
    this.settings = settingsManager.getSettings();
    const input = this.inputManager.getInput(settingsManager.getControls());
    this.updateControllerPrompt();

    if (this.paused) {
      if (input.pause) this.closePause();
      const direction = this.inputManager.getMenuDirection();
      if (direction === 'up') this.moveOverlayFocus(-1);
      if (direction === 'down') this.moveOverlayFocus(1);
      if (this.inputManager.menuConfirmPressed()) this.activateOverlayFocus();
      if (this.inputManager.menuBackPressed()) this.closePause();
      return;
    }
    if (this.gameOver) return;
    if (input.pause) {
      this.openPause();
      return;
    }

    this.updateMessage(dt);
    if (this.freeze > 0) {
      if (input.dodge) this.queueAction('dodge');
      else if (input.heavyAttack) this.queueAction('heavy');
      else if (input.lightAttack) this.queueAction('light');
      this.freeze = Math.max(0, this.freeze - dt);
      this.draw(_time);
      return;
    }
    this.updateParticles(dt);
    this.updatePlayer(input, dt);

    const bossDirection = this.player.x >= this.bossX ? 1 : -1;
    const attackLocked =
      this.bossAI.state === BossState.TELEGRAPH ||
      this.bossAI.state === BossState.ATTACK ||
      this.bossAI.state === BossState.RECOVERY;
    if (!attackLocked) this.bossFace = bossDirection;
    const previousBossState = this.bossAI.state;
    const bossFrame = this.bossAI.step(
      dt,
      this.bossHp,
      BOSS.hp,
      Math.abs(this.player.x - this.bossX),
      bossDirection,
      this.player.x,
    );
    if (
      this.bossAI.state === BossState.TELEGRAPH ||
      this.bossAI.state === BossState.ATTACK ||
      this.bossAI.state === BossState.RECOVERY
    ) this.bossFace = this.bossAI.attackDirection;
    this.bossX += bossFrame.moveX * dt / 1000;
    this.bossX = Phaser.Math.Clamp(this.bossX, ARENA.left + 12, ARENA.right - 12);
    if (bossFrame.phaseChanged) {
      audioManager.setBossIntensity(this.bossAI.phase);
      audioManager.playSFX('bossPhaseTransition');
      this.inputManager.getGamepad().vibrate('rage');
      this.showMessage(this.bossAI.phase === BossPhase.ENRAGED ? 'GRUSS: ENRAGED' : 'GRUSS: AGGRESSIVE', 1200);
    }
    if (this.bossAI.state === BossState.TELEGRAPH && previousBossState !== BossState.TELEGRAPH) {
      this.playBossTelegraph();
    }
    if (bossFrame.becameActive) this.playBossAttack();
    this.updateBossAmbient(dt, bossFrame.moveX);
    this.resolveBossAttack(input);
    this.resolvePlayerAttack();
    this.player.x = Phaser.Math.Clamp(
      this.player.x + this.player.push * dt / 1000,
      ARENA.left,
      ARENA.right,
    );
    this.player.push *= Math.pow(0.84, dt / 16);
    this.player.flash = Math.max(0, this.player.flash - dt);
    this.bossFlash = Math.max(0, this.bossFlash - dt);
    this.updateAudioWarnings();
    this.draw(_time);

    if (this.player.hp <= 0) this.finish(false);
    else if (this.bossHp <= 0) this.finish(true);
  }

  private updateControllerPrompt(): void {
    if (!this.inputManager.getGamepad().isConnected()) {
      this.controllerPrompt.setText('');
      return;
    }
    const type = this.inputManager.getGamepad().getActiveType();
    if (type === 'PLAYSTATION') {
      this.controllerPrompt.setText('□ ATTACK  △ HEAVY  ○ DODGE  L1 UPPER  L2 MIDDLE  OPTIONS PAUSE');
    } else if (type === 'XBOX') {
      this.controllerPrompt.setText('X ATTACK  Y HEAVY  B DODGE  LB UPPER  LT MIDDLE  MENU PAUSE');
    } else {
      this.controllerPrompt.setText('BTN 2 ATTACK  BTN 3 HEAVY  BTN 1 DODGE  BTN 9 PAUSE');
    }
  }

  private updatePlayer(input: GameInputState, dt: number): void {
    const p = this.player;
    p.hurt = Math.max(0, p.hurt - dt);
    p.hitInvulnerable = Math.max(0, p.hitInvulnerable - dt);
    p.dodgeRecovery = Math.max(0, p.dodgeRecovery - dt);
    const shieldWasBroken = p.shieldBroken > 0;
    p.shieldBroken = Math.max(0, p.shieldBroken - dt);
    p.counterWindow = Math.max(0, p.counterWindow - dt);
    p.guardExhausted = Math.max(0, p.guardExhausted - dt);
    if (shieldWasBroken && p.shieldBroken === 0) {
      p.shieldDurability = SHIELD.maxDurability;
      audioManager.playSFX('shieldRecover');
    }
    this.updateGuard(input.guard, dt);

    if (p.attack.phase === 'IDLE' && p.dodgeRemaining === 0 && p.hurt === 0 && input.moveX === 0) {
      p.face = this.bossX >= p.x ? 1 : -1;
    }

    if (input.dodge) this.queueAction('dodge');
    else if (input.heavyAttack) this.queueAction('heavy');
    else if (input.lightAttack) this.queueAction('light');
    else if (this.queueTime > 0) {
      this.queueTime -= dt;
      if (this.queueTime <= 0) this.queue = undefined;
    }

    if (p.dodgeRemaining > 0) {
      p.dodgeRemaining = Math.max(0, p.dodgeRemaining - dt);
      p.dodgeElapsed += dt;
      p.x += p.dodgeDirection * DODGE.speed * dt / 1000;
      if (p.dodgeRemaining === 0) p.dodgeRecovery = DODGE.recovery;
    } else if (p.dodgeRecovery > 0) {
      p.dodgeRecovery = Math.max(0, p.dodgeRecovery - dt);
    } else if (p.hurt === 0 && p.attack.phase === 'IDLE') {
      if (this.queue === 'dodge' && p.stamina >= DODGE.cost) {
        p.stamina -= DODGE.cost;
        this.staminaSpentAt = this.time.now;
        p.dodgeRemaining = DODGE.duration;
        p.dodgeElapsed = 0;
        p.dodgeDirection = Math.sign(input.moveX) || p.face;
        this.queue = undefined;
        this.queueTime = 0;
        audioManager.playSFX('playerDodge');
      } else {
        const move = this.queue === 'heavy' ? PLAYER_ATTACKS.heavy :
          this.queue === 'light' ? PLAYER_ATTACKS.light : undefined;
        if (move && p.stamina >= move.cost) {
          p.stamina -= move.cost;
          this.staminaSpentAt = this.time.now;
          p.face = this.player.x <= this.bossX ? 1 : -1;
          p.currentMove = move;
          this.combat.start(p.attack, move);
          this.queue = undefined;
          this.queueTime = 0;
        } else {
          p.x += input.moveX * PLAYER.speed * dt / 1000;
          if (input.moveX !== 0) p.face = Math.sign(input.moveX);
        }
      }
    }

    if (p.attack.phase !== 'IDLE') {
      const previousPhase = p.attack.phase;
      this.combat.advance(p.attack, dt);
      if (p.attack.phase === 'ACTIVE' && previousPhase !== 'ACTIVE') {
        audioManager.playSFX(p.currentMove === PLAYER_ATTACKS.heavy
          ? 'playerHeavyAttack'
          : 'playerLightAttack');
        this.inputManager.getGamepad().vibrate(
          p.currentMove === PLAYER_ATTACKS.heavy ? 'heavy' : 'light',
        );
      }
      this.resolvePlayerAttack();
      if (!p.attack.definition) p.currentMove = undefined;
    }

    if (this.time.now - this.staminaSpentAt >= PLAYER.staminaRegenDelay) {
      p.stamina = Math.min(PLAYER.stamina, p.stamina + PLAYER.staminaRegen * dt / 1000);
    }
    this.updatePlayerFootsteps(input.moveX, dt);
    p.x = Phaser.Math.Clamp(p.x, ARENA.left, ARENA.right);
  }

  private updateGuard(requested: ShieldType | null, dt: number): void {
    const p = this.player;
    const newlyPressed = requested !== null && requested !== this.lastGuardInput;
    this.lastGuardInput = requested;

    if (requested === null) {
      p.guard = null;
      p.shieldHeldTime = 0;
      return;
    }

    if (p.shieldBroken > 0 || p.guardExhausted > 0) {
      p.guard = null;
      return;
    }

    if (p.guard !== requested) {
      if (!newlyPressed || p.stamina < SHIELD.raiseStaminaCost) {
        p.guard = null;
        if (newlyPressed && p.stamina < SHIELD.raiseStaminaCost) {
          this.showMessage('NOT ENOUGH ENERGY', 500);
        }
        return;
      }

      p.stamina -= SHIELD.raiseStaminaCost;
      this.staminaSpentAt = this.time.now;
      p.guard = requested;
      p.shieldHeldTime = 0;
      audioManager.playSFX('shieldRaise');
    }

    p.shieldHeldTime += dt;
    const drain = SHIELD.holdStaminaDrain * dt / 1000;
    if (p.stamina <= drain) {
      p.stamina = 0;
      p.guard = null;
      p.guardExhausted = SHIELD.exhaustedDuration;
      p.shieldHeldTime = 0;
      this.staminaSpentAt = this.time.now;
      this.showMessage('GUARD EXHAUSTED', 800);
      return;
    }

    p.stamina -= drain;
    this.staminaSpentAt = this.time.now;
  }

  private updatePlayerFootsteps(moveX: number, dt: number): void {
    const moving = moveX !== 0 &&
      this.player.dodgeRemaining === 0 &&
      this.player.dodgeRecovery === 0 &&
      this.player.hurt === 0 &&
      this.player.attack.phase === 'IDLE';
    if (!moving) {
      this.playerFootstepTimer = 0;
      return;
    }

    this.playerFootstepTimer -= dt;
    if (this.playerFootstepTimer <= 0) {
      audioManager.playSFX('playerFootstep', { volume: 0.6 });
      this.playerFootstepTimer = 280;
    }
  }

  private updateBossAmbient(dt: number, moveX: number): void {
    if (moveX !== 0) {
      this.bossFootstepTimer -= dt;
      if (this.bossFootstepTimer <= 0) {
        audioManager.playSFX('bossFootstep', { volume: 0.78 });
        this.bossFootstepTimer = 470;
      }
    } else {
      this.bossFootstepTimer = 0;
    }

    if (this.bossAI.state !== BossState.IDLE) {
      this.bossBreathTimer = 1600;
      return;
    }
    this.bossBreathTimer -= dt;
    if (this.bossBreathTimer <= 0) {
      audioManager.playSFX('bossBreath', { volume: 0.55 });
      this.bossBreathTimer = 3000 + Math.random() * 900;
    }
  }

  private updateAudioWarnings(): void {
    const staminaRatio = this.player.stamina / PLAYER.stamina;
    if (staminaRatio <= 0 && this.staminaAudioState !== 'exhausted') {
      this.staminaAudioState = 'exhausted';
      audioManager.playSFX('staminaExhausted');
    } else if (staminaRatio > 0 && staminaRatio <= 0.2 && this.staminaAudioState === 'normal') {
      this.staminaAudioState = 'low';
      audioManager.playSFX('staminaLow');
    } else if (staminaRatio >= 0.3 && this.staminaAudioState !== 'normal') {
      this.staminaAudioState = 'normal';
      audioManager.playSFX('staminaRecovery');
    }

    const healthRatio = this.player.hp / PLAYER.hp;
    if (healthRatio <= 0.2 && !this.lowHealthWarningPlayed) {
      this.lowHealthWarningPlayed = true;
      audioManager.playSFX('playerLowHealth');
    } else if (healthRatio >= 0.3) {
      this.lowHealthWarningPlayed = false;
    }
  }

  private playBossTelegraph(): void {
    const attack = this.bossAI.attack;
    if (!attack) return;
    const key = attack.type === BossAttackType.OVERHEAD
      ? 'bossTelegraphOverhead'
      : attack.type === BossAttackType.SWEEP
        ? 'bossTelegraphSweep'
        : 'bossTelegraphRising';
    audioManager.playSFX(key);
  }

  private playBossAttack(): void {
    const attack = this.bossAI.attack;
    if (!attack) return;
    const key = attack.type === BossAttackType.OVERHEAD
      ? 'bossAttackOverhead'
      : attack.type === BossAttackType.SWEEP
        ? 'bossAttackSweep'
        : 'bossAttackRising';
    audioManager.playSFX(key);
  }

  private queueAction(action: QueuedAction): void {
    this.queue = action;
    this.queueTime = 180;
  }

  private resolvePlayerAttack(): void {
    const attack = this.player.currentMove;
    if (!attack || this.player.attack.phase !== 'ACTIVE' || this.player.attack.hitRegistered) return;
    if (!this.combat.canReach(this.player.x, this.player.face, this.bossX, attack.range)) return;

    this.player.attack.hitRegistered = true;
    const damage = Math.round(attack.damage * (this.player.counterWindow > 0 ? 1.5 : 1));
    this.bossHp = Math.max(0, this.bossHp - damage);
    this.bossFlash = 140;
    this.particles.push(...this.makeBurst(this.bossX, ARENA.floor - 32, 0xf3b65e, 9));
    this.bossFace = this.player.x > this.bossX ? 1 : -1;
    this.player.counterWindow = 0;
    audioManager.playSFX('playerHitConfirm');
    audioManager.playSFX('bossHitConfirm', { volume: 0.65 });
    this.hitFeedback(damage);
  }

  private resolveBossAttack(input: GameInputState): void {
    const attack = this.bossAI.attack;
    if (
      this.bossAI.state !== BossState.ATTACK ||
      !attack ||
      this.bossAI.hitRegistered ||
      !this.combat.canReach(this.bossX, this.bossFace, this.player.x, attack.range)
    ) return;

    this.bossAI.hitRegistered = true;
    const dodging = this.isInvulnerable();
    if (dodging) {
      if (attack.type === BossAttackType.RISING_STRIKE) {
        this.particles.push(...this.makeBurst(this.player.x, ARENA.floor - 25, 0x79d7de, 12));
        this.openCounterWindow();
        this.bossAI.stagger(SHIELD.counterStagger);
        audioManager.playSFX('bossStagger');
        this.showMessage('CLEAN EVADE', 620);
      } else {
        this.showMessage('EVADED', 300);
      }
      return;
    }

    const correctShield =
      input.guard === attack.defense &&
      this.player.guard === attack.defense &&
      this.player.face === -this.bossFace &&
      this.player.shieldBroken === 0 &&
      this.player.guardExhausted === 0 &&
      this.player.shieldDurability > 0 &&
      this.player.stamina >= SHIELD.blockStaminaCost;
    if (correctShield) {
      this.player.stamina -= SHIELD.blockStaminaCost;
      this.staminaSpentAt = this.time.now;
      this.player.shieldDurability -= 1;
      this.particles.push(...this.makeBurst(this.player.x + this.player.face * 8, ARENA.floor - 28, 0x8be4ed, 10));
      const perfect = this.player.shieldHeldTime <= SHIELD.perfectWindow &&
        this.bossAI.attackElapsed <= SHIELD.perfectWindow;
      audioManager.playSFX(perfect ? 'shieldPerfectBlock' : 'shieldBlock');
      audioManager.playSFX('bossBlocked', { volume: 0.55 });
      this.hitFreeze(perfect ? 110 : 55);
      if (perfect) {
        this.openCounterWindow();
        this.bossAI.stagger(SHIELD.perfectStagger);
        audioManager.playSFX('bossStagger');
        this.showMessage('PERFECT BLOCK', 850);
      } else {
        this.showMessage('BLOCKED', 400);
      }
      if (this.player.shieldDurability === 0) this.breakShield();
      this.vibrate();
      return;
    }

    this.player.stamina = Math.max(0, this.player.stamina - SHIELD.failedBlockStaminaCost);
    this.staminaSpentAt = this.time.now;
    audioManager.playSFX('shieldFail');
    this.damagePlayer(attack.damage);
  }

  private isInvulnerable(): boolean {
    return this.player.dodgeRemaining > 0 &&
      this.player.dodgeElapsed <= DODGE.invulnerable;
  }

  private damagePlayer(amount: number): void {
    if (this.player.hitInvulnerable > 0) return;
    this.player.hp = Math.max(0, this.player.hp - amount);
    this.player.hurt = 260;
    this.player.hitInvulnerable = PLAYER.hitInvulnerability;
    this.player.flash = 170;
    this.player.push = -this.bossFace * 155;
    this.player.attack.phase = 'IDLE';
    this.player.attack.definition = undefined;
    this.player.currentMove = undefined;
    this.queue = undefined;
    this.queueTime = 0;
    this.particles.push(...this.makeBurst(this.player.x, ARENA.floor - 29, 0xe84f4f, 9));
    audioManager.playSFX(amount >= 25 ? 'playerHeavyDamage' : 'playerDamage');
    audioManager.playSFX('bossAttackHit', { volume: 0.5 });
    this.hitFeedback(amount);
  }

  private breakShield(): void {
    this.player.shieldBroken = SHIELD.breakDuration;
    this.player.guard = null;
    this.player.shieldHeldTime = 0;
    this.player.stamina = Math.max(0, this.player.stamina - SHIELD.failedBlockStaminaCost);
    this.particles.push(...this.makeBurst(this.player.x, ARENA.floor - 30, 0xf29a55, 14));
    this.showMessage('SHIELD BROKEN', 1000);
    audioManager.playSFX('shieldBreak');
    this.vibrate();
  }

  private hitFeedback(damage: number): void {
    if (this.settings.screenShake) this.cameras.main.shake(95, Math.min(0.009, damage / 3400));
    this.hitFreeze(Math.min(90, 30 + damage * 2));
  }

  private hitFreeze(duration: number): void {
    this.freeze = Math.max(this.freeze, duration);
  }

  private openCounterWindow(): void {
    this.player.counterWindow = 700;
    this.player.stamina = Math.min(PLAYER.stamina, this.player.stamina + 10);
    audioManager.playSFX('counterOpportunity');
  }

  private vibrate(): void {
    if (this.settings.vibration && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(35);
    }
  }

  private finish(victory: boolean): void {
    if (this.gameOver) return;
    this.gameOver = true;
    if (victory) this.bossAI.defeat();
    audioManager.playSFX(victory ? 'bossDefeat' : 'gameOver');
    audioManager.pauseMusic();
    this.createOverlay(
      victory ? 'GRUSS DEFEATED' : 'RAGE CONSUMED YOU',
      [
        { label: 'REMATCH', callback: () => this.scene.restart() },
        { label: 'MAIN MENU', callback: () => this.scene.start('MainMenu') },
      ],
    );
  }

  private openPause(): void {
    this.paused = true;
    audioManager.pauseMusic();
    audioManager.playSFX('pause');
    this.createOverlay('PAUSED', [
      { label: 'RESUME', callback: () => this.closePause() },
      {
        label: 'SETTINGS',
        callback: () => {
          audioManager.playSFX('uiOpen');
          this.scene.launch('Settings', { returnScene: 'Fight', resumeScene: true });
          this.scene.pause();
        },
      },
      {
        label: 'HOW TO PLAY',
        callback: () => {
          audioManager.playSFX('uiOpen');
          this.scene.launch('HowToPlay', { returnScene: 'Fight', resumeScene: true });
          this.scene.pause();
        },
      },
      {
        label: 'RESTART',
        callback: () => {
          audioManager.playSFX('restart');
          this.scene.restart();
        },
      },
      {
        label: 'MAIN MENU',
        callback: () => {
          audioManager.playSFX('returnToMenu');
          this.scene.start('MainMenu');
        },
      },
    ]);
  }

  private closePause(): void {
    this.paused = false;
    audioManager.resumeMusic();
    audioManager.playSFX('resume');
    this.clearOverlay();
  }

  private createOverlay(
    title: string,
    buttons: Array<{ label: string; callback: () => void }>,
  ): void {
    this.clearOverlay();
    this.overlayIndex = 0;
    const shade = this.add.rectangle(240, 135, ARENA.width, ARENA.height, 0x09080d, 0.78)
      .setDepth(30).setInteractive();
    const heading = this.add.text(240, 76, title, {
      fontFamily: 'monospace',
      fontSize: '15px',
      color: '#f1e4e9',
      align: 'center',
    }).setOrigin(0.5).setDepth(31);
    this.pauseObjects.push(shade, heading);
    const startY = buttons.length >= 5 ? 97 : buttons.length === 4 ? 113 : 131;
    buttons.forEach(({ label, callback }, index) => {
      const y = startY + index * 29;
      const button = this.add.rectangle(240, y, 132, 22, 0x3c202b, 0.98)
        .setStrokeStyle(1, 0x8e4a56)
        .setDepth(31)
        .setInteractive({ useHandCursor: true });
      const text = this.add.text(240, y, label, {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: '#f4e8ec',
      }).setOrigin(0.5).setDepth(32);
      button.on('pointerover', () => button.setFillStyle(0x65313b));
      button.on('pointerout', () => button.setFillStyle(0x3c202b));
      button.on('pointerdown', callback);
      this.pauseObjects.push(button, text);
      this.overlayButtons.push({ background: button, text, callback });
    });
    this.updateOverlayFocus();
  }

  private clearOverlay(): void {
    this.pauseObjects.forEach((object) => object.destroy());
    this.pauseObjects = [];
    this.overlayButtons = [];
  }

  private moveOverlayFocus(step: number): void {
    if (!this.overlayButtons.length) return;
    this.overlayIndex = (this.overlayIndex + step + this.overlayButtons.length) % this.overlayButtons.length;
    this.updateOverlayFocus();
  }

  private updateOverlayFocus(): void {
    this.overlayButtons.forEach(({ background, text }, index) => {
      const active = index === this.overlayIndex;
      background.setFillStyle(active ? 0x65313b : 0x3c202b);
      background.setStrokeStyle(1, active ? 0xf4c2c5 : 0x8e4a56);
      text.setColor(active ? '#ffffff' : '#f4e8ec');
    });
  }

  private activateOverlayFocus(): void {
    this.overlayButtons[this.overlayIndex]?.callback();
  }

  private showMessage(text: string, duration: number): void {
    this.message.setText(text);
    this.messageTime = duration;
  }

  private updateMessage(delta: number): void {
    if (this.messageTime <= 0) return;
    this.messageTime = Math.max(0, this.messageTime - delta);
    if (this.messageTime === 0) this.message.setText('');
  }

  private makeBurst(x: number, y: number, color: number, count: number): Particle[] {
    const particles: Particle[] = [];
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count;
      const speed = 25 + (i % 4) * 17;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 16,
        life: 220 + (i % 4) * 60,
        maxLife: 220 + (i % 4) * 60,
        color,
      });
    }
    return particles;
  }

  private updateParticles(delta: number): void {
    this.particles = this.particles.filter((particle) => {
      particle.life -= delta;
      particle.x += particle.vx * delta / 1000;
      particle.y += particle.vy * delta / 1000;
      particle.vy += 120 * delta / 1000;
      return particle.life > 0;
    });
  }

  private draw(time: number): void {
    const g = this.graphics.clear();
    g.fillGradientStyle(0x17121d, 0x17121d, 0x0c0a10, 0x0c0a10, 1);
    g.fillRect(0, 0, ARENA.width, ARENA.height);
    g.fillStyle(0x251d2b, 0.85);
    for (let x = 0; x < ARENA.width; x += 64) {
      const height = 66 + ((x * 3) % 38);
      g.fillRect(x + 8, ARENA.floor - height, 42, height);
      g.fillStyle(0x120f17, 0.8).fillRect(x + 15, ARENA.floor - height + 12, 4, 6);
      g.fillStyle(0x251d2b, 0.85);
    }
    g.fillStyle(0x4a2b35, 0.5).fillRect(0, ARENA.floor - 1, ARENA.width, 2);
    g.fillStyle(0x16131c).fillRect(0, ARENA.floor, ARENA.width, ARENA.height - ARENA.floor);
    for (let x = 0; x < ARENA.width; x += 32) {
      g.lineStyle(1, 0x28222e, 0.6).lineBetween(x, ARENA.floor + 2, x - 15, ARENA.height);
    }

    this.drawTelegraph(g);
    this.drawFighter(g, this.player.x, this.player.face, 1, 0xc34643, time, false);
    this.drawFighter(g, this.bossX, this.bossFace, BODY_SCALE_BOSS, 0x68707a, time, true);
    this.drawParticles(g);
    this.hud.update({
      playerHp: this.player.hp,
      playerMaxHp: PLAYER.hp,
      stamina: this.player.stamina,
      maxStamina: PLAYER.stamina,
      bossHp: this.bossHp,
      bossMaxHp: BOSS.hp,
      phase: this.bossAI.phase,
      guard: this.player.guard,
      durability: this.player.shieldDurability,
      maxDurability: SHIELD.maxDurability,
      shieldBroken: this.player.shieldBroken > 0,
      guardExhausted: this.player.guardExhausted > 0,
    });
  }

  private drawTelegraph(g: Phaser.GameObjects.Graphics): void {
    if (this.bossAI.state !== BossState.TELEGRAPH || !this.bossAI.attack) return;
    const attack = this.bossAI.attack;
    const isSweep = attack.type === BossAttackType.SWEEP;
    const color = isSweep ? 0xffab42 : attack.type === BossAttackType.OVERHEAD ? 0xff4c46 : 0x80e0e5;
    g.fillStyle(color, 0.3);
    const y = isSweep ? ARENA.floor - 31 : attack.type === BossAttackType.OVERHEAD ? ARENA.floor - 6 : ARENA.floor - 62;
    g.fillRect(this.bossX, y, this.bossAI.attackDirection * attack.range, 5);
    const targetDistance = Math.min(
      Math.abs(this.bossAI.attackTargetX - this.bossX),
      attack.range,
    );
    const targetX = this.bossX + this.bossAI.attackDirection * targetDistance;
    g.fillStyle(color, 0.55).fillRect(targetX - 3, y - 2, 6, 9);
  }

  private drawFighter(
    g: Phaser.GameObjects.Graphics,
    x: number,
    face: number,
    scale: number,
    color: number,
    time: number,
    isBoss: boolean,
  ): void {
    const playerState = this.player;
    const hurt = isBoss
      ? this.bossFlash > 0
      : playerState.flash > 0 || playerState.hurt > 0;
    const tint = hurt ? 0xffffff : color;
    const phase = isBoss
      ? this.bossAI.state
      : playerState.dodgeRemaining > 0
        ? 'DODGE'
        : playerState.hurt > 0
          ? 'HURT'
          : playerState.attack.phase;
    const idle = isBoss
      ? this.bossAI.state === BossState.IDLE
      : playerState.attack.phase === 'IDLE';
    const bob = idle
      ? Math.round(Math.sin(time / 220) * 1.2)
      : 0;
    const y = ARENA.floor - 35 * scale + bob;
    const unit = scale;

    if (!isBoss && playerState.dodgeRemaining > 0 && this.settings.visualEffects) {
      g.fillStyle(0x6ab8e9, 0.23).fillRoundedRect(x - face * 18, ARENA.floor - 39, 20, 28, 4);
    }
    g.fillStyle(0x110e16, 0.35).fillEllipse(x, ARENA.floor + 1, 25 * scale, 6);
    g.fillStyle(tint);
    g.fillRect(x - 7 * unit, y + 10 * unit, 14 * unit, 17 * unit);
    g.fillRect(x - 5 * unit, y, 10 * unit, 11 * unit);
    g.fillStyle(isBoss ? 0x3a424c : 0x29212b);
    g.fillRect(x - 6 * unit, y + 27 * unit, 4 * unit, 9 * unit);
    g.fillRect(x + 2 * unit, y + 27 * unit, 4 * unit, 9 * unit);
    g.fillStyle(isBoss ? 0x282c35 : 0x24171d);
    g.fillRect(x - 9 * unit, y + 4 * unit, 18 * unit, 3 * unit);
    g.fillStyle(isBoss ? 0xc7b5a2 : 0xf2d5cb);
    g.fillRect(x + face * 1 * unit, y + 3 * unit, 4 * unit, 2 * unit);

    if (!isBoss && playerState.guard !== null && playerState.shieldBroken === 0 &&
      playerState.guardExhausted === 0 && playerState.shieldDurability > 0) {
      const shieldColor = playerState.guard === ShieldType.UPPER ? 0x65b6c1 : 0xd4a15b;
      g.fillStyle(shieldColor, 0.9);
      const shieldY = playerState.guard === ShieldType.UPPER ? y + 4 * unit : y + 18 * unit;
      g.fillRect(x + face * 8 * unit, shieldY, 5 * unit, 9 * unit);
    }

    const active = phase === 'ACTIVE' || phase === BossState.ATTACK;
    const startup = phase === 'STARTUP' || phase === BossState.TELEGRAPH;
    const handX = x + face * 6 * unit;
    const handY = y + (isBoss ? 17 : 16) * unit;
    let angle = face > 0 ? -0.75 : Math.PI + 0.75;
    if (startup) angle = face > 0 ? -2.05 : Math.PI + 2.05;
    if (active) angle = face > 0 ? 0.1 : Math.PI - 0.1;
    const recovering = isBoss
      ? this.bossAI.state === BossState.RECOVERY
      : playerState.attack.phase === 'RECOVERY';
    if (recovering) angle = face > 0 ? 0.8 : Math.PI - 0.8;
    const weaponLength = (isBoss ? 30 : 22) * unit;
    const endX = handX + Math.cos(angle) * weaponLength;
    const endY = handY + Math.sin(angle) * weaponLength;
    g.lineStyle(isBoss ? 4 : 2, isBoss ? 0xb9b8bf : 0xe3dce2).lineBetween(handX, handY, endX, endY);
    if (isBoss) g.fillStyle(0xc8c8c8).fillRect(endX - 6 * unit, endY - 5 * unit, 12 * unit, 10 * unit);
  }

  private drawParticles(g: Phaser.GameObjects.Graphics): void {
    if (!this.settings.visualEffects) return;
    this.particles.forEach((particle) => {
      g.fillStyle(particle.color, particle.life / particle.maxLife);
      g.fillRect(particle.x, particle.y, 2, 2);
    });
  }

  private onShutdown(): void {
    this.clearOverlay();
  }
}

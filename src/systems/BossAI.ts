import {
  BOSS,
  BOSS_ATTACKS,
  BossAttackType,
  BossPhase,
} from '../config/balance';
import type { BossAttackDefinition } from '../config/balance';

export enum BossState {
  IDLE = 'IDLE',
  APPROACH = 'APPROACH',
  TELEGRAPH = 'TELEGRAPH',
  ATTACK = 'ATTACK',
  RECOVERY = 'RECOVERY',
  STAGGERED = 'STAGGERED',
  DEFEATED = 'DEFEATED',
}

export interface BossFrame {
  moveX: number;
  phaseChanged: boolean;
  becameActive: boolean;
}

const PATTERNS: Record<BossPhase, BossAttackType[]> = {
  [BossPhase.NORMAL]: [
    BossAttackType.OVERHEAD,
    BossAttackType.SWEEP,
    BossAttackType.RISING_STRIKE,
  ],
  [BossPhase.AGGRESSIVE]: [
    BossAttackType.OVERHEAD,
    BossAttackType.RISING_STRIKE,
    BossAttackType.SWEEP,
    BossAttackType.RISING_STRIKE,
  ],
  [BossPhase.ENRAGED]: [
    BossAttackType.RISING_STRIKE,
    BossAttackType.SWEEP,
    BossAttackType.OVERHEAD,
    BossAttackType.RISING_STRIKE,
  ],
};

export class BossAI {
  state = BossState.IDLE;
  phase = BossPhase.NORMAL;
  attack?: BossAttackDefinition;
  attackDirection = 1;
  attackTargetX = 0;
  attackElapsed = 0;
  hitRegistered = false;
  private timer = 1200;
  private attackCount = 0;
  private comboRemaining = 0;
  private latestDirection = 1;
  private latestTargetX = 0;

  reset(): void {
    this.state = BossState.IDLE;
    this.phase = BossPhase.NORMAL;
    this.attack = undefined;
    this.attackDirection = 1;
    this.attackTargetX = 0;
    this.attackElapsed = 0;
    this.hitRegistered = false;
    this.timer = 1200;
    this.attackCount = 0;
    this.comboRemaining = 0;
    this.latestDirection = 1;
    this.latestTargetX = 0;
  }

  step(
    delta: number,
    hp: number,
    maxHp: number,
    distance: number,
    direction: number,
    targetX: number,
  ): BossFrame {
    this.latestDirection = direction;
    this.latestTargetX = targetX;
    const previousPhase = this.phase;
    const hpRatio = hp / maxHp;
    if (hpRatio <= BOSS.phase3Threshold) this.phase = BossPhase.ENRAGED;
    else if (hpRatio <= BOSS.phase2Threshold) this.phase = BossPhase.AGGRESSIVE;
    else this.phase = BossPhase.NORMAL;

    let moveX = 0;
    let becameActive = false;
    const phaseSettings = BOSS.phases[this.phase];

    if (this.state === BossState.DEFEATED) {
      return { moveX, phaseChanged: false, becameActive };
    }

    if (this.state === BossState.STAGGERED) {
      this.timer -= delta;
      if (this.timer <= 0) this.state = BossState.IDLE;
      return { moveX, phaseChanged: previousPhase !== this.phase, becameActive };
    }

    if (this.state === BossState.IDLE || this.state === BossState.APPROACH) {
      const desiredRange = Math.max(
        BOSS.minimumRange,
        Math.min(
          BOSS_ATTACKS.OVERHEAD.range,
          BOSS_ATTACKS.SWEEP.range,
          BOSS_ATTACKS.RISING_STRIKE.range,
        ) - 5,
      );
      if (distance > desiredRange) {
        this.state = BossState.APPROACH;
        moveX = direction * BOSS.speed * phaseSettings.speed;
      } else {
        this.state = BossState.IDLE;
        this.timer -= delta;
        if (this.timer <= 0) this.beginCombo();
      }
    } else if (this.state === BossState.TELEGRAPH) {
      this.timer -= delta;
      if (this.timer <= 0 && this.attack) {
        this.state = BossState.ATTACK;
        this.attackElapsed = 0;
        this.hitRegistered = false;
        becameActive = true;
      }
    } else if (this.state === BossState.ATTACK && this.attack) {
      this.attackElapsed += delta;
      this.timer -= delta;
      if (this.timer <= 0) {
        this.state = BossState.RECOVERY;
        this.timer = this.attack.recovery * phaseSettings.recovery;
      }
    } else if (this.state === BossState.RECOVERY) {
      this.timer -= delta;
      if (this.timer <= 0) {
        this.comboRemaining -= 1;
        if (this.comboRemaining > 0) this.beginNextComboAttack();
        else {
          this.attack = undefined;
          this.state = BossState.IDLE;
          this.timer = phaseSettings.rest;
        }
      }
    }

    return { moveX, phaseChanged: previousPhase !== this.phase, becameActive };
  }

  stagger(duration: number): void {
    this.state = BossState.STAGGERED;
    this.timer = duration;
    this.attack = undefined;
    this.comboRemaining = 0;
  }

  defeat(): void {
    this.state = BossState.DEFEATED;
    this.attack = undefined;
  }

  private beginCombo(): void {
    this.comboRemaining = BOSS.phases[this.phase].comboLength;
    this.beginNextComboAttack();
  }

  private beginNextComboAttack(): void {
    const pattern = PATTERNS[this.phase];
    this.attack = BOSS_ATTACKS[pattern[this.attackCount % pattern.length]];
    this.attackCount += 1;
    this.attackDirection = this.latestDirection;
    this.attackTargetX = this.latestTargetX;
    this.state = BossState.TELEGRAPH;
    this.timer = this.attack.startup * (this.comboRemaining < BOSS.phases[this.phase].comboLength ? 0.72 : 1);
  }
}

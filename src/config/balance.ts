export const PLAYER = {
  hp: 100,
  stamina: 100,
  speed: 110,
  staminaRegen: 28,
  staminaRegenDelay: 500,
  hitInvulnerability: 420,
};

export const PLAYER_ATTACKS = {
  light: { startup: 110, active: 90, recovery: 190, damage: 9, range: 48, cost: 8 },
  heavy: { startup: 270, active: 130, recovery: 390, damage: 22, range: 58, cost: 24 },
};

export const DODGE = {
  duration: 300,
  invulnerable: 220,
  speed: 260,
  cost: 22,
  recovery: 140,
};

export enum ShieldType {
  UPPER = 'UPPER',
  MIDDLE = 'MIDDLE',
}

export const SHIELD = {
  maxDurability: 4,
  raiseStaminaCost: 6,
  holdStaminaDrain: 18,
  blockStaminaCost: 8,
  failedBlockStaminaCost: 14,
  perfectWindow: 110,
  breakDuration: 1800,
  exhaustedDuration: 1200,
  counterStagger: 420,
  perfectStagger: 720,
};

export enum BossAttackType {
  OVERHEAD = 'OVERHEAD',
  SWEEP = 'SWEEP',
  RISING_STRIKE = 'RISING_STRIKE',
}

export type DefenseType = ShieldType;

export interface BossAttackDefinition {
  type: BossAttackType;
  startup: number;
  active: number;
  recovery: number;
  damage: number;
  range: number;
  defense: DefenseType;
}

export const BOSS_ATTACKS: Record<BossAttackType, BossAttackDefinition> = {
  [BossAttackType.OVERHEAD]: {
    type: BossAttackType.OVERHEAD,
    startup: 780,
    active: 140,
    recovery: 830,
    damage: 27,
    range: 78,
    defense: ShieldType.UPPER,
  },
  [BossAttackType.SWEEP]: {
    type: BossAttackType.SWEEP,
    startup: 620,
    active: 170,
    recovery: 710,
    damage: 19,
    range: 108,
    defense: ShieldType.MIDDLE,
  },
  [BossAttackType.RISING_STRIKE]: {
    type: BossAttackType.RISING_STRIKE,
    startup: 850,
    active: 130,
    recovery: 960,
    damage: 25,
    range: 74,
    defense: ShieldType.MIDDLE,
  },
};

export enum BossPhase {
  NORMAL = 1,
  AGGRESSIVE = 2,
  ENRAGED = 3,
}

export const BOSS = {
  hp: 300,
  speed: 47,
  minimumRange: 54,
  phase2Threshold: 0.65,
  phase3Threshold: 0.3,
  phases: {
    [BossPhase.NORMAL]: { speed: 1, recovery: 1, comboLength: 1, rest: 760 },
    [BossPhase.AGGRESSIVE]: { speed: 1.18, recovery: 0.78, comboLength: 2, rest: 470 },
    [BossPhase.ENRAGED]: { speed: 1.36, recovery: 0.62, comboLength: 3, rest: 260 },
  },
};

export const ARENA = {
  width: 480,
  height: 270,
  floor: 220,
  left: 16,
  right: 464,
};

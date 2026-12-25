export const PLAYER = { hp: 100, stamina: 100, speed: 110, regen: 28, regenDelay: 500 };
export const ATTACKS = {
  light: { startup: 90, active: 80, recovery: 170, damage: 8, range: 46, cost: 8 },
  heavy: { startup: 260, active: 100, recovery: 340, damage: 20, range: 56, cost: 24 },
};
export const DODGE = { time: 280, invulnerable: 220, speed: 270, cost: 22, recovery: 120 };
export const BOSS = { hp: 300, speed: 45, rest: 650 };
export const BOSS_ATTACKS = {
  overhead: { startup: 750, active: 120, recovery: 800, damage: 30, range: 70 },
  sweep: { startup: 550, active: 160, recovery: 650, damage: 18, range: 100 },
};

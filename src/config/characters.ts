export type CharacterId = 'anger' | 'ember' | 'gruss';

export const VERSUS_RULES = {
  hp: 100,
  energyRegen: 4,
  energyFromDamage: 1,
  attackerEnergyMultiplier: 1.2,
  damageKnockback: 14,
  damageInvulnerability: 0.24,
  jumpVelocity: 250,
  gravity: 680,
  heavyDamageSoundThreshold: 20,
} as const;

export const CHARACTERS = {
  anger: { name: 'ANGER', color: 0x9b363b, fx: 0xe8e2d4, info: 'Serang: Dash tebas\nSkill: 3x tebas\nUltimate: Mengamuk' },
  ember: { name: 'EMBER', color: 0xe4621f, fx: 0xff8a1f, info: 'Serang: Pukulan api\nSkill: Bola api\nUltimate: Hujan meteor' },
  gruss: { name: 'GRUSS', color: 0x4d5a6b, fx: 0x9d7bff, info: 'Serang: Ayun palu\nSkill: Perisai penuh\nUltimate: Gempa' },
} as const;

export const VERSUS_STATS = {
  anger: {
    speed: 110,
    lightDamage: 9,
    lightCooldown: 0.8,
    dashDistance: 50,
    dashDuration: 0.14,
    dashHitMargin: 12,
    skillDamage: 4,
    skillCooldown: 3,
    skillHits: 3,
    skillDuration: 0.45,
    skillRange: 48,
    skillAnimationDuration: 0.18,
    ultDuration: 5,
    ultSpeedMultiplier: 1.6,
    ultCooldownMultiplier: 0.6,
  },
  ember: {
    speed: 95,
    lightDamage: 6,
    lightCooldown: 0.45,
    lightRange: 44,
    lightAnimationDuration: 0.22,
    skillDamage: 10,
    skillCooldown: 1.5,
    skillAnimationDuration: 0.2,
    projectileSpeed: 230,
    projectileSpawnOffset: 14,
    projectileYoffset: 2,
    projectileHitRadius: 12,
    projectileHeightTolerance: 40,
    ultDamage: 28,
    ultRadius: 45,
    meteorWarning: 1,
    meteorFallDuration: 0.45,
    meteorImpactDuration: 0.22,
    meteorSpawnY: -30,
    meteorFloorOffset: 12,
    ultAnimationDuration: 0.35,
  },
  gruss: {
    speed: 65,
    lightDamage: 13,
    lightCooldown: 1,
    lightWindup: 0.35,
    lightRange: 58,
    lightAnimationDuration: 0.3,
    shieldDuration: 1.5,
    shieldCooldown: 6,
    quakeWindup: 1.2,
    quakeDamage: 30,
    quakeRange: 110,
    quakeGroundTolerance: 3,
    quakeAnimationDuration: 0.35,
  },
} as const;

export type Pose = { t?: number; walking?: boolean; attack?: number; flash?: boolean };

/** Menggambar karakter dengan kaki di (x, y). attack bernilai 0..1 selama ayunan. */
export function drawCharacter(g: Phaser.GameObjects.Graphics, id: CharacterId, x: number, y: number, face: number, pose: Pose = {}): void {
  const { t = 0, walking = false, attack = 0, flash = false } = pose;
  const c = CHARACTERS[id];
  const body = flash ? 0xffffff : c.color;
  const walkRate = id === 'gruss' ? 7 : 14;
  const step = walking ? Math.round(Math.sin(t * walkRate) * (id === 'gruss' ? 2 : 4)) : 0;
  const bounce = id === 'gruss' ? 1 : 2;
  const by = y - Math.round(walking ? Math.abs(Math.sin(t * walkRate)) * bounce : Math.sin(t * 3) + 1);
  const bx = x + Math.round(face * attack * 7);
  const side = (offset: number, width: number) => (face > 0 ? bx + offset : bx - offset - width);
  // Ayunan senjata: dari atas ke depan.
  const a = attack > 0 ? -1.4 + (1 - attack) * 2 : -1.35;
  const hand = { x: bx + face * 11, y: by - 22 };
  const tip = (len: number) => ({ x: hand.x + face * Math.cos(a) * len, y: hand.y + Math.sin(a) * len });

  if (id === 'ember') {
    g.fillStyle(body).fillTriangle(bx, by - 34, x - 14 - step, y, x + 14 - step, y);
    g.fillStyle(0x4a1d16).fillTriangle(bx - face * step, by - 56, bx - 11, by - 30, bx + 11, by - 30);
    g.fillStyle(0xd2a89a).fillRect(bx - 5, by - 38, 10, 9);
    g.fillStyle(0xffd35a).fillRect(side(2, 3), by - 35, 3, 3);
    const orb = tip(8 + attack * 10);
    g.fillStyle(0xff8a1f).fillCircle(orb.x, orb.y, 5 + Math.sin(t * 12) + attack * 3);
    g.fillStyle(0xffd35a).fillCircle(orb.x, orb.y - 2, 2);
    return;
  }
  const big = id === 'gruss' ? 4 : 0;
  g.fillStyle(0x2d1c25).fillRect(x - 9 - big + step, y - 12, 7 + big / 2, 12).fillRect(x + 2 + big - step, y - 12, 7 + big / 2, 12);
  g.fillStyle(body).fillRect(bx - 12 - big, by - 29 - big, 24 + big * 2, 18 + big);
  g.fillStyle(0x8f8a94).fillRect(bx - 14 - big, by - 31 - big, 8, 7).fillRect(bx + 6 + big, by - 31 - big, 8, 7);
  g.fillStyle(id === 'gruss' ? 0x2b3240 : 0x5d5866).fillRect(bx - 8, by - 43 - big, 16, 13)
    .fillRect(bx - 11 - big, by - 48 - big, 4, 8).fillRect(bx + 7 + big, by - 48 - big, 4, 8);
  g.fillStyle(id === 'gruss' ? 0x9d7bff : 0xff5a5a).fillRect(side(1, 6), by - 38 - big, 6, 2);
  const end = tip(28);
  g.lineStyle(id === 'gruss' ? 3 : 4, id === 'gruss' ? 0x6b4a36 : 0xd8d1c4).lineBetween(hand.x, hand.y, end.x, end.y);
  if (id === 'gruss') g.fillStyle(0x8f8a94).fillRect(end.x - 6, end.y - 6, 12, 12);
}

export type CharacterId = 'anger' | 'ember' | 'gruss';

const KIT = '\nSerang · Gelombang · Ultimate';
export const CHARACTERS = {
  anger: { name: 'ANGER', color: 0x9b363b, fx: 0xe8e2d4, info: 'Pendekar pedang' + KIT },
  ember: { name: 'EMBER', color: 0xe4621f, fx: 0xff8a1f, info: 'Penyihir api' + KIT },
  gruss: { name: 'GRUSS', color: 0x4d5a6b, fx: 0x9d7bff, info: 'Raksasa palu' + KIT },
} as const;

export type Pose = { t?: number; walking?: boolean; attack?: number; flash?: boolean };

/** Menggambar karakter dengan kaki di (x, y). attack bernilai 0..1 selama ayunan. */
export function drawCharacter(g: Phaser.GameObjects.Graphics, id: CharacterId, x: number, y: number, face: number, pose: Pose = {}): void {
  const { t = 0, walking = false, attack = 0, flash = false } = pose;
  const c = CHARACTERS[id];
  const body = flash ? 0xffffff : c.color;
  const step = walking ? Math.round(Math.sin(t * 14) * 4) : 0;
  const by = y - Math.round(walking ? Math.abs(Math.sin(t * 14)) * 2 : Math.sin(t * 3) + 1);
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

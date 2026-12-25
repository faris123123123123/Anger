export type CharacterId = 'anger' | 'ember';

export const CHARACTERS = {
  anger: { name: 'ANGER', fire: false, speed: 105, color: 0x9b363b, info: 'Pendekar pedang\nTebas · Terjang · Tebasan besar' },
  ember: { name: 'EMBER', fire: true, speed: 92, color: 0xe4621f, info: 'Penyihir api\nPukul · Bola api · Meteor' },
} as const;

/** Menggambar karakter dengan kaki di (x, y). Siluet keduanya sengaja berbeda. */
export function drawCharacter(g: Phaser.GameObjects.Graphics, id: CharacterId, x: number, y: number, face: number, flash = false): void {
  const c = CHARACTERS[id];
  const body = flash ? 0xffffff : c.color;
  const side = (offset: number, width: number) => (face > 0 ? x + offset : x - offset - width);
  if (c.fire) {
    // Jubah panjang, tudung runcing, api di tangan.
    g.fillStyle(body).fillTriangle(x, y - 34, x - 14, y, x + 14, y);
    g.fillStyle(0x4a1d16).fillTriangle(x, y - 56, x - 11, y - 30, x + 11, y - 30);
    g.fillStyle(0xd2a89a).fillRect(x - 5, y - 38, 10, 9);
    g.fillStyle(0xffd35a).fillRect(side(2, 3), y - 35, 3, 3);
    g.fillStyle(0xff8a1f).fillCircle(x + face * 14, y - 20, 5);
    g.fillStyle(0xffd35a).fillCircle(x + face * 14, y - 22, 2);
  } else {
    // Badan lebar berzirah, helm bertanduk, pedang.
    g.fillStyle(0x2d1c25).fillRect(x - 9, y - 12, 7, 12).fillRect(x + 2, y - 12, 7, 12);
    g.fillStyle(body).fillRect(x - 12, y - 29, 24, 18);
    g.fillStyle(0x8f8a94).fillRect(x - 14, y - 31, 8, 7).fillRect(x + 6, y - 31, 8, 7);
    g.fillStyle(0x5d5866).fillRect(x - 8, y - 43, 16, 13).fillRect(x - 11, y - 48, 4, 8).fillRect(x + 7, y - 48, 4, 8);
    g.fillStyle(0xff5a5a).fillRect(side(1, 6), y - 38, 6, 2);
    g.fillStyle(0xd8d1c4).fillRect(side(13, 4), y - 46, 4, 28);
  }
}

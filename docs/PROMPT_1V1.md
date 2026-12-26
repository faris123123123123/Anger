# PROMPT: Perbaiki 1v1 ANGER dan tambahkan pengaturan kontrol 2 pemain

## Peran
Kamu senior game developer Phaser 3 + TypeScript. Bekerja di repo `faris123123123123/Anger` (Vite, deploy Vercel, kanvas 480x270).

## Konteks
- Mode cerita: `src/scenes/Fight.ts` (Anger vs boss Gruss). JANGAN diubah perilakunya.
- Mode 1v1 satu keyboard: `src/scenes/CharacterSelect.ts`, `src/scenes/Versus.ts`, `src/config/characters.ts` (Anger dan Ember).
- Pengaturan: `src/scenes/Settings.ts`, `src/systems/SettingsManager.ts`, `src/config/controls.ts`, `src/config/settings.ts`.
- Mulai dari branch `main`. Jangan merge `feat/resilient-fullscreen` (build-nya gagal).

## Tugas 1 (kritis): 1v1 tidak bisa dimainkan
Penyebab: di `Versus.ts`, `addKeys` diberi string `'left:A,right:D,...'`. Phaser tidak memahami format itu, sehingga `f.keys.right` bernilai undefined dan muncul `Cannot read properties of undefined (reading 'isDown')`.

Perbaikan: kirim objek.
```ts
{ left: 'A', right: 'D', jump: 'W', hit: 'F', skill: 'G', ult: 'H' }
{ left: 'LEFT', right: 'RIGHT', jump: 'UP', hit: 'J', skill: 'K', ult: 'L' }
```
Ubah tipe parameter `map` menjadi `Record<string, string>`.

## Tugas 2: kontrol bisa diatur
1. Di Settings, tambahkan halaman "KONTROL 1V1" dengan dua kolom: P1 dan P2.
2. Aksi per pemain: kiri, kanan, lompat, serang, jurus, ultimate.
3. Klik sebuah aksi, tampilkan "TEKAN TOMBOL...", lalu simpan tombol berikutnya. ESC membatalkan.
4. Tolak tombol yang sudah dipakai aksi atau pemain lain, juga ESC, R, C, dan ENTER. Tampilkan pesan yang jelas.
5. Tombol "RESET DEFAULT" memakai nilai pada Tugas 1.
6. Simpan lewat SettingsManager. Data lama tanpa kontrol 1v1 harus tetap terbaca (isi default, jangan reset pengaturan lain). Data rusak kembali ke default.
7. `Versus.ts` membaca binding tersimpan, dan teks petunjuk di layar mengikuti binding tersebut.
8. Semua bisa dipakai dengan mouse, teks tidak bertumpuk pada 480x270.

## Tugas 3: posisi layar
Di Safari (macOS) kanvas turun jauh ke bawah dan bagian bawahnya berisiko terpotong. Dugaan: `place-items: center` di `index.html` bertabrakan dengan `Phaser.Scale.CENTER_BOTH`. Pakai satu cara pemusatan saja, lalu pastikan kanvas utuh dan di tengah pada Safari, Chrome, saat resize, dan fullscreen.

## Tugas 4: kenyamanan bermain
- Hitung mundur 3, 2, 1, FIGHT sebelum ronde.
- Cegah scroll halaman oleh tombol panah.
- Lepaskan semua tombol saat tab kehilangan fokus.
- Layar menang menawarkan R ulang, C pilih karakter, ESC menu.

## Batasan
- Tanpa dependensi baru. Tanpa mode online.
- Jangan jalankan `npm audit fix --force`.
- Perubahan kecil dan terfokus; jangan menulis ulang file yang tidak terkait.

## Kriteria selesai
- [ ] `npm run build` lulus tanpa error TypeScript.
- [ ] Tidak ada error di console dari menu sampai ada pemenang.
- [ ] P1 dan P2 bisa bergerak, lompat, menyerang, dan memakai jurus bersamaan.
- [ ] Ultimate keluar saat energi penuh.
- [ ] Binding baru tetap tersimpan setelah refresh.
- [ ] Mode PLAY lawan Gruss tetap berfungsi.
- [ ] Diuji di browser, bukan hanya build.

## Cara kerja
Audit dulu, lalu kerjakan Tugas 1 dan uji. Lanjutkan Tugas 2 sampai 4. Laporkan file yang diubah dan hasil uji dengan jujur. Jangan push atau deploy sebelum pemilik repo menyetujui.

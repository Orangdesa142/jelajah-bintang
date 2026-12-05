# Jelajah Bintang — RPG Eksplorasi Antariksa

[![Best Space Exploration Game](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Orangdesa142/jelajah-bintang/rank.svg)](https://make.fun)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Orangdesa142/jelajah-bintang/reward.svg)](https://make.fun)

RPG eksplorasi luar angkasa 2D. Kamu astronot di Markas Zeta, Sektor Zeta-9:
pindai planet dengan Radar, terbang melewati hujan asteroid, menambang kristal
di planet asing, lalu pulang sebelum semuanya hilang.

**Mekanik khas: "Kristal BELUM DIAMANKAN".** Semua kristal hasil tambang
berstatus BELUM DIAMANKAN sampai kamu kembali ke Markas Zeta. Kalau kapal
rusak atau BBM habis di perjalanan pulang, SEMUA kristal BELUM DIAMANKAN
hilang. Pulang sekarang dan amankan, atau lanjut menambang dan ambil risiko?

Mainkan di sini: https://make.fun/r/1eqdtd88

## Cara Main

1. **Radar** — masuk bangunan RADAR, tekan **PINDAI PLANET** (bayar kredit)
   untuk menemukan planet baru.
2. **Hanggar** — isi BBM, pilih planet, tekan **TERBANG**. Hindari asteroid
   dengan geser kiri-kanan (panah / A-D / seret jari).
3. **Menambang** — di planet, dekati batu lalu **tahan E** (atau tahan tombol
   AKSI) sampai cincin progres penuh. Kristal masuk kargo sebagai
   BELUM DIAMANKAN.
4. **Pulang** — kembali ke markas supaya kristal jadi AMAN, lalu jual di
   **PASAR** dan upgrade Radar & Kapal di **BENGKEL**.
5. **Misi utama** — amankan Inti Bintang pertama (planet Nexa / Stellara)
   untuk memenangkan game. Ada 4 misi sampingan dan 12 medali untuk dikumpulkan.

## Kontrol

- **Keyboard:** WASD / panah untuk bergerak, **E** aksi, **Esc** keluar,
  **M** buka Star Atlas.
- **Sentuh:** joystick virtual kiri bawah, tombol **AKSI** kanan bawah,
  tap pintu bangunan untuk masuk.
- Mainkan dalam posisi **landscape** (menyamping).

## Teknologi

Game 2D canvas (1280×720), 100% offline — tanpa CDN, tanpa font eksternal,
tanpa koneksi internet. Semua gambar dan suara ada di dalam `game/assets/`.

Struktur repo: `game/index.html` + `game/src/*.js` (logika & gambar),
`game/assets/` (gambar FLUX + sprite + SFX), `screenshots/` (4 gambar
staging), `main.ts` (entrypoint pengiriman, menulis `dossier.json`).

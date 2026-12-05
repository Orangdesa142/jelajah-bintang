# Jelajah Radar

[![Best Space Exploration Game](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Orangdesa142/jelajah-bintang/rank.svg)](https://make.fun)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Orangdesa142/jelajah-bintang/reward.svg)](https://make.fun)

Mainkan di sini: https://make.fun/r/1eqdtd88

## Tentang game

**Jelajah Radar** adalah game eksplorasi luar angkasa. Kamu menerbangkan pesawat **Astra-V** dari **Markas Zeta, Sektor Zeta-9**: terbang dengan radar PING, petakan 15 planet teknologi di 5 sektor, kumpulkan kristal energi, hindari asteroid — lalu pulang ke markas untuk mengamankan hasilmu.

## Mekanik khas: Kristal BELUM DIAMANKAN

Semua kristal yang kamu kumpulkan berstatus **BELUM DIAMANKAN**. Kristal baru jadi **AMAN** saat pesawatmu menyentuh Markas Zeta. Kalau lambungmu hancur atau energimu habis di luar markas, **semua kristal BELUM DIAMANKAN hilang** — kristal AMAN tidak pernah hilang. Tabrakan asteroid juga menjatuhkan 25% kristal yang kamu bawa. Jadi: lanjut menjelajah, atau pulang dan simpan?

## Cara main

1. **Luncur** dari Markas Zeta — lambung 100, energi 100.
2. **PING radar** (15 energi) untuk mencari planet yang belum dipetakan (blip `???`).
3. **Petakan planet** — PING dalam radius 500 px: nama planet muncul dan 12 kristal dilepas di sekitarnya.
4. **Kumpulkan kristal**, lalu **pulang ke Markas Zeta** untuk mengamankannya.
5. **Naik sektor** — petakan 3 planet di satu sektor untuk membuka sektor berikutnya.
6. **Menang** — petakan 15 planet, amankan Inti Bintang pertama, dan kembali ke Markas Zeta.

Ada juga misi utama **Project Horizon**, 6 misi sampingan, dan 12 medali — semuanya tercatat di layar poster **STAR ATLAS**.

## Kontrol

### Keyboard

| Tombol | Aksi |
|---|---|
| `W` / `↑` (tahan) | DORONG / thrust maju |
| `A` / `D` atau `←` / `→` | Rotasi pesawat |
| `Spasi` | PING radar (15 energi) |
| `Shift` (tahan) | BOOST — kecepatan ×1,7, energi ×2,5 |
| `P` / `Esc` | Jeda |

### Sentuh (HP, landscape)

| Kontrol | Aksi |
|---|---|
| Joystick virtual (kiri bawah) | Arah + dorong |
| Tombol **DORONG** (kanan bawah) | Tahan untuk thrust maju |
| Tombol **PING (15 ⚡)** (kanan bawah) | Tap untuk PING radar |
| Tombol jeda (kanan atas) | Jeda |

## Teknologi

Vanilla JS + Canvas, tanpa library dan tanpa CDN. Sepenuhnya offline — semua gambar dan suara adalah file lokal di `game/assets/`. Progres tersimpan otomatis di localStorage.

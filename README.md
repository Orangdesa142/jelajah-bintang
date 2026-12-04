[![Bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) [![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Orangdesa142/jelajah-bintang/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) [![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Orangdesa142/jelajah-bintang/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# jelajah-bintang

**Jelajah Bintang** — RPG eksplorasi antariksa 2D top-down. Kamu seorang astronot di Markas Zeta, Sektor Zeta-9. Pindai planet dengan Radar, terbang menghindari asteroid, tambang kristal energi dengan berjalan kaki, lalu pulang ke markas untuk mengamankan hasilmu.

## Mekanik khas: Kristal BELUM DIAMANKAN

Semua kristal hasil tambang berstatus **BELUM DIAMANKAN** sampai kamu kembali ke Markas Zeta. Kalau kapal rusak (asteroid) atau BBM habis dalam perjalanan pulang, **semua kristal BELUM DIAMANKAN hilang**. Pulang sekarang dan amankan, atau lanjut menambang dan ambil risiko?

## Isi game

- **10 planet bernama** (Verdia, Pyro, Kryos, Umbra, Aquaria, Ferrum, Mycelia, Aurelia, Nexa, Stellara) — masing-masing dengan tema, jarak, sumber daya, dan hazard sendiri.
- **5 tingkat kelangkaan batu** — Batu Besi (10💰) sampai Inti Bintang legendaris (400💰). Planet yang lebih jauh memberi peluang batu langka lebih besar; planet jarak 9+ selalu punya Inti Bintang.
- **4 bangunan markas** — Lab Radar (pindai planet baru), Landasan Pesawat (terbang), Pasar (jual kristal aman), Bengkel (upgrade Radar & Kapal sampai lv 5).
- **12 medali** dan **4 misi sampingan**, ditampilkan di HUD dan layar hasil misi gaya poster.
- **STAR ATLAS** — poster peta bintang semua 10 planet.
- **Hazard planet** tiap ~20 detik, **asteroid** saat terbang, BBM dan hull yang harus dijaga.
- **Astronot bone rig 10 segmen** dengan siklus jalan, animasi beliung berfase + hitstop, napas idle, dan kedip visor.
- Kontrol keyboard (WASD/panah + E), mouse, dan sentuh (joystick virtual + tombol AKSI). SFX synth WebAudio, tanpa file audio.

## Cara jalanin

```sh
node serve.ts
```

Lalu buka http://localhost:8080/ di browser. Tanpa build step, tanpa jaringan — semua aset lokal di `game/`.

## Screenshot

Empat adegan deterministik tersedia lewat `?shot=`:

- `?shot=base` — Markas Zeta yang ramai + HUD lengkap
- `?shot=planet` — menambang Kuarsa Ungu di Umbra
- `?shot=flight` — roket menghindari asteroid di nebula
- `?shot=atlas` — poster STAR ATLAS

<sub>Entered on [make.fun](https://make.fun/?ref=1eqdtd88&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>

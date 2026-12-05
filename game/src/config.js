// ============================================================================
// JELAJAH RADAR v4 — config.js
// Konstanta + data sektor/planet/misi/medali (sesuai v4-design.md §5, §7–§10).
// Vanilla JS, tanpa library / CDN. Semua path relatif di dalam game/.
// ============================================================================
"use strict";

var JR_CONFIG = {
  // View / dunia
  VIEW_W: 1280,
  VIEW_H: 720,
  WORLD_W: 2800,
  WORLD_H: 2000,

  // Fisika terbang (§5)
  THRUST_ACCEL: 240,      // px/s^2
  MAX_SPEED: 280,         // px/s
  BOOST_MULT: 1.7,        // kecepatan maks BOOST = 476 px/s
  ROT_SPEED: 200,         // derajat/detik
  DRAG: 0.35,             // /detik saat tidak thrust
  BRAKE_DRAG: 4.0,        // /detik saat REM ditahan (berhenti ~0,5-1 dtk dari kec. penuh)
  BRAKE_STOP_SPEED: 5,    // px/s — di bawah ini saat REM, kecepatan dijepit ke 0
  ENERGY_THRUST: 4,       // /detik
  ENERGY_BOOST: 10,       // /detik
  ENERGY_IDLE: 0.5,       // /detik
  EDGE_BOUNCE: 0.8,       // pantulan tepi sektor

  // Radar PING (§7)
  PING_COST: 15,          // energi
  PING_COOLDOWN: 1.5,     // detik
  PING_RADIUS: 500,       // px dari pesawat
  PING_MAP_SCORE: 100,    // skor per planet terpetakan
  CRYSTALS_PER_PLANET: 12,

  // Asteroid & tabrakan (§8)
  ASTEROID_SPEED_MIN: 40,
  ASTEROID_SPEED_MAX: 90,
  ASTEROID_ROT_MIN: 10,   // derajat/detik
  ASTEROID_ROT_MAX: 60,
  DMG_GREY: 12,
  DMG_BROWN: 18,
  DMG_DEBRIS: 8,
  KNOCKBACK: 120,         // px/s
  SHAKE_TIME: 0.25,       // detik
  INVULN_TIME: 1.0,       // detik setelah tabrakan
  NEAR_MISS_DIST: 60,     // px di luar radius gabungan
  NEAR_MISS_SCORE: 5,
  RADIATION_DRAIN: 3,     // energi/detik di zona badai (S4)
  ENERGY_CELL_AMOUNT: 30,
  ENERGY_CELLS_PER_SECTOR: 4,

  // Markas
  BASE_RADIUS: 70,

  // Kristal
  CRYSTAL_DROP_PCT: 0.25, // 25% kristal BELUM DIAMANKAN jatuh saat tabrakan

  // Skor misi
  MISSION_SCORE: 250,
};

// Nilai skor kristal per tier (§9)
var JR_TIERS = {
  shard:    { name: "Data-Shard",    value: 10,  color: "#7dff9a" },
  qubit:    { name: "Qubit-Crystal", value: 40,  color: "#7fd4ff" },
  photon:   { name: "Photon-Gem",    value: 120, color: "#ffe14d" },
  relic:    { name: "Relik Kuno",    value: 250, color: "#ff9d4d" },
  starcore: { name: "Inti Bintang",  value: 400, color: "#ff5df2" },
};

// Gambar planet yang tersedia (hanya 5 file v4-assets). 15 planet dipetakan ke
// gambar terdekat + hue-rotate berbeda supaya tiap planet tetap terasa beda.
var JR_PLANET_IMG = {
  verdia:  "assets/planet-verdia.jpg",
  pyro:    "assets/planet-pyro.jpg",
  kryos:   "assets/planet-kryos.jpg",
  umbra:   "assets/planet-umbra.jpg",
  aquaria: "assets/planet-aquaria.jpg",
};

// Tabel sektor & planet (§9): 5 sektor x 3 planet = 15 planet.
var JR_SECTORS = [
  {
    n: 1, name: "Alpha-Grid", theme: "Sirkuit Kripto",
    hazard: "Asteroid abu-abu lambat", asteroids: 8,
    planets: [
      { id: "verdian",  name: "Verdia",   img: "verdia",  hue: 0,   color: "#39ff88", tier: "shard", radius: 82 },
      { id: "pyro",     name: "Pyro",     img: "pyro",     hue: 0,   color: "#ff6a2a", tier: "shard", radius: 78 },
      { id: "dirga56",  name: "Dirga-56", img: "pyro",     hue: 55,  color: "#e8b34a", tier: "shard", radius: 88 },
    ],
  },
  {
    n: 2, name: "Beta-Quantum", theme: "Inti Komputasi Kuantum",
    hazard: "Asteroid coklat berputar", asteroids: 11,
    planets: [
      { id: "kryos",    name: "Kryos",    img: "kryos",    hue: 0,   color: "#9fe8ff", tier: "qubit", radius: 84 },
      { id: "aquaria",  name: "Aquaria",  img: "aquaria",  hue: 0,   color: "#2a9dff", tier: "qubit", radius: 80 },
      { id: "ferrum",   name: "Ferrum",   img: "umbra",    hue: -40, color: "#b9c4d6", tier: "qubit", radius: 76 },
    ],
  },
  {
    n: 3, name: "Gamma-Silicon", theme: "Pabrik Mikrochip",
    hazard: "Puing satelit tajam", asteroids: 14,
    planets: [
      { id: "umbra",    name: "Umbra",    img: "umbra",    hue: 0,   color: "#b06bff", tier: "photon", radius: 82 },
      { id: "mycelia",  name: "Mycelia",  img: "verdia",  hue: 70,  color: "#8fd14f", tier: "photon", radius: 78 },
      { id: "aurelia",  name: "Aurelia",  img: "pyro",     hue: 30,  color: "#ffd24d", tier: "photon", radius: 90 },
    ],
  },
  {
    n: 4, name: "Delta-Photon", theme: "Jaringan Serat Optik",
    hazard: "Badai radiasi", asteroids: 17,
    planets: [
      { id: "vexa3",    name: "Vexa-3",   img: "kryos",    hue: 60,  color: "#4df2e8", tier: "photon", radius: 80 },
      { id: "lumen12",  name: "Lumen-12", img: "kryos",    hue: -30, color: "#eafcff", tier: "relic",  radius: 86 },
      { id: "kappa7",   name: "Kappa-7",  img: "umbra",    hue: 90,  color: "#ff4dd2", tier: "photon", radius: 78 },
    ],
  },
  {
    n: 5, name: "Omega-Core", theme: "Pusat Data Utama",
    hazard: "Hujan asteroid padat", asteroids: 22,
    planets: [
      { id: "nexa",       name: "Nexa",        img: "umbra", hue: -70, color: "#9aa3ad", tier: "relic", radius: 84 },
      { id: "stellara",   name: "Stellara",    img: "umbra", hue: 130, color: "#c04dff", tier: "starcore", radius: 92 },
      { id: "zenithprime",name: "Zenith Prime",img: "pyro",  hue: 90,  color: "#ff4d4d", tier: "starcore", radius: 96 },
    ],
  },
];

// Misi sampingan (§10.2) + misi utama
var JR_MISSIONS = [
  { id: "main", name: "Project Horizon", desc: "Petakan 15 planet, amankan Inti Bintang pertama, dan kembali ke Markas Zeta." },
  { id: "s1", name: "Pelari Kilat", desc: "Petakan 1 planet < 30 detik sejak luncur, tanpa tabrakan." },
  { id: "s2", name: "Dilema Penimbun", desc: "Bawa 50+ kristal BELUM DIAMANKAN sekaligus ke Markas Zeta." },
  { id: "s3", name: "Penjelajah Buta", desc: "Petakan 1 planet dengan total 2 PING atau kurang sepanjang run." },
  { id: "s4", name: "Ahli Manuver", desc: "Lewati 30 asteroid dari jarak dekat (< 60 px) tanpa tabrakan." },
  { id: "s5", name: "Pedagang Kristal", desc: "Amankan total 200 kristal." },
  { id: "s6", name: "Penyelamat Sempurna", desc: "Selesaikan 1 sektor penuh tanpa kehilangan satu kristal pun." },
];

// Medali (§10.3) — 12 medali
var JR_MEDALS = [
  { id: "scanner-pertama",   name: "Pemindai Pemula",    desc: "Petakan planet pertama." },
  { id: "kartografer",       name: "Kartografer",        desc: "Petakan 15 planet." },
  { id: "pemburu-inti",      name: "Pemburu Inti Bintang", desc: "Amankan Inti Bintang pertama." },
  { id: "baron-kristal",     name: "Baron Kristal",      desc: "Amankan 100 kristal total." },
  { id: "pedagang-kaya",     name: "Pedagang Kaya",      desc: "Amankan 500 kristal total." },
  { id: "pilot-tangguh",     name: "Pilot Tangguh",      desc: "Pulang ke Markas Zeta dengan lambung 10% atau kurang sambil membawa kristal." },
  { id: "penyelamat-kristal", name: "Penyelamat Kristal", desc: "Amankan 10 kristal BELUM DIAMANKAN tanpa kehilangan satu pun dalam satu run." },
  { id: "ahli-radar",        name: "Ahli Radar",         desc: "Pakai PING 100 kali." },
  { id: "penakluk-badai",    name: "Penakluk Badai",     desc: "Selamat dari 5 zona badai radiasi (Sektor 4)." },
  { id: "tanpa-gores",       name: "Tanpa Gores",        desc: "Selesaikan 1 sektor tanpa tabrakan sama sekali." },
  { id: "kapten-zeta",       name: "Kapten Zeta",        desc: "Selesaikan Sektor 1-3." },
  { id: "legenda-zeta",      name: "Legenda Zeta",       desc: "Dapatkan semua 11 medali di atas." },
];

// Daftar gambar yang dimuat (semua file lokal di dalam game/)
var JR_IMAGE_PATHS = {
  ship:      "assets/ship.jpg",
  asteroid:  "assets/asteroid.jpg",
  crystal:   "assets/crystal.jpg",
  starfield: "assets/starfield.jpg",
  titleHero: "assets/title-hero.jpg",
  verdia:  JR_PLANET_IMG.verdia,
  pyro:    JR_PLANET_IMG.pyro,
  kryos:   JR_PLANET_IMG.kryos,
  umbra:   JR_PLANET_IMG.umbra,
  aquaria: JR_PLANET_IMG.aquaria,
};

// SFX lokal (semua file lokal di dalam game/)
var JR_SFX_PATHS = {
  ping:    "assets/sfx/ping.mp3",
  pickup:  "assets/sfx/pickup.mp3",
  hit:     "assets/sfx/hit.mp3",
  win:     "assets/sfx/win.mp3",
  lose:    "assets/sfx/lose.mp3",
  thrust:  "assets/sfx/thrust.mp3",
};

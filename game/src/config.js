// config.js — Satu-satunya tempat data dunia Jelajah Bintang v3.
// Semua angka & daftar (planet, tier batu, medali, misi, bangunan, level)
// tinggal di sini supaya modul lain hanya membaca, bukan mengarang angka.
// Komentar Bahasa Indonesia. Game 100% offline: tidak ada URL di file ini.

// Ukuran tampilan logis (canvas 1280x720, diskalakan oleh fitCanvas).
export const VIEW_W = 1280;
export const VIEW_H = 720;

// Kunci penyimpanan di localStorage (versi 3 — save lama tidak dibaca).
export const SAVE_KEY = 'jelajah-bintang-save-v3';

// --- Kondisi awal pemain baru ---------------------------------------------
export const START_CREDITS = 100;
export const START_FUEL = 100;
export const START_HULL = 100;
export const START_RADAR_LEVEL = 1;
export const START_SHIP_LEVEL = 1;
export const MAX_LEVEL = 5;

// --- Ekonomi ---------------------------------------------------------------
export const SCAN_BASE_COST = 40; // biaya dasar pindai radar
export const SCAN_COST_PER_LEVEL = 20; // tambahan biaya per level radar
export const FUEL_PRICE = 5; // kredit per unit BBM
export const RADAR_UPGRADE_COST = 150; // dikali level radar saat ini
export const SHIP_UPGRADE_COST = 200; // dikali level kapal saat ini

// BBM yang dibutuhkan untuk SATU arah perjalanan, per satuan jarak planet.
export const FUEL_PER_DISTANCE = 10;
// Lama satu arah penerbangan, dalam detik (konsisten untuk semua jarak).
export const FLIGHT_SECONDS = 6;

// --- 10 planet, diurutkan dari yang terdekat -------------------------------
export const PLANETS = [
  { id: 'verdia', name: 'Verdia', theme: 'Hutan lebat', distance: 1, resources: 'Batu Besi · Kuarsa Hijau', hazard: 'Tanaman berduri', hazardName: 'Tanaman Berduri', color: '#3fae5a', bg: 'bg-verdia.jpg', quartzColor: '#7fe08a' },
  { id: 'pyro', name: 'Pyro', theme: 'Gurun lava', distance: 2, resources: 'Batu Besi · Kuarsa Merah', hazard: 'Semburan lava', hazardName: 'Semburan Lava', color: '#e8642a', bg: 'bg-pyro.jpg', quartzColor: '#ff7a5c' },
  { id: 'kryos', name: 'Kryos', theme: 'Es abadi', distance: 3, resources: 'Kuarsa Biru · Es Kristal', hazard: 'Badai salju', hazardName: 'Badai Salju', color: '#7ec8f0', bg: 'bg-kryos.jpg', quartzColor: '#8fd4ff' },
  { id: 'umbra', name: 'Umbra', theme: 'Lembah kristal', distance: 4, resources: 'Kuarsa Ungu', hazard: 'Kristal tajam', hazardName: 'Kristal Tajam', color: '#a55eea', bg: 'bg-umbra.jpg', quartzColor: '#c78bfa' },
  { id: 'aquaria', name: 'Aquaria', theme: 'Lautan dangkal', distance: 5, resources: 'Mutiara Air · Kuarsa Biru', hazard: 'Ombak besar', hazardName: 'Ombak Besar', color: '#2ab7ca', bg: 'bg-aquaria.jpg', quartzColor: '#6fd8e8' },
  { id: 'ferrum', name: 'Ferrum', theme: 'Padang magnet', distance: 6, resources: 'Bijih Magnet', hazard: 'Badai magnet', hazardName: 'Badai Magnet', color: '#8d9bb5', bg: 'bg-ferrum.jpg', quartzColor: '#b9c4d6' },
  { id: 'mycelia', name: 'Mycelia', theme: 'Dunia jamur raksasa', distance: 7, resources: 'Spora Bercahaya', hazard: 'Spora beracun', hazardName: 'Spora Beracun', color: '#e06ba8', bg: 'bg-mycelia.jpg', quartzColor: '#f28cc0' },
  { id: 'aurelia', name: 'Aurelia', theme: 'Planet bercincin', distance: 8, resources: 'Debu Emas', hazard: 'Hujan meteor kecil', hazardName: 'Hujan Meteor', color: '#f2c14e', bg: 'bg-aurelia.jpg', quartzColor: '#ffd97a' },
  { id: 'nexa', name: 'Nexa', theme: 'Reruntuhan kuno', distance: 9, resources: 'Artefak Kuno · Inti Bintang', hazard: 'Penjaga robot', hazardName: 'Penjaga Robot', color: '#c9a06a', bg: 'bg-nexa.jpg', quartzColor: '#e0b878' },
  { id: 'stellara', name: 'Stellara', theme: 'Jantung nebula', distance: 10, resources: 'Inti Bintang', hazard: 'Badai energi', hazardName: 'Badai Energi', color: '#ff5e8a', bg: 'bg-stellara.jpg', quartzColor: '#ff8fb0' },
];

// Planet yang dihitung bertema es untuk misi sampingan "Kunjungi 3 planet
// bertema es". Kryos jelas es; Aquaria lautan dingin dan Umbra lembah kristal
// es ikut dihitung supaya misi ini bisa selesai (hanya Kryos saja = mustahil).
export const ICE_PLANETS = ['kryos', 'aquaria', 'umbra'];

// --- 5 tingkat kelangkaan batu (indeks 0..4) --------------------------------
export const ROCK_TIERS = [
  { name: 'Batu Besi', price: 10, color: '#9aa5b1', img: 'crystal-iron.png', glow: '#b8c4d0' },
  { name: 'Kuarsa', price: 40, color: '#c78bfa', img: 'crystal-quartz.png', glow: '#d9a7ff' },
  { name: 'Kristal Langka', price: 120, color: '#4dd0e1', img: 'crystal-rare.png', glow: '#7fe8f5' },
  { name: 'Artefak Kuno', price: 250, color: '#f2c14e', img: 'crystal-artifact.png', glow: '#ffd97a' },
  { name: 'Inti Bintang', price: 400, color: '#ff5e8a', img: 'crystal-starcore.png', glow: '#ff9ec0' },
];

// Waktu menambang (detik) per tier: tier 0-1 cepat, Inti Bintang paling lama.
export const MINING_SECONDS = [1.2, 1.2, 1.8, 2.4, 3.0];

// --- 12 medali ---------------------------------------------------------------
export const MEDALS = [
  { id: 'pemula', name: 'Penambang Pemula', desc: 'Tambang 10 batu' },
  { id: 'kuarsa', name: 'Pemburu Kuarsa', desc: 'Tambang 100 batu' },
  { id: 'jelajah', name: 'Penjelajah', desc: 'Kunjungi 5 planet' },
  { id: 'kartografer', name: 'Kartografer', desc: 'Buka semua 10 planet' },
  { id: 'intibintang', name: 'Pemburu Inti Bintang', desc: 'Dapatkan Inti Bintang pertama (misi utama)' },
  { id: 'kaya', name: 'Pedagang Kaya', desc: 'Kumpulkan 5.000 kredit' },
  { id: 'tangguh', name: 'Pilot Tangguh', desc: 'Pulang dengan kapal rusak' },
  { id: 'penyelamat', name: 'Penyelamat Kristal', desc: 'Amankan 10 kristal BELUM DIAMANKAN tanpa kehilangan satu pun' },
  { id: 'ahli', name: 'Ahli Radar', desc: 'Upgrade Radar sampai maks' },
  { id: 'kapten', name: 'Kapten', desc: 'Upgrade Kapal sampai maks' },
  { id: 'badai', name: 'Penakluk Badai', desc: 'Selamat dari 5 hazard planet' },
  { id: 'legenda', name: 'Legenda Zeta', desc: 'Dapatkan semua medali di atas' },
];

// --- 4 misi sampingan ---------------------------------------------------------
export const SIDE_MISSIONS = [
  { id: 'jual-besi', name: 'Jual 20 Batu Besi', desc: 'Jual 20 Batu Besi di Pasar', target: 20 },
  { id: 'planet-es', name: 'Kunjungi 3 Planet Es', desc: 'Kunjungi 3 planet bertema es', target: 3 },
  { id: 'kuarsa-ungu', name: 'Amankan 5 Kuarsa Ungu', desc: 'Amankan 5 Kuarsa (tier Kuarsa) ke markas', target: 5 },
  { id: 'terbang-mulus', name: 'Terbang 10x Tanpa Rusak', desc: 'Terbang 10 kali tanpa kerusakan kapal', target: 10 },
];

// --- Level: jangkauan, tangki BBM, hull maks (indeks = level - 1) --------------
export const LEVEL = {
  max: 5,
  range: [2, 4, 6, 8, 10], // jarak planet terjauh per level kapal
  fuelTank: [100, 140, 180, 230, 300], // kapasitas BBM per level kapal
  hullMax: [100, 120, 140, 165, 200], // hull maks per level kapal
  // Radar level L bisa menemukan planet sampai jarak L * 2.
  radarReach: [2, 4, 6, 8, 10],
  scanBase: SCAN_BASE_COST,
  scanPerLevel: SCAN_COST_PER_LEVEL,
  fuelPrice: FUEL_PRICE,
  radarUpgradeCost: RADAR_UPGRADE_COST,
  shipUpgradeCost: SHIP_UPGRADE_COST,
};

// --- 4 bangunan markas ---------------------------------------------------------
// Jalur jalan (pita dek metal) berada di Y 500..620; bangunan berdiri di atas
// jalur, pintu di tengah bawah tiap bangunan menghadap ke jalur.
export const WALK_MIN_X = 40;
export const WALK_MAX_X = 1240;
export const WALK_MIN_Y = 500;
export const WALK_MAX_Y = 620;

export const BUILDINGS = [
  { id: 'radar', name: 'RADAR', color: '#22d3ee', x: 60, y: 300, w: 260, h: 190, doorX: 190, doorY: 490, interior: 'interior-radar', icon: 'radio' },
  { id: 'hangar', name: 'HANGGAR', color: '#facc15', x: 360, y: 300, w: 260, h: 190, doorX: 490, doorY: 490, interior: 'interior-hangar', icon: 'rocket' },
  { id: 'market', name: 'PASAR', color: '#fb923c', x: 660, y: 300, w: 260, h: 190, doorX: 790, doorY: 490, interior: 'interior-market', icon: 'coin' },
  { id: 'workshop', name: 'BENGKEL', color: '#ef4444', x: 960, y: 300, w: 260, h: 190, doorX: 1090, doorY: 490, interior: 'interior-workshop', icon: 'wrench' },
];

// Kecepatan jalan astronot (piksel/detik) — Bagian 5 spec.
export const WALK_SPEED = 220;
// Jarak (piksel) pemain ke pintu supaya pintu menyala & bisa dimasuki.
export const DOOR_NEAR = 70;

// --- Kerusakan ------------------------------------------------------------------
export const ASTEROID_DAMAGE = 15; // hull berkurang per tabrakan asteroid
export const HAZARD_DAMAGE = 10; // hull berkurang per kena hazard planet
export const CRASH_HULL = 40; // hull darurat setelah kapal rusak
export const CRASH_FUEL = 20; // BBM darurat setelah kapal rusak

// --- Layar-layar game ------------------------------------------------------------
export const SCREENS = ['title', 'base', 'interior-radar', 'interior-hangar', 'interior-market', 'interior-workshop', 'planet', 'flight', 'atlas', 'result', 'win'];

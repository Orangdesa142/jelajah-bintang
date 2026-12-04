// Jelajah Bintang — data dunia: planet, batu, medali, misi, biaya.
// Semua angka penyeimbang game tinggal di sini, supaya gampang diubah.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const START = {
  credits: 100,
  fuel: 100,
  hull: 100,
  radarLevel: 1,
  shipLevel: 1,
};

export const PLANETS = [
  { id: 'verdial', name: 'Verdia', theme: 'Hutan lebat', dist: 1, resource: 'Batu Besi · Kuarsa Hijau', hazard: 'Tanaman berduri', hazardName: 'Tanaman Berduri', color: '#3fae5a', bg: 'bg-verdia.jpg', quartzColor: '#7fe08a' },
  { id: 'pyro', name: 'Pyro', theme: 'Gurun lava', dist: 2, resource: 'Batu Besi · Kuarsa Merah', hazard: 'Semburan lava', hazardName: 'Semburan Lava', color: '#e8642a', bg: 'bg-pyro.jpg', quartzColor: '#ff7a5c' },
  { id: 'kryos', name: 'Kryos', theme: 'Es abadi', dist: 3, resource: 'Kuarsa Biru · Es Kristal', hazard: 'Badai salju', hazardName: 'Badai Salju', color: '#7ec8f0', bg: 'bg-kryos.jpg', quartzColor: '#8fd4ff' },
  { id: 'umbra', name: 'Umbra', theme: 'Lembah kristal', dist: 4, resource: 'Kuarsa Ungu', hazard: 'Kristal tajam', hazardName: 'Kristal Tajam', color: '#a55eea', bg: 'bg-umbra.jpg', quartzColor: '#c78bfa' },
  { id: 'aquaria', name: 'Aquaria', theme: 'Lautan dangkal', dist: 5, resource: 'Mutiara Air · Kuarsa Biru', hazard: 'Ombak besar', hazardName: 'Ombak Besar', color: '#2ab7ca', bg: 'bg-aquaria.jpg', quartzColor: '#6fd8e8' },
  { id: 'ferrum', name: 'Ferrum', theme: 'Padang magnet', dist: 6, resource: 'Bijih Magnet', hazard: 'Badai magnet', hazardName: 'Badai Magnet', color: '#8d9bb5', bg: 'bg-ferrum.jpg', quartzColor: '#b9c4d6' },
  { id: 'mycelia', name: 'Mycelia', theme: 'Dunia jamur raksasa', dist: 7, resource: 'Spora Bercahaya', hazard: 'Spora beracun', hazardName: 'Spora Beracun', color: '#e06ba8', bg: 'bg-mycelia.jpg', quartzColor: '#f28cc0' },
  { id: 'aurelia', name: 'Aurelia', theme: 'Planet bercincin', dist: 8, resource: 'Debu Emas', hazard: 'Hujan meteor kecil', hazardName: 'Hujan Meteor', color: '#f2c14e', bg: 'bg-aurelia.jpg', quartzColor: '#ffd97a' },
  { id: 'nexa', name: 'Nexa', theme: 'Reruntuhan kuno', dist: 9, resource: 'Artefak Kuno · Inti Bintang', hazard: 'Penjaga robot', hazardName: 'Penjaga Robot', color: '#c9a06a', bg: 'bg-nexa.jpg', quartzColor: '#e0b878' },
  { id: 'stellara', name: 'Stellara', theme: 'Jantung nebula', dist: 10, resource: 'Inti Bintang', hazard: 'Gravitasi kuat + badai energi', hazardName: 'Badai Energi', color: '#ff5e8a', bg: 'bg-stellara.jpg', quartzColor: '#ff8fb0' },
];

// Jangkauan radar & kapal per level (level 1..5 -> jarak maks planet).
export const RANGE_BY_LEVEL = [0, 2, 4, 6, 8, 10];
export const FUEL_TANK_BY_LEVEL = [0, 100, 140, 180, 230, 300];
export const HULL_MAX_BY_LEVEL = [0, 100, 120, 140, 165, 200];

export const SCAN_COST = (radarLevel) => 40 + 20 * radarLevel;
export const FUEL_PRICE = 5; // kredit per unit BBM
export const RADAR_UPGRADE_COST = (level) => 150 * level; // level saat ini -> biaya naik
export const SHIP_UPGRADE_COST = (level) => 200 * level;
export const MAX_LEVEL = 5;

// 5 tingkat kelangkaan batu. idx 0..4.
export const ROCK_TIERS = [
  { name: 'Batu Besi', value: 10, color: '#9aa5b1', img: 'crystal-iron.png', glow: '#b8c4d0' },
  { name: 'Kuarsa', value: 40, color: '#c78bfa', img: 'crystal-quartz.png', glow: '#d9a7ff' },
  { name: 'Kristal Langka', value: 120, color: '#4dd0e1', img: 'crystal-rare.png', glow: '#7fe8f5' },
  { name: 'Artefak Kuno', value: 250, color: '#f2c14e', img: 'crystal-artifact.png', glow: '#ffd97a' },
  { name: 'Inti Bintang', value: 400, color: '#ff5e8a', img: 'crystal-starcore.png', glow: '#ff9ec0' },
];

export const MEDALS = [
  { id: 'pemula', name: 'Penambang Pemula', desc: 'Tambang 10 batu' },
  { id: 'kuarsa', name: 'Pemburu Kuarsa', desc: 'Tambang 100 batu' },
  { id: 'jelajah', name: 'Penjelajah', desc: 'Kunjungi 5 planet' },
  { id: 'kartografer', name: 'Kartografer', desc: 'Buka semua 10 planet' },
  { id: 'inti', name: 'Pemburu Inti Bintang', desc: 'Dapatkan Inti Bintang pertama' },
  { id: 'kaya', name: 'Pedagang Kaya', desc: 'Kumpulkan 5.000 kredit' },
  { id: 'tangguh', name: 'Pilot Tangguh', desc: 'Pulang dengan kapal rusak' },
  { id: 'penyelamat', name: 'Penyelamat Kristal', desc: 'Amankan 10 kristal tanpa kehilangan satu pun' },
  { id: 'radar', name: 'Ahli Radar', desc: 'Upgrade Radar sampai maks' },
  { id: 'kapten', name: 'Kapten', desc: 'Upgrade Kapal sampai maks' },
  { id: 'badai', name: 'Penakluk Badai', desc: 'Selamat dari 5 hazard planet' },
  { id: 'legenda', name: 'Legenda Zeta', desc: 'Dapatkan semua medali di atas' },
];

export const SIDE_MISSIONS = [
  { id: 'jual-besi', name: 'Juragan Besi', desc: 'Jual 20 Batu Besi di Pasar', target: 20, kind: 'sellIron' },
  { id: 'lima-planet', name: 'Lima Dunia', desc: 'Kunjungi 5 planet berbeda', target: 5, kind: 'visitPlanets' },
  { id: 'kuarsa-ungu', name: 'Ungu Berharga', desc: 'Amankan 5 Kuarsa Ungu', target: 5, kind: 'securePurple' },
  { id: 'terbang-mulus', name: 'Penerbangan Mulus', desc: 'Terbang 10x tanpa kerusakan', target: 10, kind: 'cleanFlights' },
];

export const HAZARD_EVERY_MS = 20000;
export const HAZARD_WARN_MS = 3000;
export const FLIGHT_SPEED = 340; // px/detik roket
export const FLIGHT_FUEL_BURN = 1.6; // BBM per detik terbang
export const ASTEROID_HIT_DAMAGE = 12;
export const HAZARD_HULL_DAMAGE = 8;

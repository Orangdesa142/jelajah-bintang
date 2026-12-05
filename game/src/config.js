// config.js — Semua angka & data dunia Jelajah Bintang.
// Satu-satunya tempat menyimpan data statis game: planet, tier batu,
// medali, misi sampingan, dan semua rumus biaya. Modul lain hanya
// membaca dari sini supaya angka konsisten di seluruh game.

// Ukuran kanvas logis game.
export const VIEW_W = 1280;
export const VIEW_H = 720;

// Kondisi awal pemain baru.
export const START_CREDITS = 100;
export const START_FUEL = 100;
export const START_HULL = 100;
export const START_RADAR_LEVEL = 1;
export const START_SHIP_LEVEL = 1;

// Kunci penyimpanan di localStorage.
export const SAVE_KEY = 'jelajah-bintang-save-v1';

// Jarak tempuh dunia terbang (dipakai juga flight.js).
export const FLIGHT_DIST_PX = 2600;

// Daftar 10 planet, urut berdasarkan jarak dari Markas Zeta (1..10).
// Tiap planet: id, nama, tema, jarak, sumber daya, hazard singkat,
// nama hazard, warna tema, file latar, warna kuarsa.
export const PLANETS = [
  { id: 'verdial', name: 'Verdia', theme: 'Hutan lebat', dist: 1,
    resource: 'Batu Besi · Kuarsa Hijau', hazard: 'Tanaman berduri',
    hazardName: 'Tanaman Berduri', color: '#3fae5a', bg: 'bg-verdia.jpg',
    quartz: '#7fe08a' },
  { id: 'pyro', name: 'Pyro', theme: 'Gurun lava', dist: 2,
    resource: 'Batu Besi · Kuarsa Merah', hazard: 'Semburan lava',
    hazardName: 'Semburan Lava', color: '#e8642a', bg: 'bg-pyro.jpg',
    quartz: '#ff7a5c' },
  { id: 'kryos', name: 'Kryos', theme: 'Es abadi', dist: 3,
    resource: 'Kuarsa Biru · Es Kristal', hazard: 'Badai salju',
    hazardName: 'Badai Salju', color: '#7ec8f0', bg: 'bg-kryos.jpg',
    quartz: '#8fd4ff' },
  { id: 'umbra', name: 'Umbra', theme: 'Lembah kristal', dist: 4,
    resource: 'Kuarsa Ungu', hazard: 'Kristal tajam',
    hazardName: 'Kristal Tajam', color: '#a55eea', bg: 'bg-umbra.jpg',
    quartz: '#c78bfa' },
  { id: 'aquaria', name: 'Aquaria', theme: 'Lautan dangkal', dist: 5,
    resource: 'Mutiara Air · Kuarsa Biru', hazard: 'Ombak besar',
    hazardName: 'Ombak Besar', color: '#2ab7ca', bg: 'bg-aquaria.jpg',
    quartz: '#6fd8e8' },
  { id: 'ferrum', name: 'Ferrum', theme: 'Padang magnet', dist: 6,
    resource: 'Bijih Magnet', hazard: 'Badai magnet',
    hazardName: 'Badai Magnet', color: '#8d9bb5', bg: 'bg-ferrum.jpg',
    quartz: '#b9c4d6' },
  { id: 'mycelia', name: 'Mycelia', theme: 'Dunia jamur raksasa', dist: 7,
    resource: 'Spora Bercahaya', hazard: 'Spora beracun',
    hazardName: 'Spora Beracun', color: '#e06ba8', bg: 'bg-mycelia.jpg',
    quartz: '#f28cc0' },
  { id: 'aurelia', name: 'Aurelia', theme: 'Planet bercincin', dist: 8,
    resource: 'Debu Emas', hazard: 'Hujan meteor kecil',
    hazardName: 'Hujan Meteor', color: '#f2c14e', bg: 'bg-aurelia.jpg',
    quartz: '#ffd97a' },
  { id: 'nexa', name: 'Nexa', theme: 'Reruntuhan kuno', dist: 9,
    resource: 'Artefak Kuno · Inti Bintang', hazard: 'Penjaga robot',
    hazardName: 'Penjaga Robot', color: '#c9a06a', bg: 'bg-nexa.jpg',
    quartz: '#e0b878' },
  { id: 'stellara', name: 'Stellara', theme: 'Jantung nebula', dist: 10,
    resource: 'Inti Bintang', hazard: 'Gravitasi kuat + badai energi',
    hazardName: 'Badai Energi', color: '#ff5e8a', bg: 'bg-stellara.jpg',
    quartz: '#ff8fb0' },
];

// Jangkauan radar: level 1..5 -> jarak planet terjauh yang bisa dipindai.
export const RADAR_RANGE = [2, 4, 6, 8, 10];
// Jangkauan radar untuk satu level (dibatasi 1..5 supaya aman).
export function radarRange(radarLevel) {
  const level = Math.max(1, Math.min(RADAR_RANGE.length, radarLevel));
  return RADAR_RANGE[level - 1];
}
// Tangki BBM per level kapal (1..5).
export const SHIP_FUEL = [100, 140, 180, 230, 300];
// Hull maksimum per level kapal (1..5).
export const SHIP_HULL = [100, 120, 140, 165, 200];
// Level maksimum untuk radar dan kapal.
export const MAX_LEVEL = 5;

// Biaya pindai radar = 40 + 20 * level radar saat ini.
export function scanCost(radarLevel) {
  return 40 + 20 * radarLevel;
}
// Harga BBM: 5 kredit per unit.
export const FUEL_PRICE = 5;
// Biaya upgrade radar = 150 * level saat ini.
export function radarUpgradeCost(radarLevel) {
  return 150 * radarLevel;
}
// Biaya upgrade kapal = 200 * level saat ini.
export function shipUpgradeCost(shipLevel) {
  return 200 * shipLevel;
}
// Biaya perbaikan hull: 2 kredit per unit hull yang hilang.
export function repairCost(hull, hullMax) {
  return Math.ceil((hullMax - hull) * 2);
}
// BBM yang dibutuhkan untuk terbang ke planet sejarak tertentu.
export function fuelNeeded(dist) {
  return dist * 10;
}
// Level radar minimum supaya planet sejarak tertentu bisa dipindai.
export function radarLevelFor(dist) {
  return Math.ceil(dist / 2);
}

// 5 tingkat kelangkaan batu (indeks 0..4): nama, harga jual, warna,
// file gambar, warna cahaya.
export const ROCK_TIERS = [
  { name: 'Batu Besi', price: 10, color: '#9aa5b1',
    img: 'crystal-iron.png', glow: '#b8c4d0' },
  { name: 'Kuarsa', price: 40, color: '#c78bfa',
    img: 'crystal-quartz.png', glow: '#d9a7ff' },
  { name: 'Kristal Langka', price: 120, color: '#4dd0e1',
    img: 'crystal-rare.png', glow: '#7fe8f5' },
  { name: 'Artefak Kuno', price: 250, color: '#f2c14e',
    img: 'crystal-artifact.png', glow: '#ffd97a' },
  { name: 'Inti Bintang', price: 400, color: '#ff5e8a',
    img: 'crystal-starcore.png', glow: '#ff9ec0' },
];

// 12 medali: id, nama, deskripsi.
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

// 4 misi sampingan: id, nama, deskripsi, target, jenis progres.
export const SIDE_MISSIONS = [
  { id: 'jual-besi', name: 'Juragan Besi', desc: 'Jual 20 Batu Besi di Pasar',
    target: 20, kind: 'sellIron' },
  { id: 'lima-planet', name: 'Lima Dunia', desc: 'Kunjungi 5 planet berbeda',
    target: 5, kind: 'visitPlanets' },
  { id: 'kuarsa-ungu', name: 'Ungu Berharga', desc: 'Amankan 5 Kuarsa Ungu',
    target: 5, kind: 'securePurple' },
  { id: 'terbang-mulus', name: 'Penerbangan Mulus', desc: 'Terbang 10x tanpa kerusakan',
    target: 10, kind: 'cleanFlights' },
];

// Hazard planet: jeda antar hazard, lama peringatan, kerusakan hull.
export const HAZARD_INTERVAL_MS = 20000;
export const HAZARD_WARN_MS = 3000;
export const HAZARD_DAMAGE = 8;

// Terbang: kecepatan maks roket, BBM per detik, kerusakan tabrakan.
export const FLIGHT_MAX_SPEED = 340;
export const FLIGHT_FUEL_PER_SEC = 1.6;
export const ASTEROID_DAMAGE = 12;

// Alias nama spesifikasi (dipakai main.js): tabel 0-indeks yang sama.
// (Diletakkan di akhir file supaya semua konstanta sudah terinisialisasi.)
export const RANGE_BY_LEVEL = RADAR_RANGE;
export const FUEL_TANK_BY_LEVEL = SHIP_FUEL;
export const HULL_MAX_BY_LEVEL = SHIP_HULL;
export const HAZARD_EVERY_MS = HAZARD_INTERVAL_MS;

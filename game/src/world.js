// world.js — Bangunan markas + generator isi planet.
// Markas Zeta punya 4 bangunan yang bisa didekati pemain. Tiap planet
// dibangun saat pemain mendarat: batu-batunya diacak dari seed, dengan
// jarak antar batu minimal 110 px (perbaikan v2) supaya label batu
// tidak tumpang tindih di layar.

import { PLANETS, ROCK_TIERS } from './config.js';
import { mulberry32, range, rangeInt, weightedIndex } from './random.js';

// Ekspor ulang tier batu supaya modul lain bisa mengimpor dari sini.
export { ROCK_TIERS };

// Empat bangunan markas: id, nama pendek, nama lengkap, posisi,
// radius interaksi, warna, deskripsi.
export const BASE_BUILDINGS = [
  { id: 'radar', short: 'RADAR', name: 'Lab Radar', x: 210, y: 300,
    r: 95, color: '#38bdf8', desc: 'Pindai planet baru' },
  { id: 'pad', short: 'LANDASAN', name: 'Landasan Pesawat', x: 640, y: 250,
    r: 105, color: '#f2c14e', desc: 'Terbang ke planet' },
  { id: 'market', short: 'PASAR', name: 'Pasar', x: 1050, y: 300,
    r: 95, color: '#4ade80', desc: 'Jual kristal aman' },
  { id: 'workshop', short: 'BENGKEL', name: 'Bengkel', x: 640, y: 540,
    r: 100, color: '#fb923c', desc: 'Upgrade Radar & Kapal' },
];

// Titik muncul pemain di markas.
export const BASE_SPAWN = { x: 640, y: 420 };

// Jarak minimum antar pusat batu di satu planet (perbaikan v2).
export const ROCK_MIN_GAP = 110;
// Jumlah percobaan posisi acak per batu sebelum mengambil yang terbaik.
const ROCK_TRIES = 40;

// Bobot tier batu berdasarkan jarak planet: makin jauh, makin besar
// peluang tier langka. Batu Besi berkurang 6 tiap jarak (minimal 2),
// Kuarsa +2, Kristal Langka +3, Artefak +2. Inti Bintang hanya muncul
// bila jarak >= 6, bobotnya 2 + (jarak - 5) * 2.
export function tierWeights(dist) {
  const iron = Math.max(2, 55 - (dist - 1) * 6);
  const quartz = 30 + (dist - 1) * 2;
  const rare = 10 + (dist - 1) * 3;
  const artifact = 3 + (dist - 1) * 2;
  const star = dist >= 6 ? 2 + (dist - 5) * 2 : 0;
  return [iron, quartz, rare, artifact, star];
}

// Cari objek planet berdasarkan id (atau undefined bila tidak ada).
export function planetById(id) {
  return PLANETS.find((p) => p.id === id);
}

// Buat satu batu: tier diacak dari bobot jarak planet, posisi diacak
// di area planet, ukuran membesar mengikuti tier.
export function makeRock(rng, planet, index) {
  const tier = weightedIndex(rng, tierWeights(planet.dist));
  return {
    id: index,
    tier,
    x: range(rng, 90, 1190),
    y: range(rng, 180, 640),
    size: rangeInt(rng, 26, 40) + tier * 3,
    wobble: range(rng, 0, Math.PI * 2),
    mined: false,
  };
}

// Jarak Euclidean antara dua titik.
function jarak(x1, y1, x2, y2) {
  const dx = x1 - x2;
  const dy = y1 - y2;
  return Math.sqrt(dx * dx + dy * dy);
}

// Pilih posisi untuk batu baru: coba sampai 40 kandidat acak, pilih
// kandidat yang jarak minimumnya ke batu yang sudah ada paling besar.
// Bila ada kandidat yang memenuhi jarak minimal 110 px, pakai itu.
// Kandidat yang terlalu dekat dengan landasan pulang (640,640) ditolak
// supaya batu tidak menutupi landasan.
function cariPosisi(rng, batuLama) {
  let terbaik = null;
  let skorTerbaik = -1;
  for (let i = 0; i < ROCK_TRIES; i += 1) {
    const cx = range(rng, 90, 1190);
    const cy = range(rng, 180, 640);
    if (jarak(cx, cy, 640, 640) < 90) continue;
    let terdekat = Infinity;
    for (const b of batuLama) {
      const d = jarak(cx, cy, b.x, b.y);
      if (d < terdekat) terdekat = d;
    }
    if (terdekat >= ROCK_MIN_GAP) return { x: cx, y: cy };
    if (terdekat > skorTerbaik) {
      skorTerbaik = terdekat;
      terbaik = { x: cx, y: cy };
    }
  }
  // Bila semua kandidat ditolak karena landasan, pakai posisi aman jauh
  // dari landasan sebagai cadangan.
  return terbaik || { x: 200, y: 250 };
}

// Bangun isi planet dari seed: 8..12 batu dengan jarak antar batu
// minimal 110 px. Planet jarak >= 9 dijamin punya minimal satu
// Inti Bintang (bila tidak ada, ubah batu pertama jadi tier 4).
export function generatePlanet(planet, seed) {
  const rng = mulberry32(seed);
  const jumlah = rangeInt(rng, 8, 12);
  const rocks = [];
  for (let i = 0; i < jumlah; i += 1) {
    const batu = makeRock(rng, planet, i);
    const pos = cariPosisi(rng, rocks);
    batu.x = pos.x;
    batu.y = pos.y;
    rocks.push(batu);
  }
  // Jaminan Inti Bintang untuk planet jauh (jarak 9-10).
  if (planet.dist >= 9 && !rocks.some((b) => b.tier === 4)) {
    rocks[0].tier = 4;
    rocks[0].size = 46;
  }
  return {
    planet,
    rocks,
    hazardTimer: 20000,
    hazardWarn: 0,
    hazardActive: 0,
    // Zona landasan pulang di bawah tengah layar.
    pad: { x: 640, y: 640 },
    shake: 0,
  };
}

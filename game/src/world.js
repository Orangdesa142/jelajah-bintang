// Jelajah Bintang — peta Markas Zeta dan generator planet.
// Markas: 4 bangunan di posisi tetap. Planet: bongkahan batu
// diacak per kunjungan, kelangkaan mengikuti jarak planet.

import { PLANETS, ROCK_TIERS, HAZARD_EVERY_MS } from './config.js';
import { makeRng, range, rangeInt, weightedIndex } from './random.js';

// Empat bangunan markas: posisi (x,y di kanvas 1280x720) + radius interaksi.
export const BASE_BUILDINGS = [
  { id: 'radar', name: 'Lab Radar', short: 'RADAR', x: 210, y: 300, r: 95, color: '#38bdf8', desc: 'Pindai planet baru' },
  { id: 'pad', name: 'Landasan Pesawat', short: 'LANDASAN', x: 640, y: 250, r: 105, color: '#f2c14e', desc: 'Terbang ke planet' },
  { id: 'market', name: 'Pasar', short: 'PASAR', x: 1050, y: 300, r: 95, color: '#4ade80', desc: 'Jual kristal aman' },
  { id: 'workshop', name: 'Bengkel', short: 'BENGKEL', x: 640, y: 540, r: 100, color: '#fb923c', desc: 'Upgrade Radar & Kapal' },
];

export const BASE_SPAWN = { x: 640, y: 420 };

// Bobot kelangkaan batu berdasarkan jarak planet.
// Makin jauh, makin besar peluang tier langka.
function tierWeights(dist) {
  const far = Math.max(0, dist - 1);
  return [
    Math.max(2, 55 - far * 6), // Batu Besi
    30 + far * 2, // Kuarsa
    10 + far * 3, // Kristal Langka
    3 + far * 2, // Artefak Kuno
    far >= 5 ? 2 + (far - 5) * 2 : 0, // Inti Bintang, hanya planet jauh
  ];
}

// Satu bongkahan batu di permukaan planet.
export function makeRock(rng, planet, index) {
  const tier = weightedIndex(rng, tierWeights(planet.dist));
  return {
    id: index,
    tier,
    x: range(rng, 90, 1190),
    y: range(rng, 180, 640),
    size: range(rng, 26, 40) + tier * 3,
    wobble: range(rng, 0, Math.PI * 2),
    mined: false,
  };
}

// Bangun isi satu planet saat pemain mendarat.
// Planet jarak >= 9 dijamin punya minimal satu Inti Bintang.
export function generatePlanet(planet, seed) {
  const rng = makeRng(seed);
  const count = rangeInt(rng, 8, 12);
  const rocks = [];
  for (let i = 0; i < count; i++) rocks.push(makeRock(rng, planet, i));
  if (planet.dist >= 9) {
    const hasCore = rocks.some((r) => r.tier === 4);
    if (!hasCore) {
      rocks[0].tier = 4;
      rocks[0].size = 46;
    }
  }
  return {
    planet,
    rocks,
    hazardTimer: HAZARD_EVERY_MS,
    hazardWarn: 0, // ms tersisa masa peringatan
    hazardActive: 0, // ms tersisa efek hazard
    pad: { x: 640, y: 640 }, // zona landasan untuk pulang
    shake: 0,
  };
}

export function planetById(id) {
  return PLANETS.find((p) => p.id === id);
}

export { ROCK_TIERS };

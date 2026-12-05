// world.js — Dunia planet: membangun batu-batu di planet yang sedang
// dikunjungi, memindai planet baru dengan Radar, dan menghitung jangkauan
// kapal + BBM. Semua komentar Bahasa Indonesia.

import {
  PLANETS, LEVEL, FUEL_PER_DISTANCE,
  SCAN_BASE_COST, SCAN_COST_PER_LEVEL, ROCK_TIERS,
} from './config.js';

// Cari planet berdasarkan id; null bila tidak dikenal.
export function planetById(id) {
  return PLANETS.find((p) => p.id === id) || null;
}

// --- Membangun dunia planet ---------------------------------------------------

// Tier batu yang bisa muncul di planet ini. Planet dekat hanya punya tier
// rendah; makin jauh, makin besar peluang tier langka. Planet jarak >= 9
// selalu punya minimal satu Inti Bintang (tier 4).
function tierForPlanet(planet, roll) {
  const d = planet.distance;
  if (d >= 9 && roll > 0.92) return 4;
  if (d >= 7 && roll > 0.88) return 3;
  if (d >= 5 && roll > 0.82) return 2;
  if (d >= 3 && roll > 0.55) return 1;
  if (roll > 0.7) return 1;
  return 0;
}

// Bangun dunia planet yang sedang dikunjungi (state.currentPlanet).
// Mengembalikan { planet, rocks, hazardT, hazardWarn }:
// rocks = 5..8 batu {tier, x, y, r, mined:false}; hazardT = pewaktu hazard.
export function buildWorld(state) {
  const planet = planetById(state.currentPlanet) || PLANETS[0];
  const count = 5 + Math.floor(Math.random() * 4); // 5..8 batu
  const rocks = [];
  // Tanah planet berada di Y sekitar 520..640; batu tersebar di sepanjang itu.
  for (let i = 0; i < count; i++) {
    const tier = tierForPlanet(planet, Math.random());
    rocks.push({
      tier,
      x: 90 + Math.random() * 1100,
      y: 520 + Math.random() * 110,
      r: 26 + tier * 3,
      mined: false,
    });
  }
  // Planet jarak >= 9 dijamin punya Inti Bintang: ubah satu batu acak.
  if (planet.distance >= 9 && !rocks.some((r) => r.tier === 4)) {
    const pick = rocks[Math.floor(Math.random() * rocks.length)];
    pick.tier = 4;
    pick.r = 38;
  }
  return {
    planet,
    rocks,
    hazardT: 4 + Math.random() * 4, // hazard pertama muncul setelah 4..8 detik
    hazardWarn: 0, // >0 saat peringatan hazard tampil sebelum menyerang
    hazardActive: false,
  };
}

// --- Radar: memindai planet baru ----------------------------------------------

// Biaya pindai saat ini (naik mengikuti level radar).
export function scanCost(state) {
  return SCAN_BASE_COST + SCAN_COST_PER_LEVEL * state.radarLevel;
}

// Pindai satu planet baru. Planet yang bisa ditemukan dibatasi jangkauan
// radar (level radar L menemukan planet sampai jarak L*2). Bila berhasil,
// planet langsung masuk daftar discovered dan stats.scans naik.
// Kembalikan {ok:true, planet} atau {ok:false, reason}.
export function scanPlanet(state) {
  const cost = scanCost(state);
  if (state.credits < cost) {
    return { ok: false, reason: 'Kredit kurang' };
  }
  const reach = LEVEL.radarReach[state.radarLevel - 1];
  const candidates = PLANETS.filter(
    (p) => !state.discovered.includes(p.id) && p.distance <= reach,
  );
  if (candidates.length === 0) {
    return { ok: false, reason: 'Tidak ada planet baru dalam jangkauan radar' };
  }
  state.credits -= cost;
  state.stats.scans += 1;
  const planet = candidates[Math.floor(Math.random() * candidates.length)];
  state.discovered.push(planet.id);
  return { ok: true, planet };
}

// --- Jangkauan kapal & BBM ------------------------------------------------------

// Apakah kapal (level saat ini) bisa mencapai planet ini?
export function canReach(state, planet) {
  const reach = LEVEL.range[state.shipLevel - 1];
  return planet.distance <= reach;
}

// BBM yang dibutuhkan untuk pulang-pergi ke planet ini.
export function fuelNeeded(planet) {
  return planet.distance * FUEL_PER_DISTANCE * 2;
}

// Jarak terjauh yang masih bisa dicapai pulang-pergi dengan BBM saat ini.
export function fuelRange(state) {
  return Math.floor(state.fuel / (FUEL_PER_DISTANCE * 2));
}

// Apakah BBM cukup untuk pulang-pergi ke planet ini?
export function hasFuelFor(state, planet) {
  return state.fuel >= fuelNeeded(planet);
}

// Daftar planet yang sudah ditemukan dan bisa diterbangi sekarang
// (dalam jangkauan kapal dan BBM cukup untuk pulang-pergi).
export function flyablePlanets(state) {
  return PLANETS.filter(
    (p) => state.discovered.includes(p.id) && canReach(state, p) && hasFuelFor(state, p),
  );
}

// Jumlah tier batu (untuk modul lain yang butuh angka ini).
export function tierCount() {
  return ROCK_TIERS.length;
}

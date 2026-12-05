// state.js — Keadaan permainan: state baru, simpan/muat localStorage,
// dan tiga operasi inti kargo: amankan semua, hilangkan yang belum aman,
// dan buka medali. Semua komentar Bahasa Indonesia.

import {
  SAVE_KEY, START_CREDITS, START_FUEL, START_HULL,
  START_RADAR_LEVEL, START_SHIP_LEVEL, MAX_LEVEL, ROCK_TIERS, PLANETS,
} from './config.js';

// Id planet yang dikenal — dipakai untuk menyaring save yang korup.
const PLANET_IDS = new Set(PLANETS.map((p) => p.id));

// Jumlah tier batu (dipakai untuk panjang array kargo).
const TIER_COUNT = ROCK_TIERS.length;

// --- State baru ---------------------------------------------------------------

// Bentuk state awal. Kargo dipisah dua: safe (sudah aman, bisa dijual) dan
// unsecured (BELUM DIAMANKAN — hilang kalau kapal rusak / BBM habis).
export function newGame() {
  return {
    credits: START_CREDITS,
    fuel: START_FUEL,
    hull: START_HULL,
    radarLevel: START_RADAR_LEVEL,
    shipLevel: START_SHIP_LEVEL,
    safe: Array(TIER_COUNT).fill(0),
    unsecured: Array(TIER_COUNT).fill(0),
    discovered: ['verdia'],
    visited: [],
    currentPlanet: null,
    stats: {
      mined: 0,
      securedTotal: 0,
      lostTotal: 0,
      planetsVisited: 0,
      creditsEarned: 0,
      flights: 0,
      flightsNoDamage: 0,
      hazardsSurvived: 0,
      playSeconds: 0,
      scans: 0,
      ironSold: 0,
      quartzSecured: 0,
      damagedReturns: 0,
      starcoreSecured: 0,
    },
    medals: [],
    missions: { utama: false, sampingan: {} },
    won: false,
  };
}

// --- Simpan / muat ------------------------------------------------------------

// Simpan state ke localStorage. Gagal diam-diam bila penyimpanan tidak ada
// (misal mode privat) — game tetap jalan, hanya tidak tersimpan.
export function saveGame(state) {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch (_err) {
    return false;
  }
}

// Bilangan bulat dalam rentang; bila bukan angka, pakai nilai cadangan.
function asInt(value, fallback, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  const v = Math.floor(n);
  if (min !== undefined && v < min) return min;
  if (max !== undefined && v > max) return max;
  return v;
}

// Array kargo yang valid: panjangnya sama dengan jumlah tier, isinya angka >= 0.
function asCargo(value) {
  if (!Array.isArray(value)) return Array(TIER_COUNT).fill(0);
  const out = Array(TIER_COUNT).fill(0);
  for (let i = 0; i < TIER_COUNT; i++) {
    const n = Number(value[i]);
    out[i] = Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  }
  return out;
}

// Muat save; bila rusak atau tidak ada, kembalikan null supaya pemanggil
// memulai game baru. Level Radar/Kapal dijepit ke 1..5.
export function loadGame() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return null;
    // Kredit harus angka — bila bukan, save dianggap rusak.
    if (!Number.isFinite(Number(data.credits))) return null;

    const fresh = newGame();
    const s = fresh;
    s.credits = asInt(data.credits, START_CREDITS, 0);
    s.fuel = asInt(data.fuel, START_FUEL, 0);
    s.hull = asInt(data.hull, START_HULL, 0);
    s.radarLevel = asInt(data.radarLevel, START_RADAR_LEVEL, 1, MAX_LEVEL);
    s.shipLevel = asInt(data.shipLevel, START_SHIP_LEVEL, 1, MAX_LEVEL);
    s.safe = asCargo(data.safe);
    s.unsecured = asCargo(data.unsecured);
    s.discovered = Array.isArray(data.discovered)
      ? data.discovered.filter((id) => typeof id === 'string' && PLANET_IDS.has(id))
      : ['verdia'];
    if (!s.discovered.includes('verdia')) s.discovered.unshift('verdia');
    s.visited = Array.isArray(data.visited)
      ? data.visited.filter((id) => typeof id === 'string' && PLANET_IDS.has(id))
      : [];
    s.currentPlanet = typeof data.currentPlanet === 'string' ? data.currentPlanet : null;
    if (data.stats && typeof data.stats === 'object') {
      for (const key of Object.keys(fresh.stats)) {
        s.stats[key] = asInt(data.stats[key], 0, 0);
      }
    }
    s.medals = Array.isArray(data.medals)
      ? data.medals.filter((id) => typeof id === 'string')
      : [];
    if (data.missions && typeof data.missions === 'object') {
      s.missions.utama = data.missions.utama === true;
      s.missions.sampingan = {};
      if (data.missions.sampingan && typeof data.missions.sampingan === 'object') {
        for (const [k, v] of Object.entries(data.missions.sampingan)) {
          if (v === true) s.missions.sampingan[k] = true;
        }
      }
    }
    s.won = data.won === true;
    return s;
  } catch (_err) {
    return null;
  }
}

// --- Operasi kargo ------------------------------------------------------------

// Pindahkan SEMUA kristal BELUM DIAMANKAN ke kargo aman (saat sampai markas).
// Mengembalikan jumlah kristal yang diamankan.
export function secureAll(state) {
  let total = 0;
  for (let i = 0; i < TIER_COUNT; i++) {
    const n = state.unsecured[i] || 0;
    if (n > 0) {
      state.safe[i] += n;
      state.unsecured[i] = 0;
      total += n;
      if (i === 1) state.stats.quartzSecured += n; // tier 1 = Kuarsa
      if (i === 4) state.stats.starcoreSecured += n; // tier 4 = Inti Bintang
    }
  }
  state.stats.securedTotal += total;
  return total;
}

// Nol-kan semua kristal BELUM DIAMANKAN (kapal rusak / BBM habis).
// Mengembalikan {count, value}: jumlah dan nilai jual yang hilang.
export function loseUnsecured(state) {
  let count = 0;
  let value = 0;
  for (let i = 0; i < TIER_COUNT; i++) {
    const n = state.unsecured[i] || 0;
    if (n > 0) {
      count += n;
      value += n * ROCK_TIERS[i].price;
      state.unsecured[i] = 0;
    }
  }
  state.stats.lostTotal += count;
  return { count, value };
}

// Jumlah total kristal dalam satu array kargo.
export function cargoTotal(cargo) {
  let total = 0;
  for (const n of cargo) total += n || 0;
  return total;
}

// Nilai jual total satu array kargo (dalam kredit).
export function cargoValue(cargo) {
  let value = 0;
  for (let i = 0; i < TIER_COUNT; i++) {
    value += (cargo[i] || 0) * ROCK_TIERS[i].price;
  }
  return value;
}

// Buka medali bila belum dibuka. Mengembalikan true bila ini medali baru.
export function addMedal(state, id) {
  if (!state.medals.includes(id)) {
    state.medals.push(id);
    return true;
  }
  return false;
}

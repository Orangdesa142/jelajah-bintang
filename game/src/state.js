// state.js — Bentuk state game + fungsi-fungsi yang mengolahnya.
// State adalah satu objek polos supaya mudah disimpan ke localStorage
// dan dipulihkan lagi. Semua angka kristal disimpan per tier (indeks
// 0..4, sama dengan ROCK_TIERS di config.js).

import {
  PLANETS, SHIP_FUEL, SHIP_HULL, SAVE_KEY,
  START_CREDITS, START_FUEL, START_HULL,
  START_RADAR_LEVEL, START_SHIP_LEVEL,
} from './config.js';

// Buat state baru untuk permainan dari awal.
export function newGame() {
  return {
    credits: START_CREDITS,
    fuel: START_FUEL,
    hull: START_HULL,
    radarLevel: START_RADAR_LEVEL,
    shipLevel: START_SHIP_LEVEL,
    // Hanya planet terdekat yang diketahui sejak awal, supaya pindai
    // pertama (Radar lv1, jangkauan 2) selalu menemukan planet baru (Pyro).
    discovered: ['verdial'],
    visited: [],
    // Kristal AMAN per tier (sudah sampai markas).
    safe: [0, 0, 0, 0, 0],
    // Kristal BELUM DIAMANKAN per tier (masih di kargo, bisa hilang).
    unsecured: [0, 0, 0, 0, 0],
    stats: {
      mined: 0,
      soldIron: 0,
      securedTotal: 0,
      lostTotal: 0,
      securedPurple: 0,
      cleanFlights: 0,
      flights: 0,
      hazardsSurvived: 0,
      planetsVisited: 0,
      totalEarned: 0,
      playSeconds: 0,
      starCoreSecured: false,
    },
    medals: {},
    missions: {},
    missionDone: {},
    // Log kejadian, terbaru di depan, maksimal 5 baris.
    log: [],
    won: false,
    fastWalk: false,
    muted: false,
    startedAt: Date.now(),
  };
}

// Tangki BBM maksimum sesuai level kapal.
export function fuelMax(state) {
  const level = Math.max(1, Math.min(SHIP_FUEL.length, state.shipLevel));
  return SHIP_FUEL[level - 1];
}

// Hull maksimum sesuai level kapal.
export function hullMax(state) {
  const level = Math.max(1, Math.min(SHIP_HULL.length, state.shipLevel));
  return SHIP_HULL[level - 1];
}

// Jumlah total kristal yang BELUM DIAMANKAN.
export function unsecuredCount(state) {
  let total = 0;
  for (const n of state.unsecured) total += n;
  return total;
}

// Total nilai jual kristal BELUM DIAMANKAN (tiers = array ROCK_TIERS).
export function unsecuredValue(state, tiers) {
  let total = 0;
  for (let i = 0; i < state.unsecured.length; i += 1) {
    const tier = tiers[i];
    if (tier) total += state.unsecured[i] * tier.price;
  }
  return total;
}

// Jumlah total kristal AMAN.
export function safeCount(state) {
  let total = 0;
  for (const n of state.safe) total += n;
  return total;
}

// Pindahkan SEMUA kristal belum diamankan menjadi AMAN.
// Kembalikan jumlah kristal yang dipindahkan.
export function secureAll(state) {
  let moved = 0;
  for (let i = 0; i < state.unsecured.length; i += 1) {
    moved += state.unsecured[i];
    state.safe[i] += state.unsecured[i];
    state.unsecured[i] = 0;
  }
  state.stats.securedTotal += moved;
  return moved;
}

// NOL-kan semua kristal belum diamankan (hilang selamanya).
// Kembalikan jumlah kristal yang hilang.
export function loseAllUnsecured(state) {
  let lost = 0;
  for (let i = 0; i < state.unsecured.length; i += 1) {
    lost += state.unsecured[i];
    state.unsecured[i] = 0;
  }
  state.stats.lostTotal += lost;
  return lost;
}

// Cari objek planet berdasarkan id (atau undefined bila tidak ada).
export function planetById(id) {
  return PLANETS.find((p) => p.id === id);
}

// Masukkan teks ke depan log, potong jadi maksimal 5 baris.
export function addLog(state, teks) {
  state.log.unshift(teks);
  if (state.log.length > 5) state.log.length = 5;
}

// Simpan state ke localStorage. Bila gagal, game tetap jalan.
export function saveGame(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (err) {
    // Penyimpanan penuh atau tidak tersedia — abaikan saja.
  }
}

// Baca save dari localStorage. Kembalikan null bila tidak ada, rusak,
// atau credits bukan angka. Array yang rusak diperbaiki ke nilai aman
// supaya save lama yang sebagian cacat tidak mematikan game.
export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data.credits !== 'number') return null;
    if (!Array.isArray(data.discovered)) data.discovered = ['verdial'];
    if (!Array.isArray(data.visited)) data.visited = [];
    if (!Array.isArray(data.safe) || data.safe.length !== 5) data.safe = [0, 0, 0, 0, 0];
    if (!Array.isArray(data.unsecured) || data.unsecured.length !== 5) data.unsecured = [0, 0, 0, 0, 0];
    if (!data.stats || typeof data.stats !== 'object') data.stats = newGame().stats;
    if (!Array.isArray(data.log)) data.log = [];
    // Jaga level tetap 1..5 supaya lookup jangkauan tidak pernah undefined
    // (save rusak/editan tangan tidak boleh mengunci game).
    if (typeof data.radarLevel !== 'number' || data.radarLevel < 1 || data.radarLevel > 5) data.radarLevel = 1;
    if (typeof data.shipLevel !== 'number' || data.shipLevel < 1 || data.shipLevel > 5) data.shipLevel = 1;
    return data;
  } catch (err) {
    return null;
  }
}

// Hapus save dari localStorage.
export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch (err) {
    // Abaikan bila gagal.
  }
}

// Jelajah Bintang — seluruh keadaan permainan dalam satu objek.
// Disimpan ke localStorage tiap ada perubahan penting, supaya
// pemain bisa lanjut lagi setelah menutup tab.

import { START, PLANETS, FUEL_TANK_BY_LEVEL, HULL_MAX_BY_LEVEL } from './config.js';

const SAVE_KEY = 'jelajah-bintang-save-v1';

export function newGame() {
  return {
    credits: START.credits,
    fuel: START.fuel,
    hull: START.hull,
    radarLevel: START.radarLevel,
    shipLevel: START.shipLevel,
    discovered: ['verdial', 'pyro'], // planet yang sudah diketahui
    visited: [], // id planet yang pernah didarati
    // Kristal hasil tambang: aman = sudah di markas, belum = masih di kapal.
    safe: [0, 0, 0, 0, 0], // per tingkat kelangkaan 0..4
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
    medals: {}, // id medali -> true
    missions: {}, // id misi sampingan -> progres angka
    missionDone: {}, // id misi sampingan -> true
    log: [], // string kejadian terakhir, paling baru di depan
    won: false,
    fastWalk: false, // Panel Uji: jalan cepat
    muted: false,
    startedAt: Date.now(),
  };
}

export function fuelMax(state) {
  return FUEL_TANK_BY_LEVEL[state.shipLevel] || 100;
}

export function hullMax(state) {
  return HULL_MAX_BY_LEVEL[state.shipLevel] || 100;
}

export function unsecuredCount(state) {
  let n = 0;
  for (const c of state.unsecured) n += c;
  return n;
}

export function unsecuredValue(state, tiers) {
  let v = 0;
  for (let i = 0; i < state.unsecured.length; i++) v += state.unsecured[i] * tiers[i].value;
  return v;
}

export function safeCount(state) {
  let n = 0;
  for (const c of state.safe) n += c;
  return n;
}

// Pindahkan semua kristal BELUM DIAMANKAN jadi AMAN (saat mendarat di markas).
export function secureAll(state) {
  let moved = 0;
  for (let i = 0; i < state.unsecured.length; i++) {
    moved += state.unsecured[i];
    state.safe[i] += state.unsecured[i];
    state.unsecured[i] = 0;
  }
  state.stats.securedTotal += moved;
  return moved;
}

// Semua kristal BELUM DIAMANKAN hilang (kapal rusak / BBM habis).
export function loseAllUnsecured(state) {
  let lost = 0;
  for (let i = 0; i < state.unsecured.length; i++) {
    lost += state.unsecured[i];
    state.unsecured[i] = 0;
  }
  state.stats.lostTotal += lost;
  return lost;
}

export function planetById(id) {
  return PLANETS.find((p) => p.id === id);
}

export function addLog(state, text) {
  state.log.unshift(text);
  if (state.log.length > 5) state.log.length = 5;
}

export function saveGame(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (e) {
    // Penyimpanan penuh / mode privat: game tetap jalan tanpa save.
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.credits !== 'number') return null;
    return parsed;
  } catch (e) {
    return null;
  }
}

export function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* abaikan */ }
}

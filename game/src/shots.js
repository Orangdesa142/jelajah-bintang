// shots.js — Staging 5 screenshot untuk juri.
// stageShot(nama) membangun satu objek staged lengkap (screen, state,
// player, world, flight, miner, panel, result, particles, time, toast,
// toastT) yang dipakai main.js dalam mode ?shot=<nama> supaya tiap
// screenshot menampilkan adegan yang padat dan bermakna.

import { PLANETS } from './config.js';
import { newGame, planetById } from './state.js';
import { generatePlanet } from './world.js';
import { createFlight } from './flight.js';
import { newMiner } from './mining.js';

// Bangun staged awal: screen 'base', state baru, pemain di markas.
function stagedAwal() {
  const state = newGame();
  return {
    screen: 'base',
    state,
    player: { x: 640, y: 430, facing: 1, moving: true },
    world: null,
    flight: null,
    miner: newMiner(),
    panel: null,
    result: null,
    particles: [],
    time: 3.2,
    toast: '',
    toastT: 0,
  };
}

// Atur log (terbaru dulu) pada staged.
function isiLog(staged, baris) {
  staged.state.log = baris.slice();
}

// Shot 'base': Markas ramai, HUD penuh — 5 medali + progres misi.
function shotBase() {
  const s = stagedAwal();
  const st = s.state;
  st.credits = 1250;
  st.fuel = 86;
  st.hull = 92;
  st.radarLevel = 3;
  st.shipLevel = 2;
  st.discovered = ['verdial', 'pyro', 'kryos', 'umbra', 'aquaria', 'ferrum'];
  st.visited = ['verdial', 'pyro', 'kryos'];
  st.safe = [6, 4, 2, 1, 0];
  st.unsecured = [2, 1, 1, 0, 0];
  st.stats.mined = 24;
  st.stats.securedTotal = 13;
  st.stats.playSeconds = 742;
  st.stats.hazardsSurvived = 5;
  st.stats.totalEarned = 5200;
  st.medals = { pemula: true, jelajah: true, penyelamat: true, badai: true, kaya: true };
  st.missions = { 'jual-besi': 12, 'lima-planet': 3, 'kuarsa-ungu': 3, 'terbang-mulus': 6 };
  isiLog(s, [
    '🛬 Mendarat di Markas Zeta',
    '✓ 13 kristal DIAMANKAN',
    '⛏ Menambang Kuarsa Ungu di Umbra',
    '📡 Radar menemukan Kryos!',
    '🚀 Terbang ke Umbra',
  ]);
  s.screen = 'base';
  s.player = { x: 640, y: 430, facing: 1, moving: true };
  return s;
}

// Shot 'planet': menambang di Umbra, miner progress 0,62 di batu pertama.
function shotPlanet() {
  const s = stagedAwal();
  const st = s.state;
  st.discovered = ['verdial', 'pyro', 'kryos', 'umbra'];
  st.visited = ['verdial', 'pyro', 'umbra'];
  st.unsecured = [1, 2, 0, 0, 0];
  st.stats.mined = 9;
  st.stats.playSeconds = 515;
  isiLog(s, [
    '⛏ Menambang Kuarsa Ungu di Umbra',
    '🚀 Mendarat di Umbra',
    '📡 Radar menemukan Umbra!',
  ]);
  // Dunia Umbra dari seed tetap 20261204.
  const umbra = planetById('umbra');
  const world = generatePlanet(umbra, 20261204);
  // Pastikan batu pertama tier 1 (Kuarsa) di (700,430) dan batu kedua
  // tier 4 (Inti Bintang) di (980,300).
  if (world.rocks.length >= 2) {
    world.rocks[0].tier = 1;
    world.rocks[0].x = 700;
    world.rocks[0].y = 430;
    world.rocks[0].size = 34;
    world.rocks[1].tier = 4;
    world.rocks[1].x = 980;
    world.rocks[1].y = 300;
    world.rocks[1].size = 46;
    // Geser batu lain yang terlalu dekat dengan dua batu paksa ini
    // supaya jarak antar batu tetap >= 110 px (pil label tidak bertumpuk).
    for (let i = 2; i < world.rocks.length; i += 1) {
      const b = world.rocks[i];
      for (const paksa of [world.rocks[0], world.rocks[1]]) {
        const dx = b.x - paksa.x;
        const dy = b.y - paksa.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > 0 && d < 110) {
          b.x = Math.max(90, Math.min(1190, paksa.x + (dx / d) * 115));
          b.y = Math.max(180, Math.min(640, paksa.y + (dy / d) * 115));
        }
      }
    }
  }
  s.world = world;
  s.screen = 'planet';
  s.player = { x: 640, y: 430, facing: 1, moving: false };
  // Miner sedang menambang batu pertama dengan progress 0,62.
  s.miner = newMiner();
  s.miner.target = world.rocks[0];
  s.miner.progress = 0.62;
  s.miner.swingT = 300;
  s.miner.swingCount = 2;
  return s;
}

// Shot 'flight': terbang ke Stellara, BBM kritis.
function shotFlight() {
  const s = stagedAwal();
  const st = s.state;
  st.unsecured = [1, 2, 1, 0, 0];
  st.fuel = 24;
  st.hull = 64;
  st.stats.playSeconds = 900;
  isiLog(s, [
    '🚀 Terbang menuju Stellara',
    '⛏ Menambang Kristal Langka di Aurelia',
    '⚠ Kristal BELUM DIAMANKAN: 4 kristal!',
  ]);
  const stellara = planetById('stellara');
  const flight = createFlight(stellara, false, 777);
  flight.x = 560;
  flight.y = 340;
  flight.progress = 0.42;
  s.flight = flight;
  s.screen = 'flight';
  return s;
}

// Shot 'atlas': STAR ATLAS dengan 7 planet ditemukan.
function shotAtlas() {
  const s = stagedAwal();
  const st = s.state;
  st.discovered = PLANETS.slice(0, 7).map((p) => p.id);
  st.visited = ['verdial', 'pyro', 'kryos', 'umbra'];
  s.screen = 'atlas';
  return s;
}

// Shot 'result': poster hasil misi yang sukses.
function shotResult() {
  const s = stagedAwal();
  const st = s.state;
  st.credits = 1480;
  st.stats.mined = 31;
  st.stats.securedTotal = 18;
  st.stats.playSeconds = 1240;
  s.screen = 'result';
  s.result = {
    good: true,
    title: '🛬 MISI SELESAI',
    subtitle: 'Pulang ke Markas Zeta — kristal berhasil diamankan',
    lines: [
      '⏱ Waktu misi: 6m 12d',
      '⛏ Kristal didapat: 8',
      '🛡 Kristal diamankan: 8',
      '💰 Nilai kargo: 320',
      '✖ Kristal hilang: 0',
    ],
    medalsNew: [{ name: 'Penjelajah', desc: 'Kunjungi 5 planet' }],
    missionsNew: [{ name: 'Lima Dunia', desc: 'Kunjungi 5 planet berbeda' }],
  };
  return s;
}

// Bangun staged untuk satu nama shot. Nama tak dikenal -> staged awal.
export function stageShot(namaShot) {
  switch (namaShot) {
    case 'base': return shotBase();
    case 'planet': return shotPlanet();
    case 'flight': return shotFlight();
    case 'atlas': return shotAtlas();
    case 'result': return shotResult();
    default: return stagedAwal();
  }
}

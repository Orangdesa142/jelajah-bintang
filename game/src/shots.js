// shots.js — Staging screenshot untuk bounty (4 gambar 1280x720).
// stageShot(nama) membangun state + layar yang sesuai, lalu mengembalikan
// satu objek view yang sama bentuknya dengan yang dipakai main.js:
// {state, screen, player, world, flight, miner, panel, result, particles,
//  time, toast, toastT}. Koordinator yang menjalankan screenshot-nya;
// builder hanya menyiapkan staging-nya. Semua komentar Bahasa Indonesia.

import { newGame } from './state.js';
import { buildWorld } from './world.js';
import { startMining } from './mining.js';

// Pemain awal di tengah jalur markas, menghadap kanan, sedang berjalan.
function stagedPlayer(x, y) {
  return {
    x: x === undefined ? 640 : x,
    y: y === undefined ? 560 : y,
    facing: 1, // 1 = kanan, -1 = kiri
    walkPhase: 0.35, // fase jalan di tengah langkah (kaki terayun)
    moving: true,
    bob: 0,
  };
}

// Kerangka view kosong yang selalu dikembalikan stageShot.
function blankView(state, screen) {
  return {
    state,
    screen,
    player: stagedPlayer(),
    world: null,
    flight: null,
    miner: null,
    panel: null,
    result: null,
    particles: [],
    time: 1.6, // waktu animasi: LED/neon sudah menyala, bukan frame 0
    toast: '',
    toastT: 0,
  };
}

// State permainan tengah jalan: beberapa planet ditemukan, sedikit kristal
// BELUM DIAMANKAN di kargo, kredit cukup — supaya HUD terlihat hidup.
function midGameState() {
  const state = newGame();
  state.discovered = ['verdia', 'pyro', 'kryos', 'umbra'];
  state.visited = ['verdia', 'pyro'];
  state.credits = 320;
  state.fuel = 86;
  state.hull = 92;
  state.unsecured = [3, 2, 0, 0, 0];
  state.safe = [5, 1, 0, 0, 0];
  state.stats.mined = 11;
  state.stats.planetsVisited = 2;
  state.stats.securedTotal = 6;
  state.stats.creditsEarned = 240;
  return state;
}

// "1-base": markas teknologi + papan nama + HUD lengkap + panduan langkah
// pertama (state baru, belum pernah pindai — banner tampil).
export function shotBase() {
  const state = newGame();
  const view = blankView(state, 'base');
  view.player = stagedPlayer(480, 560);
  view.toast = '';
  return view;
}

// "2-interior": ruang Radar dengan meja holo + tombol PINDAI + daftar planet.
export function shotInterior() {
  const state = midGameState();
  const view = blankView(state, 'interior-radar');
  view.player = stagedPlayer(640, 560);
  view.panel = {
    scanMsg: 'Planet baru ditemukan: Umbra!',
    selectedPlanet: 'umbra',
  };
  // Tanpa toast: di game nyata, pindai hanya menampilkan panel scanMsg
  // (toast dihapus supaya tidak menutupi tombol PINDAI).
  view.toast = '';
  view.toastT = 0;
  return view;
}

// "3-planet": menambang di Verdia — batu-batu tersebar, pemain di dekat batu
// Kuarsa dengan cincin progres setengah terisi + partikel pukulan.
export function shotPlanet() {
  const state = midGameState();
  state.currentPlanet = 'verdia';
  const world = buildWorld(state);
  const view = blankView(state, 'planet');
  // Pemain berdiri di dekat batu Kuarsa pertama yang tersedia.
  const rock = world.rocks.find((r) => r.tier === 1) || world.rocks[0];
  view.player = stagedPlayer(rock.x - 70, rock.y + 10);
  view.player.moving = false;
  view.world = world;
  view.miner = startMining(state, world, rock);
  if (view.miner) {
    view.miner.progress = 0.55; // cincin progres setengah jalan
    view.miner.phase = 0.6; // beliung di tengah ayunan
  }
  view.particles = [
    { x: rock.x - 12, y: rock.y - 8, vx: -40, vy: -90, life: 0.4, max: 0.6, color: '#c78bfa' },
    { x: rock.x + 10, y: rock.y - 4, vx: 50, vy: -70, life: 0.3, max: 0.6, color: '#d9a7ff' },
    { x: rock.x, y: rock.y - 16, vx: 0, vy: -110, life: 0.5, max: 0.6, color: '#ffffff' },
  ];
  view.toast = '';
  return view;
}

// "4-atlas": STAR ATLAS — semua 10 planet terbuka, grid penuh dan padat.
export function shotAtlas() {
  const state = midGameState();
  state.discovered = ['verdia', 'pyro', 'kryos', 'umbra', 'aquaria', 'ferrum', 'mycelia', 'aurelia', 'nexa', 'stellara'];
  state.visited = ['verdia', 'pyro', 'kryos', 'umbra', 'aquaria'];
  state.stats.planetsVisited = 5;
  const view = blankView(state, 'atlas');
  view.player = stagedPlayer(640, 560);
  return view;
}

// Dispatcher staging. Nama yang dikenal: "1-base", "2-interior",
// "3-planet", "4-atlas". Nama lain -> staging base sebagai cadangan.
export function stageShot(name) {
  if (name === '1-base') return shotBase();
  if (name === '2-interior') return shotInterior();
  if (name === '3-planet') return shotPlanet();
  if (name === '4-atlas') return shotAtlas();
  return shotBase();
}

// Daftar nama staging yang tersedia (untuk main.js mode ?shot=).
export const SHOT_NAMES = ['1-base', '2-interior', '3-planet', '4-atlas'];

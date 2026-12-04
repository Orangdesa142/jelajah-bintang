// Jelajah Bintang — staging screenshot deterministik via ?shot=.
// Dipakai parent untuk mengambil 4 screenshot bounty.
// Seed tetap => tiap shot selalu menampilkan adegan yang sama.

import { newGame, secureAll } from './state.js';
import { PLANETS } from './config.js';
import { generatePlanet } from './world.js';
import { createFlight } from './flight.js';

// Kembalikan keadaan awal game untuk satu shot.
export function stageShot(shot) {
  const state = newGame();
  const staged = {
    screen: 'base',
    state,
    player: { x: 640, y: 430, facing: 1, moving: true },
    world: null,
    flight: null,
    miner: null,
    panel: null,
    result: null,
    particles: [],
    time: 3.2,
    toast: '',
    toastT: 0,
  };

  if (shot === 'base') {
    // Markas ramai: kredit & kristal contoh, semua planet ketemu,
    // astronot di tengah, HUD penuh.
    state.credits = 1250;
    state.fuel = 86;
    state.hull = 92;
    state.radarLevel = 3;
    state.shipLevel = 2;
    state.discovered = PLANETS.slice(0, 6).map((p) => p.id);
    state.visited = ['verdial', 'pyro', 'kryos'];
    state.safe = [6, 4, 2, 1, 0];
    state.unsecured = [2, 1, 1, 0, 0];
    state.stats.mined = 24;
    state.stats.securedTotal = 13;
    state.stats.playSeconds = 742;
    state.medals = { pemula: true, jelajah: true, penyelamat: true };
    state.log = [
      '🛬 Mendarat di Markas Zeta',
      '✓ 13 kristal DIAMANKAN',
      '⛏ Menambang Kuarsa Ungu di Umbra',
      '📡 Radar menemukan Kryos!',
      '🚀 Terbang ke Umbra',
    ];
    staged.screen = 'base';
    staged.player = { x: 640, y: 430, facing: 1, moving: true };
    return staged;
  }

  if (shot === 'planet') {
    // Menambang kristal di Umbra: batu Kuarsa Ungu sedang ditambang.
    const umbra = PLANETS.find((p) => p.id === 'umbra');
    state.discovered = PLANETS.slice(0, 4).map((p) => p.id);
    state.visited = ['verdial', 'pyro', 'umbra'];
    state.unsecured = [1, 2, 0, 0, 0];
    state.stats.mined = 9;
    state.stats.playSeconds = 515;
    state.log = [
      '⛏ Menambang Kuarsa Ungu di Umbra',
      '🚀 Mendarat di Umbra',
      '📡 Radar menemukan Umbra!',
    ];
    const world = generatePlanet(umbra, 20261204);
    // Pastikan ada Kuarsa Ungu (tier 1) dekat pemain.
    world.rocks[0].tier = 1;
    world.rocks[0].x = 700;
    world.rocks[0].y = 430;
    world.rocks[1].tier = 4;
    world.rocks[1].x = 980;
    world.rocks[1].y = 300;
    staged.screen = 'planet';
    staged.world = world;
    staged.player = { x: 640, y: 430, facing: 1, moving: false };
    staged.miner = { target: world.rocks[0], progress: 0.62, swingT: 300, hitstop: 0, swingCount: 2 };
    return staged;
  }

  if (shot === 'flight') {
    // Roket menghindari asteroid di nebula, kargo berisi kristal.
    const stellara = PLANETS.find((p) => p.id === 'stellara');
    state.unsecured = [1, 2, 1, 0, 0];
    state.fuel = 24; // kritis -> bar berkedip + asap
    state.hull = 64;
    state.stats.playSeconds = 900;
    state.log = [
      '🚀 Terbang menuju Stellara',
      '⛏ Menambang Kristal Langka di Aurelia',
      '⚠ Kristal BELUM DIAMANKAN: 4 kristal!',
    ];
    const flight = createFlight(stellara, false, 777);
    flight.x = 560;
    flight.y = 340;
    flight.progress = 0.42;
    staged.screen = 'flight';
    staged.flight = flight;
    return staged;
  }

  if (shot === 'atlas') {
    state.discovered = PLANETS.slice(0, 7).map((p) => p.id);
    state.visited = ['verdial', 'pyro', 'kryos', 'umbra'];
    staged.screen = 'atlas';
    return staged;
  }

  if (shot === 'result') {
    state.credits = 1480;
    state.stats.mined = 31;
    state.stats.securedTotal = 18;
    state.stats.playSeconds = 1240;
    staged.screen = 'result';
    staged.result = {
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
    return staged;
  }

  return staged;
}

export { secureAll };

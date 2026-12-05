// main.js — loop utama + mesin status layar "Jelajah Bintang" v2.
// Mengatur layar title/base/planet/flight/atlas/result/win, panel,
// tombol, update tiap frame, dan penyimpanan otomatis.
import {
  VIEW_W, VIEW_H, PLANETS, RANGE_BY_LEVEL, FUEL_TANK_BY_LEVEL,
  HULL_MAX_BY_LEVEL, FUEL_PRICE, MAX_LEVEL, ROCK_TIERS,
  HAZARD_EVERY_MS, HAZARD_WARN_MS,
} from './config.js';
import {
  newGame, loadGame, saveGame, secureAll, loseAllUnsecured,
  unsecuredCount, unsecuredValue, fuelMax, hullMax, planetById, addLog,
} from './state.js';
import { BASE_BUILDINGS, BASE_SPAWN, generatePlanet } from './world.js';
import { createMiner, nearestRock, updateMining, swingAngle } from './mining.js';
import { createFlight, updateFlight } from './flight.js';
import { evaluate, missionProgress } from './missions.js';
import { createInput } from './input.js';
import { setMuted, isMuted, sfx } from './audio.js';
import { stageShot } from './shots.js';
import {
  drawTitle, drawBase, drawPlanet, drawFlight, drawAtlas,
  drawResult, drawWin, drawHUD, drawTouch, drawPanel,
} from './render.js';

// ---------- Boot canvas ----------
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const params = new URLSearchParams(window.location.search);
const shotNama = params.get('shot');

// ---------- Keadaan game ----------
let state = loadGame() || newGame();
let screen = 'title';
let returnScreen = 'base';
let panel = null;
let panelMsg = '';
let world = null;
let flight = null;
let miner = createMiner();
let player = { x: BASE_SPAWN.x, y: BASE_SPAWN.y, facing: 1, moving: false };
let particles = [];
let toast = '';
let toastT = 0;
let time = 0;
let result = null;
let saveTimer = 0;
let flightHits = 0;

// Objek view yang dibagikan ke render.
const view = {
  state, player, world, flight, miner, panel, result, particles,
  time, toast, toastT, buttons: [], hover: null, nearBuilding: null,
  nearRock: null, swingAngle: 0, planetName: 'Markas Zeta',
  objective: 'Amankan Inti Bintang pertama!', panelMsg: '',
};

function sinkronView() {
  view.state = state;
  view.player = player;
  view.world = world;
  view.flight = flight;
  view.miner = miner;
  view.panel = panel;
  view.result = result;
  view.particles = particles;
  view.time = time;
  view.toast = toast;
  view.toastT = toastT;
  view.panelMsg = panelMsg;
  view.planetName = screen === 'planet' && world
    ? world.planet.name
    : (screen === 'flight' && flight
      ? (flight.returning ? 'Markas Zeta' : (flight.dest ? flight.dest.name : 'Planet'))
      : 'Markas Zeta');
}

// ---------- Toast & medali ----------
function tampilToast(teks, durasi = 2.6) {
  toast = teks;
  toastT = durasi;
  view.toast = toast;
  view.toastT = toastT;
}

// Periksa medali & misi baru; beri toast + bunyi + log untuk tiap yang baru.
function cekMedali() {
  const fresh = { medals: [], missions: [] };
  evaluate(state, fresh);
  for (const m of fresh.medals) {
    tampilToast('🏅 Medali baru: ' + m.name + '!', 3);
    sfx.medal();
    addLog(state, '🏅 Medali: ' + m.name);
  }
  for (const m of fresh.missions) {
    tampilToast('✓ Misi selesai: ' + m.name + '!', 3);
    sfx.medal();
    addLog(state, '✓ Misi selesai: ' + m.name);
  }
  return fresh;
}

// ---------- Partikel ----------
function spawnParticles(x, y, warna, n) {
  for (let i = 0; i < n; i++) {
    if (particles.length >= 120) return;
    const sudut = Math.random() * Math.PI * 2;
    const cepat = 40 + Math.random() * 120;
    particles.push({
      x, y,
      vx: Math.cos(sudut) * cepat,
      vy: Math.sin(sudut) * cepat - 40,
      life: 0.6, maxLife: 0.6,
      size: 3 + Math.random() * 4,
      color: warna,
    });
  }
}

// ---------- Pindai radar ----------
function doScan(gratis) {
  const biaya = 40 + 20 * state.radarLevel;
  if (!gratis && state.credits < biaya) {
    panelMsg = 'Kredit tidak cukup untuk memindai!';
    return;
  }
  const jangkauan = RANGE_BY_LEVEL[state.radarLevel - 1];
  const kandidat = PLANETS.filter((p) => !state.discovered.includes(p.id) && p.dist <= jangkauan);
  if (kandidat.length === 0) {
    panelMsg = 'Tidak ada planet baru dalam jangkauan radar. Upgrade Radar!';
    return;
  }
  const pilih = kandidat[Math.floor(Math.random() * kandidat.length)];
  if (!gratis) state.credits -= biaya;
  state.discovered.push(pilih.id);
  sfx.pickup();
  addLog(state, '📡 Radar menemukan ' + pilih.name + '!');
  panelMsg = 'Ditemukan: ' + pilih.name + ' — ' + pilih.theme + ' (jarak ' + pilih.dist + ')!';
  cekMedali();
  saveGame(state);
}

// ---------- Terbang ----------
function startFlight(idTujuan, pulang) {
  const tujuan = pulang ? null : planetById(idTujuan);
  if (tujuan) {
    const butuh = tujuan.dist * 10;
    if (state.fuel < butuh) {
      panelMsg = 'BBM kurang! Butuh ' + butuh + ', punyamu ' + Math.floor(state.fuel) + '. Isi BBM dulu.';
      return;
    }
  }
  flight = createFlight(tujuan, pulang, Date.now());
  flightHits = 0;
  panel = null;
  screen = 'flight';
  sfx.launch();
  addLog(state, pulang ? '🚀 Terbang pulang ke Markas Zeta' : '🚀 Terbang menuju ' + tujuan.name);
  saveGame(state);
}

// ---------- Mendarat ----------
function landFlight() {
  const pulang = flight.returning;
  const tujuan = flight.dest;
  const hits = flightHits;
  flight = null;
  if (pulang) {
    // Kristal ungu (tier 1) yang belum diamankan, dihitung sebelum diamankan.
    const ungu = state.unsecured[1] || 0;
    const nilai = unsecuredValue(state, ROCK_TIERS);
    const diamankan = secureAll(state);
    state.stats.flights += 1;
    if (hits === 0) missionProgress(state, 'cleanFlights', 1);
    if (state.hull < 60) state.medals.tangguh = true;
    if (diamankan > 0) {
      if (ungu > 0) missionProgress(state, 'securePurple', ungu);
      sfx.secure();
      addLog(state, '🛡 ' + diamankan + ' kristal DIAMANKAN di markas');
    }
    const fresh = cekMedali();
    result = {
      good: true,
      title: '🛬 MISI SELESAI',
      subtitle: 'Kembali ke Markas Zeta — kargo diamankan',
      lines: [
        '⛏ Kristal dibawa pulang: ' + diamankan,
        '🛡 Kristal diamankan: ' + diamankan,
        '💰 Nilai kargo: ' + nilai + ' — jual di Pasar!',
        '✖ Kristal hilang: 0',
        'Hull kapal: ' + Math.floor(state.hull) + ' · BBM: ' + Math.floor(state.fuel),
      ],
      medalsNew: fresh.medals,
      missionsNew: fresh.missions,
    };
    returnScreen = 'base';
    screen = 'result';
    player.x = BASE_SPAWN.x;
    player.y = BASE_SPAWN.y;
    tampilToast('🛬 Selamat datang di Markas Zeta!');
  } else {
    world = generatePlanet(tujuan, Date.now());
    const baru = !state.visited.includes(tujuan.id);
    if (baru) {
      state.visited.push(tujuan.id);
      state.stats.planetsVisited = state.visited.length;
      missionProgress(state, 'visitPlanets', 1);
    }
    state.stats.flights += 1;
    if (hits === 0) missionProgress(state, 'cleanFlights', 1);
    player.x = 640;
    player.y = 560;
    player.facing = 1;
    screen = 'planet';
    sfx.pickup();
    addLog(state, '🪐 Mendarat di ' + tujuan.name + ' (' + tujuan.theme + ')');
    cekMedali();
    tampilToast('🪐 Selamat datang di ' + tujuan.name + '!');
  }
  saveGame(state);
}

// ---------- Gagal terbang ----------
function failFlight(alasan) {
  const nilai = unsecuredValue(state, ROCK_TIERS);
  const hilang = loseAllUnsecured(state);
  state.hull = 40;
  state.fuel = Math.max(state.fuel, 20);
  sfx.crash();
  addLog(state, '💥 ' + alasan + ' ' + hilang + ' kristal HILANG!');
  result = {
    good: false,
    title: '💥 KAPAL RUSAK!',
    subtitle: alasan,
    lines: [
      '✖ Kristal hilang: ' + hilang,
      '💰 Nilai yang hilang: ' + nilai,
      '🔧 Kapal ditarik ke markas — hull 40, BBM 20',
      'Pulanglah lebih cepat lain kali!',
    ],
    medalsNew: [],
    missionsNew: [],
  };
  returnScreen = 'base';
  screen = 'result';
  player.x = BASE_SPAWN.x;
  player.y = BASE_SPAWN.y;
  flight = null;
  saveGame(state);
}

// ---------- Tombol ----------
function handleButton(id) {
  sfx.click();
  panelMsg = '';
  if (id === 'start') {
    screen = 'base';
    sfx.unlock();
    return;
  }
  if (id === 'atlas') {
    returnScreen = screen;
    screen = 'atlas';
    return;
  }
  if (id === 'howto') {
    panel = 'howto';
    return;
  }
  if (id === 'atlas-close') {
    screen = returnScreen;
    return;
  }
  if (id === 'result-continue') {
    screen = returnScreen;
    return;
  }
  if (id === 'win-continue') {
    screen = 'base';
    return;
  }
  if (id === 'panel-close') {
    panel = null;
    return;
  }
  if (id === 'test-panel') {
    panel = 'test';
    return;
  }
  if (id === 'mute') {
    state.muted = !state.muted;
    setMuted(state.muted);
    saveGame(state);
    return;
  }
  if (id === 'scan') {
    doScan(false);
    return;
  }
  if (id === 'refuel') {
    const maks = fuelMax(state);
    const kurang = maks - state.fuel;
    const biaya = Math.ceil(kurang * FUEL_PRICE);
    if (kurang > 0.5 && state.credits >= biaya) {
      state.credits -= biaya;
      state.fuel = maks;
      sfx.coin();
      panelMsg = 'BBM penuh (' + maks + ')!';
      saveGame(state);
    }
    return;
  }
  if (id === 'up-radar') {
    const biaya = 150 * state.radarLevel;
    if (state.radarLevel < MAX_LEVEL && state.credits >= biaya) {
      state.credits -= biaya;
      state.radarLevel += 1;
      sfx.medal();
      panelMsg = 'Radar naik ke lv' + state.radarLevel + '!';
      cekMedali();
      saveGame(state);
    }
    return;
  }
  if (id === 'up-ship') {
    const biaya = 200 * state.shipLevel;
    if (state.shipLevel < MAX_LEVEL && state.credits >= biaya) {
      state.credits -= biaya;
      state.shipLevel += 1;
      state.fuel = Math.min(FUEL_TANK_BY_LEVEL[state.shipLevel - 1], state.fuel + 40);
      state.hull = HULL_MAX_BY_LEVEL[state.shipLevel - 1];
      sfx.medal();
      panelMsg = 'Kapal naik ke lv' + state.shipLevel + '!';
      cekMedali();
      saveGame(state);
    }
    return;
  }
  if (id === 'repair') {
    const maks = hullMax(state);
    const biaya = Math.ceil((maks - state.hull) * 2);
    if (state.hull < maks && state.credits >= biaya) {
      state.credits -= biaya;
      state.hull = maks;
      sfx.coin();
      panelMsg = 'Kapal diperbaiki penuh!';
      saveGame(state);
    }
    return;
  }
  if (id === 'sell-all') {
    let total = 0;
    for (let i = 0; i < 5; i++) total += (state.safe[i] || 0) * ROCK_TIERS[i].price;
    if (total > 0) {
      const besi = state.safe[0] || 0;
      if (besi > 0) missionProgress(state, 'sellIron', besi);
      state.safe = [0, 0, 0, 0, 0];
      state.credits += total;
      state.stats.totalEarned += total;
      sfx.coin();
      panelMsg = 'Terjual semua! +' + total + ' 💰';
      cekMedali();
      saveGame(state);
    }
    return;
  }
  if (id === 'test-credits') {
    state.credits += 1000;
    panelMsg = '+1000 kredit (uji).';
    saveGame(state);
    return;
  }
  if (id === 'test-max') {
    state.radarLevel = MAX_LEVEL;
    state.shipLevel = MAX_LEVEL;
    state.fuel = fuelMax(state);
    state.hull = hullMax(state);
    panelMsg = 'Radar + Kapal MAKS (uji).';
    cekMedali();
    saveGame(state);
    return;
  }
  if (id === 'test-scan') {
    doScan(true);
    return;
  }
  if (id === 'test-speed') {
    state.fastWalk = !state.fastWalk;
    panelMsg = 'Jalan cepat: ' + (state.fastWalk ? 'ON' : 'OFF');
    saveGame(state);
    return;
  }
  if (id === 'test-fuel') {
    state.fuel = fuelMax(state);
    state.hull = hullMax(state);
    panelMsg = 'BBM + hull penuh (uji).';
    saveGame(state);
    return;
  }
  if (id.startsWith('fly-')) {
    startFlight(id.slice(4), false);
    return;
  }
  if (id.startsWith('sell-')) {
    const i = parseInt(id.slice(5), 10);
    const jumlah = state.safe[i] || 0;
    if (jumlah > 0) {
      const nilai = jumlah * ROCK_TIERS[i].price;
      if (i === 0) missionProgress(state, 'sellIron', jumlah);
      state.safe[i] = 0;
      state.credits += nilai;
      state.stats.totalEarned += nilai;
      sfx.coin();
      panelMsg = ROCK_TIERS[i].name + ' terjual! +' + nilai + ' 💰';
      cekMedali();
      saveGame(state);
    }
    return;
  }
}

// ---------- Update ----------
function update(dt) {
  time += dt;
  state.stats.playSeconds += dt;
  if (toastT > 0) toastT -= dt;
  // Partikel bergerak + menua.
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    p.life -= dt;
  }
  particles = particles.filter((p) => p.life > 0);

  // Gerak pemain (layar base & planet).
  const gerak = input.moveVector();
  const cepat = state.fastWalk ? 380 : 220;
  player.moving = false;
  if ((screen === 'base' || screen === 'planet') && !panel) {
    if (gerak.x !== 0 || gerak.y !== 0) {
      player.x += gerak.x * cepat * dt;
      player.y += gerak.y * cepat * dt;
      player.moving = true;
      if (gerak.x > 0.1) player.facing = 1;
      else if (gerak.x < -0.1) player.facing = -1;
    }
    player.x = Math.max(50, Math.min(1230, player.x));
    player.y = Math.max(150, Math.min(680, player.y));
  }

  if (screen === 'base') {
    view.objective = state.stats.starCoreSecured
      ? 'Jelajah bebas — semesta menantimu!'
      : 'Amankan Inti Bintang pertama!';
    // Dorong pemain keluar dari bangunan (jarak minimal 105).
    for (const b of BASE_BUILDINGS) {
      const dx = player.x - b.x;
      const dy = player.y - b.y;
      const jarak = Math.hypot(dx, dy);
      if (jarak > 0 && jarak < 105) {
        player.x = b.x + (dx / jarak) * 105;
        player.y = b.y + (dy / jarak) * 105;
      }
    }
    // Bangunan terdekat.
    view.nearBuilding = null;
    for (const b of BASE_BUILDINGS) {
      if (Math.hypot(player.x - b.x, player.y - b.y) < 130) view.nearBuilding = b;
    }
    if (input.consumePressed('KeyE') && view.nearBuilding && !panel) {
      panel = view.nearBuilding.id;
      sfx.click();
    }
    if (input.consumePressed('Escape') && panel) panel = null;
  }

  if (screen === 'planet' && world) {
    view.objective = 'Tambang kristal, lalu pulang lewat Landasan!';
    view.nearRock = nearestRock(world.rocks, player.x, player.y, 90);
    // Menambang: tahan aksi di dekat batu.
    const menahan = input.actionDown();
    const hasil = updateMining(miner, dt, menahan, view.nearRock, (kejadian) => {
      if (kejadian === 'hit') {
        sfx.hit();
      } else if (kejadian === 'done' && view.nearRock) {
        const tier = ROCK_TIERS[view.nearRock.tier];
        state.unsecured[view.nearRock.tier] += 1;
        state.stats.mined += 1;
        sfx.pickup();
        spawnParticles(view.nearRock.x, view.nearRock.y, tier.glow, 14);
        addLog(state, '⛏ ' + tier.name + ' didapat (BELUM DIAMANKAN)');
        tampilToast('⛏ ' + tier.name + ' didapat! BELUM DIAMANKAN — pulang untuk mengamankan.');
        cekMedali();
        saveGame(state);
      }
    });
    view.swingAngle = miner.target ? swingAngle(miner) : 0;
    // Zona landasan pulang.
    const jarakPad = Math.hypot(player.x - world.pad.x, player.y - world.pad.y);
    if (jarakPad < 80 && input.consumePressed('KeyE') && !miner.target) {
      startFlight(null, true);
    }
    // Hazard planet.
    if (world.hazardWarn > 0) {
      world.hazardWarn -= dt * 1000;
      if (world.hazardWarn <= 0) {
        world.hazardActive = 3000;
        world.shake = 0.5;
        state.hull -= 8;
        addLog(state, '⚠ ' + world.planet.hazardName + ' menghantam! Hull -8');
        sfx.crash();
        saveGame(state);
      }
    } else if (world.hazardActive > 0) {
      world.hazardActive -= dt * 1000;
      if (world.hazardActive <= 0) {
        state.stats.hazardsSurvived += 1;
        world.hazardTimer = HAZARD_EVERY_MS;
        addLog(state, '✓ Selamat dari ' + world.planet.hazardName);
        cekMedali();
        saveGame(state);
      }
    } else {
      world.hazardTimer -= dt * 1000;
      if (world.hazardTimer <= 0) {
        world.hazardWarn = HAZARD_WARN_MS;
        sfx.alarm();
        addLog(state, '⚠ ' + world.planet.hazardName + ' mendekat!');
      }
    }
    if (world.shake > 0) world.shake = Math.max(0, world.shake - dt);
  }

  if (screen === 'flight' && flight) {
    view.objective = 'Hindari asteroid! Jaga BBM & hull.';
    const arah = input.moveVector();
    const hasil = updateFlight(flight, dt, arah.x, arah.y, state, (kejadian) => {
      if (kejadian === 'hit') {
        flightHits += 1;
        sfx.crash();
        spawnParticles(flight.x, flight.y, '#fb923c', 16);
        addLog(state, '💥 Asteroid menghantam kapal! Hull -12');
      }
    });
    if (hasil === 'arrive') landFlight();
    else if (hasil === 'fail') failFlight(flight.failReason);
    if (flight && flight.shake > 0) flight.shake = Math.max(0, flight.shake - dt);
  }

  // Tombol M: balik suara.
  if (input.consumePressed('KeyM')) {
    state.muted = !state.muted;
    setMuted(state.muted);
    saveGame(state);
  }

  // Menang: Inti Bintang pertama berhasil diamankan.
  if (state.safe[4] > 0 && !state.stats.starCoreSecured) {
    state.stats.starCoreSecured = true;
    cekMedali();
    addLog(state, '⭐ INTI BINTANG diamankan! Misi utama selesai!');
    tampilToast('⭐ INTI BINTANG diamankan! Misi utama selesai!', 4);
    saveGame(state);
  }
  if (!state.won && state.stats.starCoreSecured) {
    state.won = true;
    screen = 'win';
    sfx.medal();
    saveGame(state);
  }

  // Simpan otomatis tiap 5 detik.
  saveTimer += dt;
  if (saveTimer >= 5) {
    saveTimer = 0;
    saveGame(state);
  }
  sinkronView();
}

// ---------- Render ----------
function render() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  view.buttons.length = 0;
  sinkronView();
  if (screen === 'title') drawTitle(ctx, view);
  else if (screen === 'base') drawBase(ctx, view);
  else if (screen === 'planet') {
    if (world) drawPlanet(ctx, view);
    else drawBase(ctx, view);
  }
  else if (screen === 'flight') {
    if (flight) drawFlight(ctx, view);
  }
  else if (screen === 'atlas') drawAtlas(ctx, view);
  else if (screen === 'result') {
    if (result) drawResult(ctx, view);
  }
  else if (screen === 'win') drawWin(ctx, view);
  if ((screen === 'base' || screen === 'planet' || screen === 'flight') && !panel) {
    drawHUD(ctx, view);
  }
  if (panel) drawPanel(ctx, view);
  if (screen === 'base' || screen === 'planet') drawTouch(ctx, view, input);
}

// ---------- Klik ----------
function handleClicks() {
  for (const klik of input.clicks) {
    let ketemu = null;
    for (let i = view.buttons.length - 1; i >= 0; i--) {
      const b = view.buttons[i];
      if (klik.x >= b.x && klik.x <= b.x + b.w && klik.y >= b.y && klik.y <= b.y + b.h) {
        ketemu = b;
        break;
      }
    }
    if (ketemu && !ketemu.disabled) {
      handleButton(ketemu.id);
      continue;
    }
    // Tap bangunan di markas membuka panelnya.
    if (screen === 'base' && !panel) {
      for (const b of BASE_BUILDINGS) {
        if (Math.hypot(klik.x - b.x, klik.y - b.y) < 110) {
          panel = b.id;
          sfx.click();
          break;
        }
      }
    }
  }
}

// ---------- Responsif ----------
function fitCanvas() {
  const skala = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = Math.floor(VIEW_W * skala) + 'px';
  canvas.style.height = Math.floor(VIEW_H * skala) + 'px';
  // Game ini landscape: kalau HP tegak (portrait), tampilkan ajakan miringkan HP
  // supaya game tidak jadi strip kecil di tengah layar.
  const rp = document.getElementById('rotate-prompt');
  if (rp) rp.style.display = window.innerHeight > window.innerWidth ? 'flex' : 'none';
}
window.addEventListener('resize', fitCanvas);
window.addEventListener('orientationchange', fitCanvas);
fitCanvas();

// ---------- Mode screenshot ----------
if (shotNama) {
  const staged = stageShot(shotNama);
  state = staged.state;
  screen = staged.screen;
  player = staged.player;
  world = staged.world;
  flight = staged.flight;
  miner = staged.miner || miner;
  panel = staged.panel;
  result = staged.result;
  particles = staged.particles || [];
  time = staged.time || 0;
  toast = staged.toast || '';
  toastT = staged.toastT || 0;
  view.swingAngle = staged.miner ? swingAngle(staged.miner) : 0;
  sinkronView();
  const putarShot = () => {
    try {
      render();
    } catch (err) {
      console.error('shot render error:', err);
    }
    requestAnimationFrame(putarShot);
  };
  requestAnimationFrame(putarShot);
} else {
  // ---------- Loop utama ----------
  setMuted(!!state.muted);
  let frameTerakhir = performance.now();
  const putar = (sekarang) => {
    requestAnimationFrame(putar);
    try {
      const dt = Math.min(0.05, (sekarang - frameTerakhir) / 1000);
      frameTerakhir = sekarang;
      update(dt);
      render();
      handleClicks();
      input.endFrame();
    } catch (err) {
      console.error('loop error:', err);
    }
  };
  requestAnimationFrame(putar);
  window.addEventListener('beforeunload', () => saveGame(state));
}

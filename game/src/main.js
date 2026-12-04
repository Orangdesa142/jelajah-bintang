// Jelajah Bintang — loop utama & mesin status layar.
// Layar: title → base ⇄ planet ⇄ flight, plus atlas / result / win.
// Semua aturan main (pindai, terbang, tambang, jual, upgrade) dipanggil dari sini.

import { VIEW_W, VIEW_H, PLANETS, ROCK_TIERS, RANGE_BY_LEVEL, SCAN_COST, FUEL_PRICE, RADAR_UPGRADE_COST, SHIP_UPGRADE_COST, MAX_LEVEL, HAZARD_EVERY_MS, HAZARD_WARN_MS, HAZARD_HULL_DAMAGE, FUEL_TANK_BY_LEVEL, HULL_MAX_BY_LEVEL } from './config.js';
import { newGame, loadGame, saveGame, secureAll, loseAllUnsecured, unsecuredCount, unsecuredValue, fuelMax, hullMax, planetById, addLog } from './state.js';
import { BASE_BUILDINGS, BASE_SPAWN, generatePlanet } from './world.js';
import { createMiner, nearestRock, updateMining, swingAngle } from './mining.js';
import { createFlight, updateFlight } from './flight.js';
import { evaluate, missionProgress, medalCount } from './missions.js';
import { createInput } from './input.js';
import { sfx, setMuted } from './audio.js';
import { stageShot } from './shots.js';
import * as R from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// ---------- keadaan ----------
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
let shotMode = !!shotName;

let state = loadGame() || newGame();
setMuted(state.muted);

let screen = 'title'; // title | base | planet | flight | atlas | result | win
let returnScreen = 'base'; // layar yang dituju saat atlas/result ditutup
let panel = null; // radar | pad | market | workshop | test | howto | null
let panelMsg = '';
let world = null; // isi planet aktif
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

const input = createInput(canvas);
const view = {
  state, player, world: null, flight: null, miner, panel: null, result: null,
  particles, time: 0, toast: '', toastT: 0, buttons: [], hover: null,
  nearBuilding: null, nearRock: null, swingAngle: 0, planetName: 'Markas Zeta',
  objective: 'Amankan Inti Bintang pertama!', panelMsg: '',
};

function showToast(msg, secs) {
  toast = msg;
  toastT = secs || 2.6;
  view.toast = msg;
  view.toastT = toastT;
}

function freshAwards() {
  return { medals: [], missions: [] };
}

function announceAwards(fresh) {
  for (const m of fresh.medals) {
    showToast(`🏅 Medali baru: ${m.name}!`, 3);
    sfx.medal();
    addLog(state, `🏅 Medali: ${m.name}`);
  }
  for (const m of fresh.missions) {
    showToast(`✓ Misi selesai: ${m.name}!`, 3);
    sfx.medal();
    addLog(state, `✓ Misi: ${m.name}`);
  }
}

function checkAwards() {
  const fresh = evaluate(state, freshAwards());
  if (fresh.medals.length || fresh.missions.length) announceAwards(fresh);
  return fresh;
}

function spawnParticles(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 120;
    particles.push({
      x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      life: 0.6, maxLife: 0.6,
      size: 3 + Math.random() * 4,
      color,
    });
  }
  if (particles.length > 120) particles.splice(0, particles.length - 120);
}

// ---------- pindai radar ----------
function doScan(free) {
  const cost = SCAN_COST(state.radarLevel);
  if (!free && state.credits < cost) {
    panelMsg = 'Kredit tidak cukup untuk memindai!';
    return;
  }
  const range = RANGE_BY_LEVEL[state.radarLevel];
  const candidates = PLANETS.filter((p) => !state.discovered.includes(p.id) && p.dist <= range);
  if (!candidates.length) {
    panelMsg = 'Tidak ada planet baru dalam jangkauan radar. Upgrade Radar!';
    return;
  }
  if (!free) state.credits -= cost;
  const found = candidates[Math.floor(Math.random() * candidates.length)];
  state.discovered.push(found.id);
  sfx.pickup();
  addLog(state, `📡 Radar menemukan ${found.name}!`);
  panelMsg = `Ditemukan: ${found.name} — ${found.theme} (jarak ${found.dist})!`;
  checkAwards();
  saveGame(state);
}

// ---------- terbang ----------
function startFlight(destId, returning) {
  const dest = destId ? planetById(destId) : null;
  if (!returning && dest) {
    const need = dest.dist * 10;
    if (state.fuel < need) {
      panelMsg = `BBM kurang! Butuh ${need}, punyamu ${Math.round(state.fuel)}. Isi BBM dulu.`;
      return;
    }
  }
  flight = createFlight(dest, returning, (Date.now() % 100000) | 0);
  flightHits = 0;
  panel = null;
  screen = 'flight';
  sfx.launch();
  addLog(state, returning ? '🚀 Terbang pulang ke Markas Zeta' : `🚀 Terbang ke ${dest.name}`);
  saveGame(state);
}

function landFlight() {
  if (flight.returning) {
    // Mendarat di markas: semua kristal BELUM DIAMANKAN jadi AMAN.
    const purpleCount = state.unsecured[1];
    const cargoValue = unsecuredValue(state, ROCK_TIERS);
    const moved = secureAll(state);
    state.stats.flights += 1;
    if (flightHits === 0) missionProgress(state, 'cleanFlights', 1);
    if (state.hull < 60) state.medals.tangguh = true;
    if (moved > 0) {
      missionProgress(state, 'securePurple', purpleCount);
      sfx.secure();
      addLog(state, `🛡 ${moved} kristal DIAMANKAN di markas`);
    }
    screen = 'base';
    player.x = BASE_SPAWN.x; player.y = BASE_SPAWN.y;
    const fresh = checkAwards();
    result = {
      good: true,
      title: '🛬 MISI SELESAI',
      subtitle: 'Kembali ke Markas Zeta — kargo diamankan',
      lines: [
        `⛏ Kristal dibawa pulang: ${moved}`,
        `🛡 Kristal diamankan: ${moved}`,
        `💰 Nilai kargo: ${cargoValue} — jual di Pasar!`,
        `✖ Kristal hilang: 0`,
        `Hull kapal: ${Math.round(state.hull)} · BBM: ${Math.round(state.fuel)}`,
      ],
      medalsNew: fresh.medals,
      missionsNew: fresh.missions,
    };
    returnScreen = 'base';
    screen = 'result';
    showToast(moved > 0 ? `🛡 ${moved} kristal DIAMANKAN!` : '🛬 Mendarat di Markas Zeta', 3);
  } else {
    // Mendarat di planet tujuan.
    const dest = flight.dest;
    world = generatePlanet(dest, (Date.now() % 100000) | 0);
    if (!state.visited.includes(dest.id)) {
      state.visited.push(dest.id);
      missionProgress(state, 'visitPlanets', 1);
    }
    state.stats.flights += 1;
    if (flightHits === 0) missionProgress(state, 'cleanFlights', 1);
    player.x = 640; player.y = 560;
    screen = 'planet';
    sfx.pickup();
    addLog(state, `🪐 Mendarat di ${dest.name} (${dest.theme})`);
    checkAwards();
    showToast(`🪐 Selamat datang di ${dest.name}!`, 2.6);
  }
  flight = null;
  saveGame(state);
}

function failFlight(reason) {
  const lost = loseAllUnsecured(state);
  state.hull = 40;
  state.fuel = Math.max(state.fuel, 20);
  sfx.crash();
  addLog(state, `💥 ${reason} ${lost} kristal HILANG!`);
  result = {
    good: false,
    title: '💥 KAPAL RUSAK!',
    subtitle: reason,
    lines: [
      `✖ Kristal BELUM DIAMANKAN hilang: ${lost}`,
      `Nilai yang hilang: ${lost ? 'lihat log' : '0'} 💰`,
      '🔧 Kapal ditarik ke markas — hull 40, BBM 20',
      'Pulanglah lebih cepat lain kali!',
    ],
    medalsNew: [],
    missionsNew: [],
  };
  returnScreen = 'base';
  screen = 'result';
  player.x = BASE_SPAWN.x; player.y = BASE_SPAWN.y;
  flight = null;
  saveGame(state);
}

// ---------- tombol ----------
function handleButton(id) {
  if (!id) return;
  sfx.click();
  panelMsg = '';
  switch (id) {
    case 'start':
      screen = 'base';
      sfx.unlock();
      break;
    case 'atlas':
      returnScreen = screen;
      screen = 'atlas';
      break;
    case 'howto':
      panel = 'howto';
      break;
    case 'atlas-close':
      screen = returnScreen;
      break;
    case 'result-continue':
      screen = returnScreen;
      break;
    case 'win-continue':
      screen = 'base';
      break;
    case 'panel-close':
      panel = null;
      break;
    case 'test-panel':
      panel = 'test';
      break;
    case 'mute':
      state.muted = !state.muted;
      setMuted(state.muted);
      saveGame(state);
      break;
    case 'scan':
      doScan(false);
      break;
    case 'refuel': {
      const max = fuelMax(state);
      const need = Math.ceil(max - state.fuel);
      const cost = need * FUEL_PRICE;
      if (state.credits >= cost && need > 0) {
        state.credits -= cost;
        state.fuel = max;
        sfx.coin();
        panelMsg = `BBM penuh (${max})!`;
        saveGame(state);
      }
      break;
    }
    case 'up-radar': {
      const cost = RADAR_UPGRADE_COST(state.radarLevel);
      if (state.radarLevel < MAX_LEVEL && state.credits >= cost) {
        state.credits -= cost;
        state.radarLevel += 1;
        sfx.medal();
        panelMsg = `Radar naik ke lv${state.radarLevel}!`;
        checkAwards();
        saveGame(state);
      }
      break;
    }
    case 'up-ship': {
      const cost = SHIP_UPGRADE_COST(state.shipLevel);
      if (state.shipLevel < MAX_LEVEL && state.credits >= cost) {
        state.credits -= cost;
        state.shipLevel += 1;
        state.fuel = Math.min(state.fuel + 40, fuelMax(state));
        state.hull = hullMax(state);
        sfx.medal();
        panelMsg = `Kapal naik ke lv${state.shipLevel}! Tangki & hull bertambah.`;
        checkAwards();
        saveGame(state);
      }
      break;
    }
    case 'repair': {
      const max = hullMax(state);
      const cost = Math.ceil((max - state.hull) * 2);
      if (state.credits >= cost && state.hull < max) {
        state.credits -= cost;
        state.hull = max;
        sfx.coin();
        panelMsg = 'Kapal diperbaiki penuh!';
        saveGame(state);
      }
      break;
    }
    case 'sell-all': {
      let total = 0;
      state.safe.forEach((n, i) => { total += n * ROCK_TIERS[i].value; state.safe[i] = 0; });
      if (total > 0) {
        state.credits += total;
        state.stats.totalEarned += total;
        sfx.coin();
        panelMsg = `Terjual semua: +${total} 💰!`;
        checkAwards();
        saveGame(state);
      }
      break;
    }
    case 'test-credits':
      state.credits += 1000;
      panelMsg = '+1000 kredit!';
      saveGame(state);
      break;
    case 'test-max':
      state.radarLevel = MAX_LEVEL;
      state.shipLevel = MAX_LEVEL;
      state.fuel = fuelMax(state);
      state.hull = hullMax(state);
      panelMsg = 'Radar & Kapal maks!';
      checkAwards();
      saveGame(state);
      break;
    case 'test-scan':
      doScan(true);
      break;
    case 'test-speed':
      state.fastWalk = !state.fastWalk;
      panelMsg = state.fastWalk ? 'Jalan cepat ON' : 'Jalan cepat OFF';
      saveGame(state);
      break;
    case 'test-fuel':
      state.fuel = fuelMax(state);
      state.hull = hullMax(state);
      panelMsg = 'BBM + hull penuh!';
      saveGame(state);
      break;
    default:
      if (id.startsWith('fly-')) startFlight(id.slice(4), false);
      else if (id.startsWith('sell-')) {
        const i = parseInt(id.slice(5), 10);
        const n = state.safe[i];
        if (n > 0) {
          const gain = n * ROCK_TIERS[i].value;
          state.safe[i] = 0;
          state.credits += gain;
          state.stats.totalEarned += gain;
          if (i === 0) missionProgress(state, 'sellIron', n);
          sfx.coin();
          panelMsg = `Terjual ${n} ${ROCK_TIERS[i].name}: +${gain} 💰!`;
          checkAwards();
          saveGame(state);
        }
      }
      break;
  }
}

// ---------- update ----------
function nearestBuilding() {
  let best = null;
  let bestD = 130;
  for (const b of BASE_BUILDINGS) {
    const d = Math.hypot(b.x - player.x, b.y - player.y);
    if (d < bestD) { bestD = d; best = b; }
  }
  return best;
}

function update(dt) {
  time += dt;
  state.stats.playSeconds += dt;
  view.time = time;
  view.state = state;
  view.player = player;
  view.world = world;
  view.flight = flight;
  view.miner = miner;
  view.panel = panel;
  view.result = result;
  view.particles = particles;
  view.toastT = toastT;
  view.panelMsg = panelMsg;
  if (toastT > 0) toastT -= dt;
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    p.life -= dt;
  }
  particles = particles.filter((p) => p.life > 0);
  view.particles = particles;

  const mv = input.moveVector();
  const speed = state.fastWalk ? 380 : 220;

  if (screen === 'base') {
    view.planetName = 'Markas Zeta';
    view.objective = state.stats.starCoreSecured ? 'Jelajah bebas — semesta menantimu!' : 'Misi utama: amankan Inti Bintang pertama!';
    player.moving = mv.x !== 0 || mv.y !== 0;
    if (player.moving) {
      player.x += mv.x * speed * dt;
      player.y += mv.y * speed * dt;
      if (mv.x !== 0) player.facing = mv.x > 0 ? 1 : -1;
    }
    player.x = Math.max(50, Math.min(VIEW_W - 50, player.x));
    player.y = Math.max(150, Math.min(VIEW_H - 40, player.y));
    // Dorong keluar dari bangunan (tidak bisa menembus).
    for (const b of BASE_BUILDINGS) {
      const dx = player.x - b.x;
      const dy = player.y - b.y;
      const d = Math.hypot(dx, dy);
      const min = 105;
      if (d < min && d > 0.01) {
        player.x = b.x + (dx / d) * min;
        player.y = b.y + (dy / d) * min;
      }
    }
    const near = nearestBuilding();
    view.nearBuilding = near;
    if (input.consumePressed('KeyE') && near && !panel) {
      panel = near.id === 'radar' ? 'radar' : near.id === 'pad' ? 'pad' : near.id === 'market' ? 'market' : 'workshop';
      sfx.click();
    }
    if (input.consumePressed('Escape')) panel = null;
  } else if (screen === 'planet' && world) {
    view.planetName = world.planet.name;
    view.objective = 'Tambang kristal, lalu pulang lewat Landasan!';
    player.moving = mv.x !== 0 || mv.y !== 0;
    if (player.moving) {
      player.x += mv.x * speed * dt;
      player.y += mv.y * speed * dt;
      if (mv.x !== 0) player.facing = mv.x > 0 ? 1 : -1;
    }
    player.x = Math.max(50, Math.min(VIEW_W - 50, player.x));
    player.y = Math.max(150, Math.min(VIEW_H - 40, player.y));
    const rock = nearestRock(world.rocks, player.x, player.y, 90);
    view.nearRock = rock;
    const holding = input.actionDown();
    const ev = updateMining(miner, dt, holding, rock, (kind) => {
      if (kind === 'hit') sfx.hit();
      if (kind === 'done' && rock) {
        const tier = ROCK_TIERS[rock.tier];
        state.unsecured[rock.tier] += 1;
        state.stats.mined += 1;
        sfx.pickup();
        spawnParticles(rock.x, rock.y, tier.glow, 14);
        addLog(state, `⛏ ${tier.name} didapat (BELUM DIAMANKAN)`);
        showToast(`⛏ ${tier.name} didapat! BELUM DIAMANKAN — pulang untuk mengamankan.`, 2.4);
        // Inti Bintang pertama = misi utama selesai saat diamankan,
        // tapi rayakan juga saat didapat.
        checkAwards();
        saveGame(state);
      }
    });
    view.swingAngle = swingAngle(miner);
    // Zona landasan pulang.
    const padD = Math.hypot(world.pad.x - player.x, world.pad.y - player.y);
    if (padD < 80 && input.consumePressed('KeyE') && !miner.target) {
      startFlight(null, true);
    }
    // Hazard planet: tiap ~20 detik, peringatan 3 detik lalu efek.
    world.hazardTimer -= dt * 1000;
    if (world.hazardTimer <= 0 && world.hazardWarn <= 0 && world.hazardActive <= 0) {
      world.hazardWarn = HAZARD_WARN_MS;
      sfx.alarm();
      addLog(state, `⚠ ${world.planet.hazardName} mendekat!`);
    }
    if (world.hazardWarn > 0) {
      world.hazardWarn -= dt * 1000;
      if (world.hazardWarn <= 0) {
        world.hazardActive = 3000;
        world.shake = 0.5;
        state.hull = Math.max(0, state.hull - HAZARD_HULL_DAMAGE);
        addLog(state, `💥 ${world.planet.hazardName}! Hull -${HAZARD_HULL_DAMAGE}`);
        sfx.crash();
      }
    }
    if (world.hazardActive > 0) {
      world.hazardActive -= dt * 1000;
      if (world.hazardActive <= 0) {
        state.stats.hazardsSurvived += 1;
        world.hazardTimer = HAZARD_EVERY_MS;
        addLog(state, `✓ Selamat dari ${world.planet.hazardName}`);
        checkAwards();
        saveGame(state);
      }
    }
  } else if (screen === 'flight' && flight) {
    view.planetName = flight.returning ? 'Pulang ke Markas Zeta' : `Menuju ${flight.dest.name}`;
    view.objective = 'Hindari asteroid! Jaga BBM & hull.';
    const ev = updateFlight(flight, dt, mv.x, mv.y, state, (kind) => {
      if (kind === 'hit') {
        flightHits += 1;
        sfx.crash();
        spawnParticles(flight.x, flight.y, '#f97316', 16);
        addLog(state, '💥 Asteroid menghantam kapal! Hull -12');
      } else if (kind === 'arrive') {
        landFlight();
      } else if (kind === 'fail') {
        failFlight(flight.failReason);
      }
    });
    if (flight && flight.shake > 0) flight.shake -= dt;
  }

  // Mute dengan M.
  if (input.consumePressed('KeyM')) {
    state.muted = !state.muted;
    setMuted(state.muted);
    saveGame(state);
  }

  // Menang: Inti Bintang pertama berhasil diamankan.
  if (!state.won && state.stats.starCoreSecured) {
    state.won = true;
    screen = 'win';
    sfx.medal();
    saveGame(state);
  }
  // Tandai Inti Bintang diamankan saat secureAll membawa tier 4.
  // (dicek di landFlight lewat moved — lihat bawah.)

  saveTimer += dt;
  if (saveTimer > 5) {
    saveTimer = 0;
    saveGame(state);
  }

  // Sinkron ulang view: landFlight()/failFlight() bisa mengganti world/flight
  // di tengah update, setelah view diisi di awal frame — tanpa ini layar
  // planet dirender dengan world null dan game mati.
  view.world = world;
  view.flight = flight;
  view.panel = panel;
  view.result = result;
}

// Periksa apakah Inti Bintang baru saja diamankan (dipanggil tiap frame).
function checkStarCore() {
  if (!state.stats.starCoreSecured && state.safe[4] > 0) {
    state.stats.starCoreSecured = true;
    const fresh = checkAwards();
    addLog(state, '⭐ INTI BINTANG diamankan! Misi utama selesai!');
    showToast('⭐ INTI BINTANG DIAMANKAN! Misi utama selesai!', 4);
    saveGame(state);
  }
}

// ---------- render ----------
function render() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  view.buttons.length = 0;
  view.hover = null;
  if (screen === 'title') R.drawTitle(ctx, view);
  else if (screen === 'base') R.drawBase(ctx, view);
  else if (screen === 'planet' && view.world) R.drawPlanet(ctx, view);
  else if (screen === 'flight') R.drawFlight(ctx, view);
  else if (screen === 'atlas') R.drawAtlas(ctx, view);
  else if (screen === 'result') R.drawResult(ctx, view);
  else if (screen === 'win') R.drawWin(ctx, view);
  // HUD: hanya di layar permainan, dan TIDAK di balik overlay panel.
  if ((screen === 'base' || screen === 'planet' || screen === 'flight') && !panel) {
    R.drawHUD(ctx, view);
  }
  if (panel) R.drawPanel(ctx, view);
  if (screen === 'base' || screen === 'planet') R.drawTouch(ctx, view, input);
}

// ---------- klik ----------
function handleClicks() {
  for (const c of input.clicks) {
    // Cari tombol dari atas (terakhir digambar = paling atas).
    let hit = null;
    for (let i = view.buttons.length - 1; i >= 0; i--) {
      const b = view.buttons[i];
      if (c.x >= b.x && c.x <= b.x + b.w && c.y >= b.y && c.y <= b.y + b.h) {
        hit = b;
        break;
      }
    }
    if (hit && !hit.disabled) {
      handleButton(hit.id);
      continue;
    }
    // Tap bangunan di markas / tap batu di planet.
    if (screen === 'base' && !panel) {
      for (const b of BASE_BUILDINGS) {
        if (Math.hypot(c.x - b.x, c.y - b.y) < 110) {
          panel = b.id === 'radar' ? 'radar' : b.id === 'pad' ? 'pad' : b.id === 'market' ? 'market' : 'workshop';
          sfx.click();
          break;
        }
      }
    }
  }
}

// ---------- resize responsif ----------
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// ---------- mode screenshot ----------
if (shotMode) {
  const staged = stageShot(shotName);
  state = staged.state;
  screen = staged.screen;
  player = staged.player;
  world = staged.world;
  flight = staged.flight;
  miner = staged.miner || createMiner();
  result = staged.result;
  particles = staged.particles;
  time = staged.time;
  view.state = state;
  view.player = player;
  view.world = world;
  view.flight = flight;
  view.miner = miner;
  view.result = result;
  view.time = time;
  view.planetName = screen === 'planet' && world ? world.planet.name : 'Markas Zeta';
  if (screen === 'planet' && world) view.swingAngle = swingAngle(miner);
  // Gambar berulang dengan waktu dibekukan, supaya aset yang selesai
  // dimuat belakangan tetap muncul di screenshot.
  (function shotFrame() {
    requestAnimationFrame(shotFrame);
    try {
      view.time = time;
      render();
      input.endFrame();
    } catch (err) {
      console.error('shot frame error (dipulihkan):', err);
    }
  })();
} else {
  // ---------- loop utama ----------
  let last = performance.now();
  function frame(now) {
    // Daftarkan frame berikutnya DULU + tangkap error, supaya satu frame
    // yang gagal tidak mematikan seluruh game.
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    try {
      update(dt);
      checkStarCore();
      render();
      handleClicks();
      input.endFrame();
    } catch (err) {
      console.error('frame error (dipulihkan):', err);
    }
  }
  requestAnimationFrame(frame);
}

window.addEventListener('beforeunload', () => saveGame(state));

// ============================================================================
// JELAJAH RADAR v4 — main.js
// Bootstrap + game loop + state machine layar (title/play/atlas/result/win/
// lose/paused) + state (§4) + misi & medali (§10) + audio (§12) + staging
// screenshot ?shot= & ?seed=.
// Modul state.js / missions.js / atlas.js / audio.js dari design doc §12
// dilipat ke file ini & render.js (tugas Builder A hanya 8 file).
// ============================================================================
"use strict";

// ---------- RNG deterministik (mulberry32) ----------
function mulberry32(seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- State global ----------
var G = {
  screen: "title",       // title | play | atlas | result | win | lose | paused
  prevScreen: "play",
  state: null,           // state §4 (dibuat newGameState)
  ship: { x: 0, y: 0, angle: 0, vx: 0, vy: 0, radius: 22, invuln: 0, thrusting: false, boosting: false },
  base: { x: 0, y: 0, radius: JR_CONFIG.BASE_RADIUS },
  planets: [], asteroids: [], crystals: [], energyCells: [],
  debris: [], storms: [], particles: [], floatTexts: [], pingWaves: [],
  sectorDef: null, sectorStats: { collisions: 0, crystalsLost: 0, startedAt: 0 },
  cam: { x: 0, y: 0 },
  rng: Math.random,
  seed: 0,
  now: 0, lastDt: 0.016,
  shake: 0,
  radarAngle: 0, radarSweepBoost: 0,
  pingDetectArmed: false, // PING terakhir tidak memetakan & belum men-toast deteksi
  mappedPlanets: {},      // id planet -> true (persisten lintas sektor, untuk ATLAS)
  clearedSectors: {},     // n sektor -> true
  sectorClearedShown: false,
  stormsSurvived: 0,
  runLosses: 0,           // kristal hilang dalam run ini
  runPings: 0,            // PING dalam run ini (untuk misi s3)
  runStartTime: 0,
  unsecuredTiers: [],     // tier tiap kristal BELUM DIAMANKAN (untuk skor saat aman)
  crystalSeq: 0,
  lastSecuredCount: 0, lastSecuredScore: 0, lastLostCount: 0,
  toastText: "", toastUntil: 0,
  endless: false,
  muted: false,
  images: {}, sfx: {},
  canvas: null, ctx: null, radarCanvas: null,
  staging: null,          // 'base' | 'flight' | 'ping' | 'atlas' | null
};

// ---------- State baru (§4 — nama field PERSIS) ----------
function newGameState() {
  return {
    hull: 100, hullMax: 100,
    energy: 100, energyMax: 100,
    crystalsSafe: 0, crystalsUnsecured: 0, crystalsLost: 0,
    sector: 1, planetsMapped: 0, planetsMappedTotal: 0,
    score: 0,
    timeElapsed: 0, runs: 1,
    missionsDone: [], medals: [],
    starCoreSecured: false,
    pingCooldown: 0, pingsUsed: 0,
    stats: {
      asteroidsDodged: 0, collisions: 0,
      sectorsClearedNoLoss: 0, maxUnsecuredCarried: 0,
      fastestMapSeconds: null,
    },
  };
}

function newGame(seed) {
  G.seed = (typeof seed === "number" && !isNaN(seed)) ? seed : ((Math.random() * 1e9) | 0);
  G.rng = mulberry32(G.seed);
  G.state = newGameState();
  G.mappedPlanets = {};
  G.clearedSectors = {};
  G.sectorClearedShown = false;
  G.stormsSurvived = 0;
  G.runLosses = 0;
  G.runPings = 0;
  G.runStartTime = 0;
  G.unsecuredTiers = [];
  G.endless = false;
  G.state.timeElapsed = 0;
  spawnSector(1);
  showScreen("play");
}

function startGame() {
  newGame();
  sfxPing();
}

// Luncur lagi setelah kalah: lambung/energi penuh, sektor & planet TETAP.
function resetRun() {
  var st = G.state;
  st.hull = st.hullMax;
  st.energy = st.energyMax;
  st.runs++;
  G.runLosses = 0;
  G.runPings = 0;
  G.runStartTime = st.timeElapsed;
  G.ship.x = G.base.x + 130;
  G.ship.y = G.base.y + 40;
  G.ship.angle = -Math.PI / 2;
  G.ship.vx = 0; G.ship.vy = 0;
  G.ship.invuln = 1;
  showScreen("play");
  showToast("Peluncuran ke-" + st.runs + " — lambung & energi penuh!");
}

// ---------- Skor & kristal (§6) ----------
function addScore(n) { G.state.score += n; }

function secureCrystals() {
  var st = G.state;
  var count = G.unsecuredTiers.length;
  if (count <= 0) return;
  var value = 0, starCores = 0;
  for (var i = 0; i < G.unsecuredTiers.length; i++) {
    value += JR_TIERS[G.unsecuredTiers[i]].value;
    if (G.unsecuredTiers[i] === "starcore") starCores++;
  }
  var lowHull = st.hull <= 10;
  G.unsecuredTiers = [];
  st.crystalsUnsecured = 0;
  st.crystalsSafe += count;
  addScore(value);
  G.lastSecuredCount = count;
  G.lastSecuredScore = value;
  addFloatText(G.ship.x, G.ship.y - 50, "DIAMANKAN +" + count + " (+" + value + ")", "#39ff88");
  showToast("DIAMANKAN +" + count + " kristal (+" + value + " skor)");
  sfxSecure();
  if (starCores > 0 && !st.starCoreSecured) {
    st.starCoreSecured = true;
    awardMedal("pemburu-inti");
    showToast("INTI BINTANG diamankan! Misi utama selangkah lagi.");
  }
  // Misi s2: bawa >= 50 BELUM DIAMANKAN sekaligus ke markas.
  if (count >= 50) completeMission("s2");
  // Medali: Pilot Tangguh (pulkam lambung <= 10% sambil bawa kristal).
  if (lowHull) awardMedal("pilot-tangguh");
  // Medali: Penyelamat Kristal (amankan >= 10 tanpa kehilangan satu pun di run).
  if (count >= 10 && G.runLosses === 0) awardMedal("penyelamat-kristal");
  checkMissions();
  checkMedals();
}

// Semua kristal BELUM DIAMANKAN hilang (§6): lambung 0 / energi 0 di luar markas.
function loseUnsecured() {
  var st = G.state;
  G.lastLostCount = st.crystalsUnsecured;
  st.crystalsLost += st.crystalsUnsecured;
  st.crystalsUnsecured = 0;
  G.unsecuredTiers = [];
}

// ---------- Misi & medali (§10) ----------
function completeMission(id) {
  var st = G.state;
  if (st.missionsDone.includes(id)) return;
  st.missionsDone.push(id);
  addScore(JR_CONFIG.MISSION_SCORE);
  var m = JR_MISSIONS.find(function (x) { return x.id === id; });
  showToast("MISI SELESAI: " + (m ? m.name : id) + " (+250 skor)");
  sfxSecure();
}

function awardMedal(id) {
  var st = G.state;
  if (st.medals.includes(id)) return;
  st.medals.push(id);
  var m = JR_MEDALS.find(function (x) { return x.id === id; });
  showToast("MEDALI: " + (m ? m.name : id) + "!");
  sfxSecure();
  // Legenda Zeta: semua 11 medali lain didapat.
  var others = JR_MEDALS.filter(function (x) { return x.id !== "legenda-zeta"; });
  if (others.every(function (x) { return st.medals.includes(x.id); })) {
    if (!st.medals.includes("legenda-zeta")) {
      st.medals.push("legenda-zeta");
      showToast("MEDALI: Legenda Zeta — semua medali didapat!");
    }
  }
}

function checkMissions() {
  var st = G.state;
  if (st.stats.asteroidsDodged >= 30) completeMission("s4");
  if (st.crystalsSafe >= 200) completeMission("s5");
}

function checkMedals() {
  var st = G.state;
  if (st.crystalsSafe >= 100) awardMedal("baron-kristal");
  if (st.crystalsSafe >= 500) awardMedal("pedagang-kaya");
  if (st.pingsUsed >= 100) awardMedal("ahli-radar");
  if (G.stormsSurvived >= 5) awardMedal("penakluk-badai");
}

// ---------- Menang / kalah / sektor selesai (§11) ----------
function onHullDestroyed() {
  loseUnsecured();
  sfxLose();
  renderLoseScreen("hull");
  showScreen("lose");
}

function onEnergyDepleted() {
  loseUnsecured();
  sfxLose();
  renderLoseScreen("energy");
  showScreen("lose");
}

function onSectorCleared() {
  if (G.sectorClearedShown) return;
  G.sectorClearedShown = true;
  var st = G.state;
  G.clearedSectors[st.sector] = true;
  if (G.sectorStats.crystalsLost === 0) {
    st.stats.sectorsClearedNoLoss++;
    completeMission("s6");
  }
  if (G.sectorStats.collisions === 0) awardMedal("tanpa-gores");
  if (G.clearedSectors[1] && G.clearedSectors[2] && G.clearedSectors[3]) awardMedal("kapten-zeta");
  renderMissionResults();
  showScreen("result");
}

function nextSector() {
  var st = G.state;
  if (G.endless) {
    st.sector = 1 + Math.floor(G.rng() * 5);
  } else if (st.sector < 5) {
    st.sector++;
  } else {
    showScreen("play"); // sektor 5 selesai tapi belum menang: jelajah bebas
    return;
  }
  st.planetsMapped = 0;
  G.sectorClearedShown = false;
  spawnSector(st.sector);
  showScreen("play");
  showToast("Sektor " + st.sector + ": " + G.sectorDef.name + " — " + G.sectorDef.theme);
}

function onWin() {
  var st = G.state;
  completeMission("main");
  sfxWin();
  renderWinScreen();
  showScreen("win");
}

function startEndless() {
  G.endless = true;
  var st = G.state;
  st.sector = 1 + Math.floor(Math.random() * 5);
  st.planetsMapped = 0;
  G.sectorClearedShown = false;
  spawnSector(st.sector);
  showScreen("play");
  showToast("JELAJAH BEBAS — sektor acak, skor terus jalan!");
}

// ---------- Toast & teks mengambang ----------
function showToast(text, durSec) {
  G.toastText = text;
  G.toastUntil = G.now + (durSec || 2.5);
}

function addFloatText(x, y, text, color) {
  G.floatTexts.push({ x: x, y: y, text: text, color: color || "#ffffff", life: 1.1, maxLife: 1.1 });
  if (G.floatTexts.length > 24) G.floatTexts.shift();
}

// ---------- Audio (§12) — file mp3 lokal + fallback beep WebAudio ----------
var _audioCtx = null;
function ensureAudio() {
  if (!_audioCtx) {
    try { _audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { _audioCtx = null; }
  }
  if (_audioCtx && _audioCtx.state === "suspended") _audioCtx.resume();
}
function playSfx(name) {
  if (G.muted) return;
  var a = G.sfx[name];
  if (a) {
    try { a.currentTime = 0; var p = a.play(); if (p) p.catch(function () {}); } catch (e) {}
  }
}
function beep(freq, dur) {
  if (G.muted) return;
  ensureAudio();
  if (!_audioCtx) return;
  try {
    var o = _audioCtx.createOscillator(), g = _audioCtx.createGain();
    o.type = "sine"; o.frequency.value = freq;
    g.gain.setValueAtTime(0.12, _audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, _audioCtx.currentTime + dur);
    o.connect(g); g.connect(_audioCtx.destination);
    o.start(); o.stop(_audioCtx.currentTime + dur);
  } catch (e) {}
}
function sfxPing() { playSfx("ping"); }
function sfxCollect() { playSfx("pickup"); }
function sfxCollision() { playSfx("hit"); }
function sfxMap() { playSfx("ping"); beep(880, 0.25); }
function sfxSecure() { playSfx("pickup"); beep(660, 0.2); }
function sfxWin() { playSfx("win"); }
function sfxLose() { playSfx("lose"); }
function sfxError() { beep(160, 0.3); }
function toggleMute() {
  G.muted = !G.muted;
  var b = document.getElementById("btn-mute");
  if (b) b.textContent = G.muted ? "🔇" : "🔊";
}

// ---------- Layar (state machine) ----------
var SCREENS = ["title", "play", "atlas", "result", "win", "lose", "paused"];
function showScreen(name) {
  G.prevScreen = G.screen === "paused" ? G.prevScreen : G.screen;
  G.screen = name;
  SCREENS.forEach(function (s) {
    var el = document.getElementById("screen-" + s);
    if (el) el.style.display = s === name ? "flex" : "none";
  });
  var hud = document.getElementById("hud");
  if (hud) hud.style.display = name === "play" ? "block" : "none";
  if (name === "atlas") renderAtlas();
  if (name === "title") {
    var best = document.getElementById("title-best");
    if (best && G.state) best.textContent = "Skor terbaik sesi ini: " + G.state.score.toLocaleString("id-ID") + " · Medali: " + G.state.medals.length + "/12";
  }
}

function togglePause() {
  if (G.screen === "play") {
    G.prevScreen = "play";
    // Isi daftar misi di layar jeda.
    var mEl = document.getElementById("pause-missions");
    if (mEl) {
      mEl.innerHTML = JR_MISSIONS.map(function (m) {
        var done = G.state.missionsDone.includes(m.id);
        return '<div class="atlas-row' + (done ? " done" : "") + '"><span class="check">' + (done ? "✓" : "○") + "</span><b>" + m.name + "</b> — " + m.desc + "</div>";
      }).join("");
    }
    showScreen("paused");
  } else if (G.screen === "paused") {
    showScreen("play");
  }
}

// ---------- Gambar & SFX: preload ----------
function loadAssets() {
  var keys = Object.keys(JR_IMAGE_PATHS);
  var pending = keys.length;
  var done = function () { pending--; if (pending <= 0) { G.assetsReady = true; } };
  keys.forEach(function (k) {
    var img = new Image();
    img.onload = done; img.onerror = done;
    img.src = JR_IMAGE_PATHS[k];
    G.images[k] = img;
  });
  Object.keys(JR_SFX_PATHS).forEach(function (k) {
    try {
      var a = new Audio(JR_SFX_PATHS[k]);
      a.preload = "auto";
      if (k === "thrust") a.loop = true;
      G.sfx[k] = a;
    } catch (e) {}
  });
  // Fallback: jangan blokir game bila gambar lambat — siap paksa setelah 2 dtk.
  setTimeout(function () { G.assetsReady = true; }, 2000);
}

// ---------- Game loop ----------
var _lastT = 0;
function loop(t) {
  requestAnimationFrame(loop);
  var dt = Math.min(0.05, (t - _lastT) / 1000 || 0.016);
  _lastT = t;
  G.now += dt;
  G.lastDt = dt;

  if (G.screen === "play") {
    var st = G.state;
    st.timeElapsed += dt;
    if (st.pingCooldown > 0) st.pingCooldown -= dt;

    updateShip(dt);
    updateWorld(dt);
    updateCrystals(dt);
    updateRadarSweep(dt);
    checkCollisions();
    checkBaseDocking();

    // Energi habis di luar markas = terdampar (kalah).
    if (st.energy <= 0) {
      var dBase = Math.hypot(G.ship.x - G.base.x, G.ship.y - G.base.y);
      if (dBase > G.base.radius) { onEnergyDepleted(); }
      else st.energy = 0.5; // di markas: isi ulang menyelamatkan
    }
    if (G.shake > 0) G.shake -= dt;
  }

  // Partikel & teks mengambang selalu diperbarui.
  for (var i = G.particles.length - 1; i >= 0; i--) {
    var p = G.particles[i];
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.life <= 0) G.particles.splice(i, 1);
  }
  for (var j = G.floatTexts.length - 1; j >= 0; j--) {
    G.floatTexts[j].life -= dt;
    if (G.floatTexts[j].life <= 0) G.floatTexts.splice(j, 1);
  }

  renderFrame();
  if (!window.__JR_READY__) window.__JR_READY__ = true;
}

function renderFrame() {
  var ctx = G.ctx;
  if (!ctx) return;
  // Kamera mengikuti pesawat, dijepit ke dunia.
  var camX = G.ship.x - JR_CONFIG.VIEW_W / 2;
  var camY = G.ship.y - JR_CONFIG.VIEW_H / 2;
  camX = Math.max(0, Math.min(JR_CONFIG.WORLD_W - JR_CONFIG.VIEW_W, camX));
  camY = Math.max(0, Math.min(JR_CONFIG.WORLD_H - JR_CONFIG.VIEW_H, camY));
  // Screen shake saat tabrakan.
  if (G.shake > 0) {
    camX += (G.rng() - 0.5) * 14 * (G.shake / JR_CONFIG.SHAKE_TIME);
    camY += (G.rng() - 0.5) * 14 * (G.shake / JR_CONFIG.SHAKE_TIME);
  }
  G.cam.x = camX; G.cam.y = camY;
  var cam = { x: camX, y: camY };

  if (G.screen === "title") {
    // Latar judul: nebula bergerak pelan di balik overlay poster.
    drawBackground(ctx, { x: (G.now * 12) % 1024, y: (G.now * 6) % 1024 });
    return;
  }
  if (G.screen !== "play" && G.screen !== "paused") return; // overlay menutup layar

  drawBackground(ctx, cam);
  drawBase(ctx, cam);
  G.planets.forEach(function (p) { drawPlanet(ctx, cam, p); });
  G.energyCells.forEach(function (c) { drawEnergyCell(ctx, cam, c); });
  G.crystals.forEach(function (c) { drawCrystal(ctx, cam, c); });
  G.asteroids.forEach(function (a) { drawAsteroid(ctx, cam, a); });
  G.debris.forEach(function (d) { drawDebris(ctx, cam, d); });
  drawShip(ctx, cam);
  drawEffects(ctx, cam);
  drawDirectionIndicator(ctx, cam);
  drawRadar();
  drawHUD();
}

// ---------- Staging screenshot (?shot= & ?seed=) ----------
function applyStaging() {
  var q = new URLSearchParams(window.location.search);
  var shot = q.get("shot");
  var seedRaw = q.get("seed");
  var seed = seedRaw !== null ? parseInt(seedRaw, 10) : 12345;
  if (!shot && seedRaw === null) return; // main normal: layar judul
  G.staging = shot || null;

  if (shot === "base") {
    newGame(seed);
    showScreen("title");
    return;
  }
  if (shot === "atlas") {
    newGame(seed);
    showScreen("atlas");
    return;
  }
  if (shot === "flight" || shot === "ping") {
    newGame(seed);
    // Posisikan pesawat & planet pertama di TENGAH dunia supaya kamera bisa
    // menengahkan pesawat (planet acak bisa di tepi dunia -> kapal terpotong).
    var p0 = G.planets[0];
    p0.x = 1830; p0.y = 800;
    G.ship.x = 1560; // 160 px dari pusat markas: di luar radius docking (70)
    G.ship.y = 1000;
    G.ship.angle = Math.PI * 0.75; // menghadap planet
    // Sebar kristal di sekitar pesawat supaya layar padat.
    for (var i = 0; i < 10; i++) {
      var a = (i / 10) * Math.PI * 2;
      spawnCrystal(G.ship.x + Math.cos(a) * (130 + i * 18), G.ship.y + Math.sin(a) * (130 + i * 14), i % 3 === 0 ? "qubit" : "shard");
    }
    // Pastikan 2 asteroid terlihat di dekat pesawat.
    for (var j = 0; j < 2; j++) {
      G.asteroids[j].x = G.ship.x + (j === 0 ? -320 : 300);
      G.asteroids[j].y = G.ship.y + (j === 0 ? -180 : 200);
    }
    if (shot === "ping") {
      // Terbang mendekat lalu PING: planet terpetakan + toast terlihat.
      G.ship.x = p0.x - 300;
      G.ship.y = p0.y + 120;
      ping();
      // Toast staging bertahan lama supaya tertangkap screenshot.
      G.toastUntil = G.now + 30;
    }
    showScreen("play");
    return;
  }
  // ?seed= saja tanpa ?shot=: judul dengan RNG deterministik.
  newGame(seed);
  showScreen("title");
}

// ---------- Ukuran canvas radar mengikuti breakpoint CSS (§1.5) ----------
function fitRadarSize() {
  var cv = G.radarCanvas;
  if (!cv) return;
  var s = 130; // desktop default
  if (window.matchMedia("(max-width: 900px), (max-height: 480px)").matches) s = 90;
  else if (window.matchMedia("(min-width: 901px) and (max-width: 1150px) and (min-height: 481px)").matches) s = 110;
  if (cv.width !== s) { cv.width = s; cv.height = s; }
}

// ---------- Boot ----------
function boot() {
  G.canvas = document.getElementById("game");
  G.ctx = G.canvas.getContext("2d");
  G.radarCanvas = document.getElementById("radar");
  fitRadarSize();
  window.addEventListener("resize", fitRadarSize);
  loadAssets();
  initInput();
  buildTitleStrip();

  // Tombol-tombol layar.
  var bind = function (id, fn) { var el = document.getElementById(id); if (el) el.addEventListener("click", fn); };
  bind("btn-start", function () { ensureAudio(); startGame(); });
  bind("btn-atlas", function () { if (!G.state) newGame(); showScreen("atlas"); });
  bind("btn-atlas-back", function () { showScreen(G.state && G.state.timeElapsed > 0 ? "play" : "title"); });
  bind("btn-next-sector", function () { nextSector(); });
  bind("btn-retry-sector", function () { showScreen("play"); });
  bind("btn-back-base", function () { showScreen("play"); });
  bind("btn-endless", function () { startEndless(); });
  bind("btn-again", function () { startGame(); });
  bind("btn-relaunch", function () { resetRun(); });
  bind("btn-tow", function () {
    G.state.score = Math.max(0, G.state.score - 50);
    showToast("Derek tiba! Denda 50 skor.");
    resetRun();
  });
  bind("btn-resume", function () { showScreen("play"); });
  bind("btn-pause-title", function () { showScreen("title"); });
  bind("btn-pause-restart", function () { startGame(); });

  // State awal supaya layar judul punya data (skor terbaik, ATLAS).
  if (!G.state) {
    G.seed = 12345;
    G.rng = mulberry32(G.seed);
    G.state = newGameState();
    spawnSector(1);
  }
  applyStaging();
  if (!G.staging) showScreen("title");
  requestAnimationFrame(loop);
}

window.addEventListener("DOMContentLoaded", boot);

// Untuk agen tes: akses state & layar.
window.__JR__ = {
  get state() { return G.state; },
  get screen() { return G.screen; },
  get ship() { return G.ship; },
  get planets() { return G.planets; },
  get indicatorTarget() { var t = getIndicatorTarget(); return t ? t.planet : null; },
  newGame: newGame,
  ping: ping,
};

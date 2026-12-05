// ============================================================================
// JELAJAH RADAR v4 — world.js
// Spawn sektor/planet/asteroid/tabungan energi + tabrakan + docking markas.
// Sesuai v4-design.md §4, §8, §9.
// ============================================================================
"use strict";

// Bangun satu sektor lengkap dari nol (deterministik bila G.rng di-seed).
// Mengisi: G.planets, G.asteroids, G.crystals, G.energyCells, G.debris,
// G.storms, G.base. Pesawat diposisikan di dekat Markas Zeta.
function spawnSector(n) {
  var def = JR_SECTORS[n - 1];
  var cfg = JR_CONFIG;
  var cx = cfg.WORLD_W / 2;
  var cy = cfg.WORLD_H / 2;

  G.sectorDef = def;
  G.planets = [];
  G.asteroids = [];
  G.crystals = [];
  G.energyCells = [];
  G.debris = [];
  G.storms = [];
  G.particles = [];
  G.floatTexts = [];
  G.pingWaves = [];
  G.base = { x: cx, y: cy, radius: cfg.BASE_RADIUS };

  // Markas selalu di tengah sektor; pesawat luncur dari samping markas.
  G.ship.x = cx + 130;
  G.ship.y = cy + 40;
  G.ship.angle = -Math.PI / 2; // menghadap kiri, menjauhi markas
  G.ship.vx = 0;
  G.ship.vy = 0;
  G.ship.invuln = 0;

  spawnPlanets(n);
  spawnAsteroids(def.asteroids);
  spawnEnergyCells();

  // Hazard S3: puing satelit tajam (kecil, cepat, damage -8).
  if (n === 3) {
    for (var i = 0; i < 6; i++) {
      G.debris.push({
        id: "deb" + i,
        x: 200 + G.rng() * (cfg.WORLD_W - 400),
        y: 200 + G.rng() * (cfg.WORLD_H - 400),
        vx: (G.rng() - 0.5) * 220,
        vy: (G.rng() - 0.5) * 220,
        radius: 12,
        rot: G.rng() * Math.PI * 2,
        rotSpeed: (30 + G.rng() * 90) * (G.rng() < 0.5 ? -1 : 1),
      });
    }
  }

  // Hazard S4: badai radiasi — 3 zona berkedip yang menguras energi 3/detik.
  if (n === 4) {
    for (var j = 0; j < 3; j++) {
      G.storms.push({
        id: "storm" + j,
        x: 300 + G.rng() * (cfg.WORLD_W - 600),
        y: 300 + G.rng() * (cfg.WORLD_H - 600),
        radius: 150 + G.rng() * 60,
        phase: G.rng() * Math.PI * 2,
        inside: false, // apakah pesawat sedang di dalam (untuk hitung selamat)
      });
    }
  }

  // Per-sektor: penghitung untuk misi/medali.
  G.sectorStats = { collisions: 0, crystalsLost: 0, startedAt: G.state.timeElapsed };
}

// Planet: 3 per sektor, posisi acak berjauhan, jauh dari markas & satu sama lain.
function spawnPlanets(sectorN) {
  var def = JR_SECTORS[sectorN - 1];
  var cfg = JR_CONFIG;
  var placed = [];
  for (var i = 0; i < def.planets.length; i++) {
    var pd = def.planets[i];
    var x = 0, y = 0, ok = false, tries = 0;
    while (!ok && tries < 60) {
      tries++;
      x = 220 + G.rng() * (cfg.WORLD_W - 440);
      y = 220 + G.rng() * (cfg.WORLD_H - 440);
      ok = true;
      // Jauh dari markas (tengah).
      if (Math.hypot(x - cfg.WORLD_W / 2, y - cfg.WORLD_H / 2) < 420) ok = false;
      // Jauh dari planet lain.
      for (var k = 0; k < placed.length; k++) {
        if (Math.hypot(x - placed[k].x, y - placed[k].y) < 520) { ok = false; break; }
      }
    }
    var planet = {
      id: pd.id, name: pd.name, x: x, y: y,
      radius: pd.radius, mapped: false, detected: false, crystalsReleased: false,
      tier: pd.tier, hazard: def.hazard, img: pd.img, hue: pd.hue,
      color: pd.color, sector: sectorN,
    };
    placed.push(planet);
    G.planets.push(planet);
  }
}

// Asteroid: jumlah per sektor §9 (S1=8 ... S5=22). S5 & S2 lebih banyak coklat.
function spawnAsteroids(count) {
  var cfg = JR_CONFIG;
  var n = G.state.sector;
  for (var i = 0; i < count; i++) {
    var ang = G.rng() * Math.PI * 2;
    var spd = cfg.ASTEROID_SPEED_MIN + G.rng() * (cfg.ASTEROID_SPEED_MAX - cfg.ASTEROID_SPEED_MIN);
    var brownChance = n >= 5 ? 0.55 : n === 2 ? 0.45 : 0.2;
    var kind = G.rng() < brownChance ? "brown" : "grey";
    var ax = 0, ay = 0, tries = 0;
    do {
      ax = 150 + G.rng() * (cfg.WORLD_W - 300);
      ay = 150 + G.rng() * (cfg.WORLD_H - 300);
      tries++;
    } while (tries < 40 && Math.hypot(ax - G.ship.x, ay - G.ship.y) < 260);
    G.asteroids.push({
      id: "ast" + i,
      x: ax, y: ay,
      vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
      radius: 18 + G.rng() * 16,
      rot: G.rng() * Math.PI * 2,
      rotSpeed: ((cfg.ASTEROID_ROT_MIN + G.rng() * (cfg.ASTEROID_ROT_MAX - cfg.ASTEROID_ROT_MIN)) * Math.PI / 180) * (G.rng() < 0.5 ? -1 : 1),
      kind: kind,
      near: false, // sedang dalam zona near-miss
    });
  }
}

// 4 tabung energi (BBM) tersebar per sektor; ambil = +30 energi (maks 100).
function spawnEnergyCells() {
  var cfg = JR_CONFIG;
  for (var i = 0; i < cfg.ENERGY_CELLS_PER_SECTOR; i++) {
    G.energyCells.push({
      id: "cell" + i,
      x: 180 + G.rng() * (cfg.WORLD_W - 360),
      y: 180 + G.rng() * (cfg.WORLD_H - 360),
      amount: cfg.ENERGY_CELL_AMOUNT,
      bob: G.rng() * Math.PI * 2,
    });
  }
}

// Gerakkan asteroid & puing (lurus, memantul di tepi sektor), perbarui rotasi.
function updateWorld(dt) {
  var cfg = JR_CONFIG;
  var i, a;
  for (i = 0; i < G.asteroids.length; i++) {
    a = G.asteroids[i];
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.rotSpeed * dt;
    if (a.x < a.radius) { a.x = a.radius; a.vx = Math.abs(a.vx); }
    if (a.x > cfg.WORLD_W - a.radius) { a.x = cfg.WORLD_W - a.radius; a.vx = -Math.abs(a.vx); }
    if (a.y < a.radius) { a.y = a.radius; a.vy = Math.abs(a.vy); }
    if (a.y > cfg.WORLD_H - a.radius) { a.y = cfg.WORLD_H - a.radius; a.vy = -Math.abs(a.vy); }
  }
  for (i = 0; i < G.debris.length; i++) {
    a = G.debris[i];
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.rotSpeed * dt;
    if (a.x < a.radius) { a.x = a.radius; a.vx = Math.abs(a.vx); }
    if (a.x > cfg.WORLD_W - a.radius) { a.x = cfg.WORLD_W - a.radius; a.vx = -Math.abs(a.vx); }
    if (a.y < a.radius) { a.y = a.radius; a.vy = Math.abs(a.vy); }
    if (a.y > cfg.WORLD_H - a.radius) { a.y = cfg.WORLD_H - a.radius; a.vy = -Math.abs(a.vy); }
  }
  // Badai radiasi: kuras energi 3/detik saat pesawat di dalam zona.
  for (i = 0; i < G.storms.length; i++) {
    var s = G.storms[i];
    s.phase += dt * 2;
    var d = Math.hypot(G.ship.x - s.x, G.ship.y - s.y);
    var inside = d < s.radius;
    if (inside) {
      G.state.energy -= JR_CONFIG.RADIATION_DRAIN * dt;
      if (G.state.energy < 0) G.state.energy = 0;
      if (!s.inside) s.inside = true;
    } else if (s.inside) {
      // Keluar dari zona dalam keadaan hidup = selamat dari 1 badai.
      s.inside = false;
      G.stormsSurvived = (G.stormsSurvived || 0) + 1;
      checkMedals();
    }
  }
}

// Semua tabrakan per frame: asteroid, puing, kristal, tabung energi, near-miss.
function checkCollisions() {
  var ship = G.ship;
  var st = G.state;
  var cfg = JR_CONFIG;
  var i, d, a;

  // --- Asteroid ---
  for (i = 0; i < G.asteroids.length; i++) {
    a = G.asteroids[i];
    d = Math.hypot(ship.x - a.x, ship.y - a.y);
    var rSum = ship.radius + a.radius;
    if (d < rSum) {
      if (ship.invuln <= 0) onAsteroidHit(a, d);
    } else if (d < rSum + cfg.NEAR_MISS_DIST) {
      // Jangan persenjatai near-miss saat baru tabrakan (invuln): kapal yang
      // terlempar dari asteroid itu tidak boleh dapat +5 "NYARIS" saat menjauh.
      if (ship.invuln <= 0) a.near = true; // masuk zona dekat
    } else if (a.near) {
      // Keluar dari zona dekat tanpa tabrakan = "nyaris" +5 skor.
      a.near = false;
      st.stats.asteroidsDodged++;
      addScore(cfg.NEAR_MISS_SCORE);
      addFloatText(ship.x, ship.y - 40, "NYARIS +5", "#7dff9a");
      checkMissions();
    }
  }

  // --- Puing satelit tajam (S3): damage -8, radius kecil ---
  for (i = 0; i < G.debris.length; i++) {
    a = G.debris[i];
    d = Math.hypot(ship.x - a.x, ship.y - a.y);
    if (d < ship.radius + a.radius && ship.invuln <= 0) {
      onHazardHit(a, cfg.DMG_DEBRIS, "PUING TAJAM");
    }
  }

  // --- Kristal tersebar: sentuh = kumpul (BELUM DIAMANKAN) ---
  for (i = G.crystals.length - 1; i >= 0; i--) {
    var c = G.crystals[i];
    if (c.status !== "scattered") continue;
    d = Math.hypot(ship.x - c.x, ship.y - c.y);
    if (d < ship.radius + 14) {
      G.crystals.splice(i, 1);
      collectCrystal(c);
    }
  }

  // --- Tabung energi: ambil = +30 energi ---
  for (i = G.energyCells.length - 1; i >= 0; i--) {
    var cell = G.energyCells[i];
    d = Math.hypot(ship.x - cell.x, ship.y - cell.y);
    if (d < ship.radius + 22) {
      G.energyCells.splice(i, 1);
      st.energy = Math.min(st.energyMax, st.energy + cell.amount);
      addFloatText(ship.x, ship.y - 40, "BBM +30", "#4dd2ff");
      showToast("Tabung energi diambil: +30 energi");
      sfxCollect();
    }
  }
}

// Tabrakan asteroid: damage, knockback, shake, jatuhkan 25% kristal.
function onAsteroidHit(a, dist) {
  var ship = G.ship;
  var st = G.state;
  var cfg = JR_CONFIG;
  var dmg = a.kind === "brown" ? cfg.DMG_BROWN : cfg.DMG_GREY;
  a.near = false; // tabrakan membatalkan near-miss: jangan beri +5 saat menjauh nanti
  st.hull -= dmg;
  st.stats.collisions++;
  G.sectorStats.collisions++;
  ship.invuln = cfg.INVULN_TIME;
  G.shake = cfg.SHAKE_TIME;

  // Knockback menjauhi asteroid.
  var dx = ship.x - a.x, dy = ship.y - a.y;
  var len = Math.hypot(dx, dy) || 1;
  ship.vx += (dx / len) * cfg.KNOCKBACK;
  ship.vy += (dy / len) * cfg.KNOCKBACK;

  addFloatText(ship.x, ship.y - 44, "TABRAKAN -" + dmg, "#ff5d5d");
  dropUnsecured(Math.max(1, Math.floor(st.crystalsUnsecured * cfg.CRYSTAL_DROP_PCT)));
  sfxCollision();
  checkMissions();
  if (st.hull <= 0) { st.hull = 0; onHullDestroyed(); }
}

// Tabrakan hazard non-asteroid (puing S3).
function onHazardHit(h, dmg, label) {
  var ship = G.ship;
  var st = G.state;
  st.hull -= dmg;
  st.stats.collisions++;
  G.sectorStats.collisions++;
  ship.invuln = JR_CONFIG.INVULN_TIME;
  G.shake = JR_CONFIG.SHAKE_TIME;
  var dx = ship.x - h.x, dy = ship.y - h.y;
  var len = Math.hypot(dx, dy) || 1;
  ship.vx += (dx / len) * JR_CONFIG.KNOCKBACK;
  ship.vy += (dy / len) * JR_CONFIG.KNOCKBACK;
  addFloatText(ship.x, ship.y - 44, label + " -" + dmg, "#ff5d5d");
  dropUnsecured(Math.max(1, Math.floor(st.crystalsUnsecured * JR_CONFIG.CRYSTAL_DROP_PCT)));
  sfxCollision();
  if (st.hull <= 0) { st.hull = 0; onHullDestroyed(); }
}

// Docking di Markas Zeta: kristal BELUM DIAMANKAN -> AMAN + skor.
// Dipanggil tiap frame; hanya bereaksi saat ada kristal yang dibawa atau
// saat syarat menang sudah terpenuhi (untuk memicu layar MENANG).
function checkBaseDocking() {
  var st = G.state;
  var d = Math.hypot(G.ship.x - G.base.x, G.ship.y - G.base.y);
  if (d >= G.base.radius) return;

  // Isi ulang energi pelan saat berlabuh di markas.
  if (st.energy < st.energyMax) st.energy = Math.min(st.energyMax, st.energy + 12 * G.lastDt);

  if (st.crystalsUnsecured > 0) secureCrystals();
  if (G.screen !== "play") return;
  // Menang? Semua planet terpetakan + Inti Bintang sudah diamankan.
  if (st.planetsMappedTotal === 15 && st.starCoreSecured) {
    onWin();
    return;
  }
  // Sektor selesai? 3 planet di sektor aktif terpetakan.
  if (st.planetsMapped === 3) onSectorCleared();
}

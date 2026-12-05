// ============================================================================
// JELAJAH RADAR v4 — radar.js
// PING radar: biaya energi, cooldown, pemetaan planet, pelepasan kristal.
// Sesuai v4-design.md §7.
// ============================================================================
"use strict";

// PING radar: cari planet belum terpetakan dalam radius 500 px dari pesawat.
// Biaya 15 energi, cooldown 1,5 detik. Edge-triggered (satu tap = satu PING).
function ping() {
  var st = G.state;
  var cfg = JR_CONFIG;
  if (G.screen !== "play") return;
  if (st.pingCooldown > 0) return; // masih cooldown — diam saja
  if (st.energy < cfg.PING_COST) {
    showToast("Energi kurang untuk PING!");
    sfxError();
    return;
  }
  st.energy -= cfg.PING_COST;
  st.pingCooldown = cfg.PING_COOLDOWN;
  st.pingsUsed++;
  G.pingWaves.push({ x: G.ship.x, y: G.ship.y, r: 0, maxR: 900, life: 0.9, maxLife: 0.9 });
  G.radarSweepBoost = 1.2; // sapuan minimap berputar lebih cepat sesaat
  sfxPing();

  // Cari planet belum terpetakan terdekat dalam radius deteksi.
  var best = null, bestD = cfg.PING_RADIUS + 1;
  for (var i = 0; i < G.planets.length; i++) {
    var p = G.planets[i];
    if (p.mapped) continue;
    var d = Math.hypot(G.ship.x - p.x, G.ship.y - p.y);
    if (d <= cfg.PING_RADIUS && d < bestD) { best = p; bestD = d; }
  }
  if (best) {
    G.pingDetectArmed = false; // PING ini memetakan: toast deteksi tidak boleh menimpa toast pemetaan
    mapPlanet(best);
  } else {
    // PING ini tidak memetakan: bila gelombangnya menemukan planet (500-900 px),
    // updateRadarSweep akan men-toast "Sinyal baru terdeteksi" sekali (lihat flag di bawah).
    G.pingDetectArmed = true;
    showToast("PING... tidak ada planet dalam jangkauan 500 px");
  }
  checkMedals(); // Ahli Radar (100 PING)
}

// Sapuan radar minimap berputar; gelombang PING mengembang & memudar.
function updateRadarSweep(dt) {
  G.radarAngle += dt * (1.6 + (G.radarSweepBoost || 0) * 2.5);
  if (G.radarSweepBoost > 0) G.radarSweepBoost = Math.max(0, G.radarSweepBoost - dt);
  for (var i = G.pingWaves.length - 1; i >= 0; i--) {
    var w = G.pingWaves[i];
    w.life -= dt;
    w.r += 950 * dt;
    // Gelombang PING menemukan planet (500-900 px): tandai terdeteksi tapi
    // tetap belum dipetakan — inilah target panah penunjuk arah (§3.1).
    for (var j = 0; j < G.planets.length; j++) {
      var p = G.planets[j];
      if (p.mapped || p.detected) continue;
      if (Math.hypot(p.x - w.x, p.y - w.y) <= w.r) {
        p.detected = true;
        // Toast sekali per PING, hanya bila PING itu tidak memetakan planet
        // (deteksi terjadi asinkron ~0,9 dtk setelah ping() kembali).
        if (G.pingDetectArmed) {
          G.pingDetectArmed = false;
          showToast("Sinyal baru terdeteksi — ikuti panah emas!");
        }
      }
    }
    if (w.life <= 0 || w.r > w.maxR) G.pingWaves.splice(i, 1);
  }
}

// Petakan planet: nama muncul, +100 skor, 12 kristal dilepas, misi/medali dicek.
function mapPlanet(planet) {
  var st = G.state;
  planet.mapped = true;
  st.planetsMapped++;
  st.planetsMappedTotal++;
  addScore(JR_CONFIG.PING_MAP_SCORE);
  var mapTime = st.timeElapsed - (G.runStartTime || 0);
  if (st.stats.fastestMapSeconds === null || mapTime < st.stats.fastestMapSeconds) {
    st.stats.fastestMapSeconds = Math.round(mapTime * 10) / 10;
  }
  releaseCrystals(planet);
  sfxMap();

  // Misi s1: petakan 1 planet < 30 detik sejak luncur, tanpa tabrakan.
  if (mapTime < 30 && st.stats.collisions === 0 && !st.missionsDone.includes("s1")) {
    completeMission("s1");
  }
  // Misi s3: petakan 1 planet dengan total <= 2 PING sepanjang run.
  if (st.pingsUsed <= 2 && !st.missionsDone.includes("s3")) {
    completeMission("s3");
  }
  // Medali: Pemindai Pemula / Kartografer.
  if (!st.medals.includes("scanner-pertama")) awardMedal("scanner-pertama");
  if (st.planetsMappedTotal === 15 && !st.medals.includes("kartografer")) awardMedal("kartografer");
  checkMissions();
  // Toast pemetaan DITAMPILKAN TERAKHIR supaya tidak tertimpa toast misi/medali.
  showToast(planet.name + " dipetakan, 12 kristal dilepas");
}

// Lepas 12 kristal tier planet, tersebar melingkar di sekitar planet.
// Planet Sektor 5: 1 dari 12 kristal adalah Inti Bintang (tier starcore).
function releaseCrystals(planet) {
  var tier = planet.tier;
  for (var i = 0; i < JR_CONFIG.CRYSTALS_PER_PLANET; i++) {
    var ang = (i / JR_CONFIG.CRYSTALS_PER_PLANET) * Math.PI * 2 + G.rng() * 0.5;
    var dist = planet.radius + 50 + G.rng() * 170;
    var x = planet.x + Math.cos(ang) * dist;
    var y = planet.y + Math.sin(ang) * dist;
    x = Math.max(40, Math.min(JR_CONFIG.WORLD_W - 40, x));
    y = Math.max(40, Math.min(JR_CONFIG.WORLD_H - 40, y));
    var ct = tier;
    // Inti Bintang: kristal ke-12 planet Sektor 5 (dan Nexa: Relik + Inti).
    if (planet.sector === 5 && i === JR_CONFIG.CRYSTALS_PER_PLANET - 1) ct = "starcore";
    spawnCrystal(x, y, ct);
  }
  planet.crystalsReleased = true;
}

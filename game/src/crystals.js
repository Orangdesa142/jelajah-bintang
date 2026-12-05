// ============================================================================
// JELAJAH RADAR v4 — crystals.js
// Kristal: tersebar -> BELUM DIAMANKAN (dikumpul) -> AMAN (di markas) / HILANG.
// Sesuai v4-design.md §4, §6, §9.
// ============================================================================
"use strict";

// Buat satu kristal tersebar yang melayang pelan (drift 10-20 px/detik).
function spawnCrystal(x, y, tier) {
  var ang = G.rng() * Math.PI * 2;
  var spd = 10 + G.rng() * 10;
  var id = "cr" + (G.crystalSeq = (G.crystalSeq || 0) + 1);
  var c = {
    id: id, x: x, y: y,
    vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
    tier: tier,
    value: JR_TIERS[tier].value,
    status: "scattered",
    spin: G.rng() * Math.PI * 2,
  };
  G.crystals.push(c);
  return c;
}

// Kumpul kristal: masuk status BELUM DIAMANKAN (bisa hilang sebelum diamankan).
function collectCrystal(c) {
  var st = G.state;
  c.status = "unsecured";
  st.crystalsUnsecured++;
  G.unsecuredTiers.push(c.tier);
  if (st.crystalsUnsecured > st.stats.maxUnsecuredCarried) {
    st.stats.maxUnsecuredCarried = st.crystalsUnsecured;
  }
  // Skor kristal dihitung saat DIAMANKAN di markas (§9), bukan saat dikumpul.
  addFloatText(c.x, c.y - 18, "+" + c.value + " " + JR_TIERS[c.tier].name, JR_TIERS[c.tier].color);
  spawnPickupBurst(c.x, c.y, JR_TIERS[c.tier].color);
  sfxCollect();
  // Misi s2 dicek saat docking (butuh 50 sekaligus dibawa pulang).
  checkMissions();
}

// Jatuhkan N kristal BELUM DIAMANKAN sebagai kristal tersebar di sekitar kapal.
// Dipakai saat tabrakan (§6: 25%, min. 1 jika ada) — bisa diambil lagi.
function dropUnsecured(n) {
  var st = G.state;
  if (n <= 0 || st.crystalsUnsecured <= 0) return;
  n = Math.min(n, st.crystalsUnsecured);
  // Jatuhkan kristal termurah dulu (hapus tier bernilai terkecil dari kapal).
  var sorted = G.unsecuredTiers.slice().sort(function (a, b) {
    return JR_TIERS[a].value - JR_TIERS[b].value;
  });
  for (var k = 0; k < n; k++) {
    var dropIdx = G.unsecuredTiers.indexOf(sorted[k]);
    if (dropIdx >= 0) G.unsecuredTiers.splice(dropIdx, 1);
  }
  for (var i = 0; i < n; i++) {
    var ang = G.rng() * Math.PI * 2;
    var dist = 50 + G.rng() * 90;
    var x = G.ship.x + Math.cos(ang) * dist;
    var y = G.ship.y + Math.sin(ang) * dist;
    x = Math.max(40, Math.min(JR_CONFIG.WORLD_W - 40, x));
    y = Math.max(40, Math.min(JR_CONFIG.WORLD_H - 40, y));
    spawnCrystal(x, y, "shard");
  }
  st.crystalsUnsecured -= n;
  st.crystalsLost += n;
  G.sectorStats.crystalsLost += n;
  G.runLosses = (G.runLosses || 0) + n;
  addFloatText(G.ship.x, G.ship.y - 62, "-" + n + " KRISTAL JATUH!", "#ffb14d");
}

// Gerakkan kristal tersebar (drift pelan + pantul tepi sektor).
function updateCrystals(dt) {
  var cfg = JR_CONFIG;
  for (var i = 0; i < G.crystals.length; i++) {
    var c = G.crystals[i];
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.spin += dt * 1.5;
    if (c.x < 20) { c.x = 20; c.vx = Math.abs(c.vx); }
    if (c.x > cfg.WORLD_W - 20) { c.x = cfg.WORLD_W - 20; c.vx = -Math.abs(c.vx); }
    if (c.y < 20) { c.y = 20; c.vy = Math.abs(c.vy); }
    if (c.y > cfg.WORLD_H - 20) { c.y = cfg.WORLD_H - 20; c.vy = -Math.abs(c.vy); }
  }
}

// Partikel pink saat kristal diambil (efek visual saja).
function spawnPickupBurst(x, y, color) {
  for (var i = 0; i < 8; i++) {
    if (G.particles.length > 140) break;
    var ang = (i / 8) * Math.PI * 2 + G.rng() * 0.6;
    G.particles.push({
      x: x, y: y,
      vx: Math.cos(ang) * (40 + G.rng() * 60),
      vy: Math.sin(ang) * (40 + G.rng() * 60),
      life: 0.4, maxLife: 0.4,
      size: 4 + G.rng() * 3,
      color: color,
    });
  }
}

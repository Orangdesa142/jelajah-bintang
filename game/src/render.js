// ============================================================================
// JELAJAH RADAR v4 — render.js
// Gambar SEMUA objek dari file gambar lokal (drawShip/drawPlanet/drawAsteroid/
// drawCrystal/drawRadar/drawHUD/drawBackground/drawBase). Semua gambar latar
// hitam pekat digambar dengan composite 'lighter' sehingga hitamnya menyatu
// dengan luar angkasa. Lingkaran/garis hanya dipakai untuk EFEK (gelombang
// radar, partikel, ring UI) — bukan sebagai visual utama objek.
// Termasuk juga render layar poster: STAR ATLAS, hasil sektor, menang/kalah.
// ============================================================================
"use strict";

var _hudCache = {};

// ---------- Cache gambar terfilter ----------
// ctx.filter per frame mahal (terutama di software rendering / HP low-end):
// varian terfilter di-render SEKALI ke canvas offscreen lalu dipakai ulang.
// Hasil piksel sama dengan filter per frame; tanpa ini FPS anjlok di headless.
var _filterCache = {};
function filteredImage(img, filter) {
  if (!filter) return img;
  if (!img || !img.complete || !img.naturalWidth) return null;
  var key = img.src + "|" + filter;
  var cached = _filterCache[key];
  if (cached) return cached;
  var c = document.createElement("canvas");
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  var c2 = c.getContext("2d");
  c2.filter = filter;
  c2.drawImage(img, 0, 0);
  _filterCache[key] = c;
  return c;
}

// ---------- Gambar util ----------
function drawImageLighter(ctx, img, x, y, w, h, rot, filter) {
  if (!img || !img.complete || !img.naturalWidth) return;
  var src = filteredImage(img, filter);
  if (!src) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  ctx.drawImage(src, -w / 2, -h / 2, w, h);
  ctx.restore();
}

// Gambar dipotong lingkaran (source-over): untuk planet/markas yang GELAP —
// composite 'lighter' membuat objek gelap hilang di atas nebula terang.
function drawImageClipped(ctx, img, x, y, size, clipR, filter) {
  if (!img || !img.complete || !img.naturalWidth) return;
  var src = filteredImage(img, filter);
  if (!src) return;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, clipR, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(src, x - size / 2, y - size / 2, size, size);
  ctx.restore();
}

// ---------- Latar ----------
function drawBackground(ctx, cam) {
  var bg = G.images.starfield;
  ctx.fillStyle = "#0a0618";
  ctx.fillRect(0, 0, JR_CONFIG.VIEW_W, JR_CONFIG.VIEW_H);
  if (bg && bg.complete && bg.naturalWidth) {
    // Satu lapis ubin nebula, parallax 0,3x kamera (dua lapis menimbulkan
    // garis sambungan ubin yang terlihat).
    var W = JR_CONFIG.VIEW_W, H = JR_CONFIG.VIEW_H;
    var tw = 1024, th = 1024;
    var par = 0.3;
    // Ubin cermin (flip selang-seling): tepi ubin bertemu cerminannya sendiri
    // sehingga tidak ada garis sambungan yang terlihat (gambar tidak seamless).
    var offX = ((cam.x * par) % tw + tw) % tw;
    var offY = ((cam.y * par) % th + th) % th;
    var ix0 = Math.floor((cam.x * par) / tw);
    var iy0 = Math.floor((cam.y * par) / th);
    for (var kx = -1; kx * tw < W + tw; kx++) {
      for (var ky = -1; ky * th < H + th; ky++) {
        var tx = kx * tw - offX;
        var ty = ky * th - offY;
        var fx = (((ix0 + kx) % 2) + 2) % 2 === 1;
        var fy = (((iy0 + ky) % 2) + 2) % 2 === 1;
        ctx.save();
        ctx.translate(tx + tw / 2, ty + th / 2);
        ctx.scale(fx ? -1 : 1, fy ? -1 : 1);
        ctx.drawImage(bg, -tw / 2, -th / 2, tw, th);
        ctx.restore();
      }
    }
  }
  // Batas sektor: garis neon tipis supaya tepi dunia terlihat.
  ctx.save();
  ctx.strokeStyle = "rgba(120,220,255,0.35)";
  ctx.lineWidth = 3;
  ctx.strokeRect(-cam.x, -cam.y, JR_CONFIG.WORLD_W, JR_CONFIG.WORLD_H);
  ctx.restore();
}

// ---------- Markas Zeta ----------
function drawBase(ctx, cam) {
  var b = G.base;
  var x = b.x - cam.x, y = b.y - cam.y;
  // Stasiun digambar dari gambar planet biru (aquaria) + ring emas.
  drawImageClipped(ctx, G.images.aquaria, x, y, b.radius * 3.4, b.radius * 0.92, null);
  ctx.save();
  ctx.strokeStyle = "#ffd24d";
  ctx.lineWidth = 4;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.arc(x, y, b.radius + 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,210,77,0.35)";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(x, y, b.radius + 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  drawLabel(ctx, "MARKAS ZETA", x, y - b.radius - 26, "#ffd24d", 15);
}

// ---------- Planet ----------
function drawPlanet(ctx, cam, p) {
  var x = p.x - cam.x, y = p.y - cam.y;
  if (x < -160 || x > JR_CONFIG.VIEW_W + 160 || y < -160 || y > JR_CONFIG.VIEW_H + 160) return;
  // Gambar planet: bola menempati ~55% lebar frame, jadi gambar ~3,6x radius.
  // Dipotong lingkaran + source-over supaya planet gelap tetap terlihat
  // di atas nebula terang (composite 'lighter' menghilangkannya).
  var size = p.radius * 3.6;
  var filter = null;
  if (!p.mapped) filter = "grayscale(0.65) brightness(0.6)";
  else if (p.hue) filter = "hue-rotate(" + p.hue + "deg) saturate(1.15)";
  drawImageClipped(ctx, G.images[p.img], x, y, size, p.radius * 0.98, filter);
  if (p.mapped) {
    drawLabel(ctx, p.name, x, y - p.radius - 14, p.color, 16);
    // Ring tipis penanda planet sudah dipetakan.
    ctx.save();
    ctx.strokeStyle = p.color;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, p.radius + 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else {
    drawLabel(ctx, "???", x, y - p.radius - 14, "#9aa3ad", 16);
  }
}

// ---------- Asteroid ----------
function drawAsteroid(ctx, cam, a) {
  var x = a.x - cam.x, y = a.y - cam.y;
  if (x < -120 || x > JR_CONFIG.VIEW_W + 120 || y < -120 || y > JR_CONFIG.VIEW_H + 120) return;
  var size = a.radius * 2.5;
  var filter = a.kind === "brown" ? "sepia(0.55) hue-rotate(-15deg) brightness(0.95)" : null;
  drawImageLighter(ctx, G.images.asteroid, x, y, size, size, a.rot, filter);
}

// Puing satelit tajam (S3): asteroid kecil yang berputar cepat.
function drawDebris(ctx, cam, d) {
  var x = d.x - cam.x, y = d.y - cam.y;
  if (x < -80 || x > JR_CONFIG.VIEW_W + 80 || y < -80 || y > JR_CONFIG.VIEW_H + 80) return;
  drawImageLighter(ctx, G.images.asteroid, x, y, 34, 34, d.rot, "hue-rotate(200deg) brightness(1.2)");
}

// ---------- Kristal ----------
function drawCrystal(ctx, cam, c) {
  var x = c.x - cam.x, y = c.y - cam.y;
  if (x < -60 || x > JR_CONFIG.VIEW_W + 60 || y < -60 || y > JR_CONFIG.VIEW_H + 60) return;
  var isCore = c.tier === "starcore";
  var size = isCore ? 52 : 34;
  var pulse = 1 + Math.sin(c.spin * 2) * 0.12;
  drawImageLighter(ctx, G.images.crystal, x, y, size * pulse, size * pulse, c.spin * 0.4,
    isCore ? "hue-rotate(300deg) brightness(1.3)" : null);
  if (isCore) drawLabel(ctx, "INTI BINTANG", x, y - 32, "#ff5df2", 12);
}

// ---------- Tabung energi ----------
function drawEnergyCell(ctx, cam, cell) {
  var x = cell.x - cam.x, y = cell.y - cam.y;
  if (x < -60 || x > JR_CONFIG.VIEW_W + 60 || y < -60 || y > JR_CONFIG.VIEW_H + 60) return;
  var bob = Math.sin(cell.bob + G.now * 2) * 4;
  drawImageLighter(ctx, G.images.crystal, x, y + bob, 40, 40, 0, "hue-rotate(130deg) brightness(1.2)");
  drawLabel(ctx, "BBM +30", x, y + bob - 26, "#4dd2ff", 12);
}

// ---------- Pesawat ----------
function drawShip(ctx, cam) {
  var ship = G.ship;
  var x = ship.x - cam.x, y = ship.y - cam.y;
  // Kedip saat invulnerable setelah tabrakan.
  if (ship.invuln > 0 && Math.floor(G.now * 12) % 2 === 0) return;
  // Api thruster: cahaya biru di belakang pesawat (efek, bukan bentuk kapal).
  if (ship.thrusting) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var bx = x - Math.sin(ship.angle) * 30;
    var by = y + Math.cos(ship.angle) * 30;
    var g = ctx.createRadialGradient(bx, by, 2, bx, by, ship.boosting ? 34 : 24);
    g.addColorStop(0, ship.boosting ? "rgba(127,212,255,0.9)" : "rgba(77,166,255,0.85)");
    g.addColorStop(1, "rgba(77,166,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, ship.boosting ? 34 : 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Gambar pesawat asli (ship.jpg, hidung menghadap atas) diputar ke arah terbang.
  drawImageLighter(ctx, G.images.ship, x, y, 58, 58, ship.angle, null);
}

// ---------- Efek: gelombang PING, partikel, teks mengambang, badai ----------
function drawEffects(ctx, cam) {
  var i;
  // Gelombang PING hijau neon.
  for (i = 0; i < G.pingWaves.length; i++) {
    var w = G.pingWaves[i];
    var a = Math.max(0, w.life / w.maxLife);
    ctx.save();
    ctx.strokeStyle = "rgba(57,255,136," + (0.9 * a) + ")";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(w.x - cam.x, w.y - cam.y, w.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(57,255,136," + (0.35 * a) + ")";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(w.x - cam.x, w.y - cam.y, w.r * 0.92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  // Zona badai radiasi (S4): lingkaran ungu berkedip.
  for (i = 0; i < G.storms.length; i++) {
    var s = G.storms[i];
    var pulse = 0.10 + 0.08 * Math.sin(s.phase);
    ctx.save();
    ctx.fillStyle = "rgba(176,107,255," + pulse + ")";
    ctx.beginPath();
    ctx.arc(s.x - cam.x, s.y - cam.y, s.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(200,140,255,0.5)";
    ctx.setLineDash([12, 10]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x - cam.x, s.y - cam.y, s.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    drawLabel(ctx, "BADAI RADIASI", s.x - cam.x, s.y - cam.y - s.radius - 10, "#c08cff", 13);
  }
  // Partikel (cahaya kecil).
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (i = 0; i < G.particles.length; i++) {
    var pt = G.particles[i];
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x - cam.x, pt.y - cam.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Teks mengambang (TABRAKAN -12, +10, DIAMANKAN +N, ...).
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "bold 17px system-ui, sans-serif";
  for (i = 0; i < G.floatTexts.length; i++) {
    var ft = G.floatTexts[i];
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x - cam.x, ft.y - cam.y - (1 - ft.life / ft.maxLife) * 40);
  }
  ctx.restore();
}

function drawLabel(ctx, text, x, y, color, size) {
  ctx.save();
  ctx.font = "bold " + size + "px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(5,5,20,0.65)";
  var w = ctx.measureText(text).width + 12;
  ctx.fillRect(x - w / 2, y - size - 2, w, size + 8);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y + 2);
  ctx.restore();
}

// ---------- Radar minimap (canvas kecil kiri atas) ----------
function drawRadar() {
  var cv = G.radarCanvas;
  if (!cv) return;
  var ctx = cv.getContext("2d");
  var S = cv.width;
  var cx = S / 2, cy = S / 2, R = S / 2 - 4;
  ctx.clearRect(0, 0, S, S);
  // Latar radar gelap.
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = "rgba(4,20,10,0.85)";
  ctx.fillRect(0, 0, S, S);
  // Grid lingkaran.
  ctx.strokeStyle = "rgba(57,255,136,0.18)";
  ctx.lineWidth = 1;
  [0.33, 0.66, 1].forEach(function (f) {
    ctx.beginPath(); ctx.arc(cx, cy, R * f, 0, Math.PI * 2); ctx.stroke();
  });
  var sx = S / JR_CONFIG.WORLD_W, sy = S / JR_CONFIG.WORLD_H;
  var px = function (x) { return x * sx; };
  var py = function (y) { return y * sy; };
  // Markas (emas).
  ctx.fillStyle = "#ffd24d";
  ctx.beginPath(); ctx.arc(px(G.base.x), py(G.base.y), 5, 0, Math.PI * 2); ctx.fill();
  // Planet: abu-abu "???" / merah besar bila sudah dipetakan.
  G.planets.forEach(function (p) {
    ctx.fillStyle = p.mapped ? "#ff4d4d" : "#9aa3ad";
    ctx.beginPath(); ctx.arc(px(p.x), py(p.y), p.mapped ? 5 : 3.5, 0, Math.PI * 2); ctx.fill();
  });
  // Kristal tersebar (pink kecil).
  ctx.fillStyle = "#ff5df2";
  G.crystals.forEach(function (c) {
    ctx.fillRect(px(c.x) - 1.5, py(c.y) - 1.5, 3, 3);
  });
  // Asteroid (abu-abu kecil).
  ctx.fillStyle = "#8a8f98";
  G.asteroids.forEach(function (a) {
    ctx.fillRect(px(a.x) - 1, py(a.y) - 1, 2, 2);
  });
  // Tabung energi (hijau).
  ctx.fillStyle = "#4dd2ff";
  G.energyCells.forEach(function (c) {
    ctx.beginPath(); ctx.arc(px(c.x), py(c.y), 3, 0, Math.PI * 2); ctx.fill();
  });
  // Sapuan radar berputar (hijau neon).
  var sa = G.radarAngle;
  ctx.save();
  ctx.strokeStyle = "rgba(57,255,136,0.9)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(sa) * R, cy + Math.sin(sa) * R);
  ctx.stroke();
  ctx.fillStyle = "rgba(57,255,136,0.12)";
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, R, sa - 0.5, sa);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Pesawat (putih, di tengah blip).
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(px(G.ship.x), py(G.ship.y), 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(px(G.ship.x), py(G.ship.y), 6.5, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  // Bingkai luar.
  ctx.strokeStyle = "#39ff88";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
}

// ---------- HUD (DOM) ----------
function drawHUD() {
  var st = G.state;
  setText("hud-hull-fill", null);
  var hullFill = document.getElementById("hud-hull-fill");
  var enFill = document.getElementById("hud-energy-fill");
  if (hullFill) {
    hullFill.style.width = st.hull + "%";
    hullFill.style.background = st.hull > 50 ? "#39ff88" : st.hull > 25 ? "#ffb14d" : "#ff5d5d";
  }
  if (enFill) enFill.style.width = st.energy + "%";
  setText("hud-hull-num", Math.ceil(st.hull) + "%");
  setText("hud-energy-num", Math.ceil(st.energy) + "%");
  setText("hud-crystal-safe", "AMAN: " + st.crystalsSafe);
  setText("hud-crystal-unsec", "BELUM: " + st.crystalsUnsecured);
  setText("hud-planet", "PLANET " + st.planetsMapped + "/3");
  setText("hud-sector", "SEKTOR " + String(st.sector).padStart(2, "0"));
  setText("hud-score", "SKOR " + st.score.toLocaleString("id-ID"));
  setText("hud-sector-name", G.sectorDef ? G.sectorDef.name + " — " + G.sectorDef.theme : "");
  // Banner BELUM DIAMANKAN (§6): kentara, berkedip bila >= 20.
  var banner = document.getElementById("unsecured-banner");
  if (banner) {
    if (st.crystalsUnsecured > 0) {
      banner.style.display = "block";
      banner.textContent = "BELUM DIAMANKAN: " + st.crystalsUnsecured + " — Pulang ke Zeta untuk simpan!";
      banner.classList.toggle("urgent", st.crystalsUnsecured >= 20);
    } else {
      banner.style.display = "none";
    }
  }
  // Tombol PING: tampilkan cooldown.
  var pingBtn = document.getElementById("btn-ping");
  if (pingBtn) {
    pingBtn.classList.toggle("cooling", st.pingCooldown > 0);
    var lbl = pingBtn.querySelector(".ping-label");
    if (lbl) lbl.textContent = st.pingCooldown > 0 ? "PING " + st.pingCooldown.toFixed(1) + "s" : "PING (15 ⚡)";
  }
  // Toast.
  var toast = document.getElementById("toast");
  if (toast) {
    if (G.toastUntil > G.now) {
      toast.style.display = "block";
      if (toast.textContent !== G.toastText) toast.textContent = G.toastText;
    } else {
      toast.style.display = "none";
    }
  }
}

function setText(id, text) {
  if (text === null) return;
  if (_hudCache[id] === text) return;
  _hudCache[id] = text;
  var el = document.getElementById(id);
  if (el) el.textContent = text;
}

// ---------- Layar poster: STAR ATLAS ----------
function renderAtlas() {
  var grid = document.getElementById("atlas-grid");
  if (!grid) return;
  var html = "";
  JR_SECTORS.forEach(function (sec) {
    sec.planets.forEach(function (p) {
      var mapped = G.mappedPlanets[p.id] === true;
      var img = JR_PLANET_IMG[p.img];
      html += '<div class="atlas-card' + (mapped ? " mapped" : "") + '">' +
        '<img src="' + img + '" alt="' + p.name + '">' +
        '<div class="atlas-name">' + (mapped ? p.name : "???") + "</div>" +
        '<div class="atlas-meta">Sektor ' + sec.n + " · " + sec.name + "</div>" +
        '<div class="atlas-meta">' + JR_TIERS[p.tier].name + " · " + JR_TIERS[p.tier].value + " poin</div>" +
        '<div class="atlas-meta hazard">' + sec.hazard + "</div>" +
        "</div>";
    });
  });
  grid.innerHTML = html;

  // Daftar misi + medali.
  var mEl = document.getElementById("atlas-missions");
  if (mEl) {
    mEl.innerHTML = JR_MISSIONS.map(function (m) {
      var done = G.state.missionsDone.includes(m.id);
      return '<div class="atlas-row' + (done ? " done" : "") + '"><span class="check">' + (done ? "✓" : "○") + "</span><b>" + m.name + "</b> — " + m.desc + "</div>";
    }).join("");
  }
  var mdEl = document.getElementById("atlas-medals");
  if (mdEl) {
    mdEl.innerHTML = JR_MEDALS.map(function (m) {
      var got = G.state.medals.includes(m.id);
      return '<div class="medal' + (got ? " got" : "") + '" title="' + m.desc + '">🏅 ' + m.name + "</div>";
    }).join("");
  }
  var st = G.state;
  setText("atlas-progress", "Planet terpetakan: " + st.planetsMappedTotal + "/15 · Kristal aman: " + st.crystalsSafe + " · Skor: " + st.score.toLocaleString("id-ID"));
}

// Strip 15 planet di layar judul (poster, selalu berwarna supaya padat & terang).
function buildTitleStrip() {
  var el = document.getElementById("title-planets");
  if (!el) return;
  var html = "";
  JR_SECTORS.forEach(function (sec) {
    sec.planets.forEach(function (p) {
      html += '<div class="title-planet"><img src="' + JR_PLANET_IMG[p.img] + '" alt="' + p.name + '"><span>' + p.name + "</span></div>";
    });
  });
  el.innerHTML = html;
}

// ---------- Layar hasil sektor ----------
function renderMissionResults() {
  var st = G.state;
  setText("result-title", "SEKTOR " + st.sector + " SELESAI");
  setText("result-body",
    "Planet dipetakan: " + st.planetsMapped + "/3\n" +
    "Kristal diamankan: " + G.lastSecuredCount + " (+" + G.lastSecuredScore + " skor)\n" +
    "Kristal hilang di sektor ini: " + G.sectorStats.crystalsLost + "\n" +
    "Tabrakan: " + G.sectorStats.collisions + "\n" +
    "Waktu: " + fmtTime(st.timeElapsed) + "\n" +
    "Medali: " + st.medals.length + "/12 · Skor total: " + st.score.toLocaleString("id-ID"));
  var nextBtn = document.getElementById("btn-next-sector");
  if (nextBtn) nextBtn.textContent = st.sector < 5 ? "LANJUT KE SEKTOR " + (st.sector + 1) : "KEMBALI KE MARKAS";
}

// ---------- Layar MENANG / KALAH ----------
function renderWinScreen() {
  var st = G.state;
  setText("win-stats",
    "15/15 planet terpetakan · Inti Bintang diamankan\n" +
    "Kristal aman: " + st.crystalsSafe + " · Kristal hilang: " + st.crystalsLost + "\n" +
    "Waktu: " + fmtTime(st.timeElapsed) + " · PING dipakai: " + st.pingsUsed + "\n" +
    "Tabrakan: " + st.stats.collisions + " · Asteroid dihindari: " + st.stats.asteroidsDodged + "\n" +
    "Medali: " + st.medals.length + "/12 · SKOR AKHIR: " + st.score.toLocaleString("id-ID"));
  var mdEl = document.getElementById("win-medals");
  if (mdEl) {
    mdEl.innerHTML = JR_MEDALS.filter(function (m) { return st.medals.includes(m.id); })
      .map(function (m) { return '<div class="medal got">🏅 ' + m.name + "</div>"; }).join("") || "Belum ada medali.";
  }
}

function renderLoseScreen(kind) {
  var st = G.state;
  var title = kind === "hull" ? "LAMBUNG HANCUR" : "ENERGI HABIS — TERDAMPAR";
  setText("lose-title", title);
  setText("lose-body",
    "Kristal BELUM DIAMANKAN yang hilang: " + (G.lastLostCount + (G.runLosses || 0)) + "\n" +
    "Kristal AMAN tersimpan: " + st.crystalsSafe + " (tidak hilang)\n" +
    "Skor tersimpan: " + st.score.toLocaleString("id-ID") + " · Sektor " + st.sector +
    " & planet terpetakan TETAP.");
  var towBtn = document.getElementById("btn-tow");
  if (towBtn) towBtn.style.display = kind === "energy" ? "inline-block" : "none";
}

function fmtTime(sec) {
  var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
}

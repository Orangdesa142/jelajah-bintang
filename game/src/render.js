// Jelajah Bintang — semua gambar canvas ada di sini.
// Satu file menggambar: judul, markas, planet, terbang, atlas,
// hasil misi, menang, HUD, panel, kontrol sentuh, dan bone rig astronot.

import { VIEW_W, VIEW_H, PLANETS, ROCK_TIERS, MEDALS } from './config.js';
import { BASE_BUILDINGS } from './world.js';
import { FLIGHT_DIST_PX } from './flight.js';

// ---------- muat gambar (gagal dimuat = dilewati, game tidak crash) ----------
const imageCache = new Map();

export function loadImage(path) {
  if (imageCache.has(path)) return imageCache.get(path);
  const img = new Image();
  img.src = path;
  imageCache.set(path, img);
  return img;
}

function ready(img) {
  return img && img.complete && img.naturalWidth > 0;
}

function drawImg(ctx, path, x, y, w, h) {
  const img = loadImage(path);
  if (ready(img)) ctx.drawImage(img, x, y, w, h);
  return ready(img);
}

function drawImgCover(ctx, path, x, y, w, h) {
  const img = loadImage(path);
  if (!ready(img)) return false;
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * s;
  const dh = img.naturalHeight * s;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  return true;
}

// ---------- util gambar ----------
export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.fillStyle = color || '#1f2937';
  ctx.font = `${weight || '700'} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function panelCard(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10, 16, 40, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff8e7';
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 4;
  rr(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.stroke();
}

// Tombol chunky; mendaftarkan diri ke view.buttons untuk hit-test klik.
function btn(ctx, view, id, x, y, w, h, label, opts) {
  const o = opts || {};
  const hover = view.hover && view.hover.x >= x && view.hover.x <= x + w && view.hover.y >= y && view.hover.y <= y + h;
  ctx.fillStyle = o.disabled ? '#9aa5b1' : (hover ? o.hoverColor || '#ffd97a' : o.color || '#f2c14e');
  ctx.strokeStyle = '#7c4a03';
  ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, o.size || 20, o.textColor || '#3a2503', 'center', '800');
  view.buttons.push({ id, x, y, w, h, disabled: !!o.disabled });
}

function bar(ctx, x, y, w, h, frac, color, blink) {
  ctx.fillStyle = '#1f2937';
  rr(ctx, x, y, w, h, h / 2);
  ctx.fill();
  const f = Math.max(0, Math.min(1, frac));
  if (f > 0) {
    const flash = blink && Math.floor(performance.now() / 280) % 2 === 0;
    ctx.fillStyle = flash ? '#ff2d2d' : color;
    rr(ctx, x + 2, y + 2, (w - 4) * f, h - 4, (h - 4) / 2);
    ctx.fill();
  }
}

// ---------- bone rig astronot (10 segmen) ----------
const SEG = {
  head: 'assets/astro/head.png',
  torso: 'assets/astro/torso.png',
  armUL: 'assets/astro/arm-upper-l.png',
  armLL: 'assets/astro/arm-lower-l.png',
  armUR: 'assets/astro/arm-upper-r.png',
  armLR: 'assets/astro/arm-lower-r.png',
  legUL: 'assets/astro/leg-upper-l.png',
  legLL: 'assets/astro/leg-lower-l.png',
  legUR: 'assets/astro/leg-upper-r.png',
  legLR: 'assets/astro/leg-lower-r.png',
};

function segImg(ctx, path, x, y, w, h, angle, flip) {
  const img = loadImage(path);
  ctx.save();
  ctx.translate(x, y);
  if (angle) ctx.rotate(angle);
  if (flip) ctx.scale(-1, 1);
  if (ready(img)) ctx.drawImage(img, -w / 2, -h / 2, w, h);
  else {
    ctx.fillStyle = '#dbeafe';
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 2;
    rr(ctx, -w / 2, -h / 2, w, h, 6);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

// opts: {t (waktu detik), moving, swing (sudut beliung, radian|null),
//        facing (1 kanan / -1 kiri), scale}
export function drawAstronaut(ctx, x, y, opts) {
  const o = opts || {};
  const t = o.t || 0;
  const s = o.scale || 1;
  const facing = o.facing || 1;
  const walking = !!o.moving;
  // Siklus jalan 4 pose / 1 detik; idle: napas 3,5 detik + kedip visor.
  const phase = (t % 1) * Math.PI * 2;
  const legSwing = walking ? Math.sin(phase) * 0.55 : 0;
  const legSwing2 = walking ? Math.sin(phase + Math.PI) * 0.55 : 0;
  const armSwing = walking ? Math.sin(phase + Math.PI) * 0.45 : Math.sin(t * (Math.PI * 2 / 3.5)) * 0.06;
  const armSwing2 = walking ? Math.sin(phase) * 0.45 : -Math.sin(t * (Math.PI * 2 / 3.5)) * 0.06;
  const breathe = 1 + Math.sin(t * (Math.PI * 2 / 3.5)) * 0.02;
  const blink = (t % 3.5) < 0.12; // kedip visor singkat tiap ~3,5 detik
  const swing = (o.swing !== undefined && o.swing !== null) ? o.swing : null;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * s, s);
  // Bayangan lembut di bawah kaki.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 46, 30, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  const hipY = 8;
  // Kaki belakang (kiri).
  segImg(ctx, SEG.legUL, -8, hipY + 12, 16, 26, legSwing2 * 0.7);
  segImg(ctx, SEG.legLL, -8 + Math.sin(legSwing2) * 8, hipY + 34, 14, 24, legSwing2 * 0.5);
  // Lengan belakang.
  const armBack = swing !== null ? swing * 0.4 : armSwing2;
  segImg(ctx, SEG.armUL, -16, -8, 14, 24, armBack);
  segImg(ctx, SEG.armLL, -16 + Math.sin(armBack) * 10, 10, 12, 22, armBack * 0.8);
  // Badan + ransel.
  ctx.save();
  ctx.scale(1, breathe);
  segImg(ctx, SEG.torso, 0, -6, 44, 46, 0);
  ctx.restore();
  // Kepala + visor (kedip = garis gelap menutup visor sebentar).
  segImg(ctx, SEG.head, 2, -42, 34, 34, 0);
  if (blink) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(2, -46, 22, 4);
  } else {
    ctx.fillStyle = 'rgba(125, 211, 252, 0.85)';
    ctx.beginPath();
    ctx.ellipse(10, -42, 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Lengan depan (membawa beliung saat menambang).
  const armFront = swing !== null ? swing : armSwing;
  segImg(ctx, SEG.armUR, 16, -8, 14, 24, armFront);
  segImg(ctx, SEG.armLR, 16 + Math.sin(armFront) * 10, 10, 12, 22, armFront * 0.8);
  if (swing !== null) {
    // Beliung sederhana di tangan depan.
    const hx = 16 + Math.sin(armFront) * 16;
    const hy = 22;
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(hx, hy - 14);
    ctx.lineTo(hx, hy + 14);
    ctx.stroke();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(hx - 12, hy - 12);
    ctx.quadraticCurveTo(hx, hy - 20, hx + 12, hy - 12);
    ctx.stroke();
  }
  // Kaki depan (kanan).
  segImg(ctx, SEG.legUR, 8, hipY + 12, 16, 26, legSwing * 0.7);
  segImg(ctx, SEG.legLR, 8 + Math.sin(legSwing) * 8, hipY + 34, 14, 24, legSwing * 0.5);
  ctx.restore();
}

// ---------- partikel ----------
export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---------- layar judul ----------
export function drawTitle(ctx, view) {
  const st = view.state;
  if (!drawImgCover(ctx, 'assets/bg-space.jpg', 0, 0, VIEW_W, VIEW_H)) {
    ctx.fillStyle = '#1b1440';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  // Bintang-bintang kecil.
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 70; i++) {
    const sx = (i * 173) % VIEW_W;
    const sy = (i * 97) % 300;
    ctx.globalAlpha = 0.4 + ((i * 37) % 60) / 100;
    ctx.fillRect(sx, sy, 3, 3);
  }
  ctx.globalAlpha = 1;
  text(ctx, 'JELAJAH BINTANG', VIEW_W / 2, 150, 64, '#ffffff', 'center', '900');
  text(ctx, 'RPG Eksplorasi Antariksa · Markas Zeta, Sektor Zeta-9', VIEW_W / 2, 205, 22, '#fde68a', 'center');
  // Mekanik khas — besar dan jelas.
  ctx.fillStyle = 'rgba(245, 158, 11, 0.92)';
  rr(ctx, VIEW_W / 2 - 430, 240, 860, 56, 14);
  ctx.fill();
  text(ctx, '⚠ Kristal BELUM DIAMANKAN — pulanglah sebelum hilang!', VIEW_W / 2, 269, 24, '#451a03', 'center', '800');
  drawAstronaut(ctx, VIEW_W / 2 - 260, 430, { t: view.time, moving: false, scale: 1.6 });
  drawImg(ctx, 'assets/rocket.png', VIEW_W / 2 + 150, 330, 150, 150);
  text(ctx, 'Pindai planet · Terbang · Tambang kristal · Pulang & amankan', VIEW_W / 2, 520, 20, '#e0e7ff', 'center');
  view.buttons.length = 0;
  btn(ctx, view, 'start', VIEW_W / 2 - 300, 560, 180, 56, '▶ MULAI');
  btn(ctx, view, 'atlas', VIEW_W / 2 - 90, 560, 180, 56, '★ STAR ATLAS', { color: '#38bdf8' });
  btn(ctx, view, 'howto', VIEW_W / 2 + 120, 560, 180, 56, '? CARA MAIN', { color: '#4ade80' });
  if (st.credits > 100 || st.discovered.length > 2 || st.stats.mined > 0) {
    text(ctx, 'Lanjutan tersimpan — tekan MULAI untuk melanjutkan', VIEW_W / 2, 640, 16, '#c7d2fe', 'center');
  }
}

// ---------- markas ----------
export function drawBase(ctx, view) {
  const st = view.state;
  const p = view.player;
  if (!drawImgCover(ctx, 'assets/bg-base.jpg', 0, 0, VIEW_W, VIEW_H)) {
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  // Bangunan: papan nama + warna khas + ikon.
  const icons = { radar: '📡', pad: '🚀', market: '🛒', workshop: '🔧' };
  for (const b of BASE_BUILDINGS) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 4;
    rr(ctx, b.x - 95, b.y - 62, 190, 124, 16);
    ctx.fill();
    ctx.stroke();
    text(ctx, icons[b.id] || '◆', b.x, b.y - 28, 34, '#1f2937', 'center');
    text(ctx, b.short, b.x, b.y + 8, 20, '#1f2937', 'center', '800');
    text(ctx, b.desc, b.x, b.y + 34, 13, '#475569', 'center');
  }
  // Landasan: roket parkir.
  drawImg(ctx, 'assets/rocket.png', 640 - 34, 250 - 95, 68, 80);
  // NPC astronot lain biar markas terasa ramai.
  drawAstronaut(ctx, 420, 470, { t: view.time + 1.3, moving: false, scale: 0.9, facing: -1 });
  drawAstronaut(ctx, 880, 480, { t: view.time + 2.1, moving: true, scale: 0.9, facing: 1 });
  drawAstronaut(ctx, 240, 560, { t: view.time + 0.6, moving: false, scale: 0.85 });
  // Kristal hiasan di sekitar markas.
  drawImg(ctx, 'assets/crystal-quartz.png', 120, 560, 44, 52);
  drawImg(ctx, 'assets/crystal-rare.png', 1130, 570, 44, 52);
  drawParticles(ctx, view.particles);
  // Pemain.
  drawAstronaut(ctx, p.x, p.y, { t: view.time, moving: p.moving, facing: p.facing, scale: 1 });
  // Petunjuk bangunan terdekat.
  if (view.nearBuilding) {
    const b = view.nearBuilding;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    rr(ctx, b.x - 130, b.y - 108, 260, 30, 10);
    ctx.fill();
    text(ctx, `Tekan E / ketuk: ${b.name}`, b.x, b.y - 92, 16, '#fde68a', 'center', '700');
  }
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  rr(ctx, VIEW_W / 2 - 270, 112, 540, 34, 12);
  ctx.fill();
  text(ctx, 'MARKAS ZETA — dekati bangunan lalu tekan E', VIEW_W / 2, 128, 17, '#fde68a', 'center', '800');
}

// ---------- planet ----------
export function drawPlanet(ctx, view) {
  const w = view.world;
  const st = view.state;
  const p = view.player;
  const planet = w.planet;
  if (!drawImgCover(ctx, `assets/${planet.bg}`, 0, 0, VIEW_W, VIEW_H)) {
    ctx.fillStyle = planet.color;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  // Peringatan hazard.
  if (w.hazardWarn > 0) {
    const blink = Math.floor(view.time * 4) % 2 === 0;
    if (blink) {
      ctx.fillStyle = 'rgba(220, 38, 38, 0.85)';
      rr(ctx, VIEW_W / 2 - 260, 60, 520, 44, 12);
      ctx.fill();
      text(ctx, `⚠ ${planet.hazardName} DATANG!`, VIEW_W / 2, 83, 22, '#ffffff', 'center', '800');
    }
  }
  if (w.hazardActive > 0) {
    ctx.fillStyle = 'rgba(220, 38, 38, 0.18)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  // Zona landasan pulang.
  ctx.fillStyle = 'rgba(242, 193, 78, 0.9)';
  ctx.strokeStyle = '#7c4a03';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(w.pad.x, w.pad.y, 70, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  text(ctx, '🛬 LANDASAN PULANG (E)', w.pad.x, w.pad.y - 30, 15, '#451a03', 'center', '800');
  // Batu-batu kristal.
  for (const r of w.rocks) {
    if (r.mined) continue;
    const tier = ROCK_TIERS[r.tier];
    const bob = Math.sin(view.time * 2 + r.wobble) * 3;
    const glow = 0.5 + Math.sin(view.time * 3 + r.wobble) * 0.25;
    ctx.globalAlpha = glow * 0.5;
    ctx.fillStyle = tier.glow;
    ctx.beginPath();
    ctx.arc(r.x, r.y + bob, r.size * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    const ok = drawImg(ctx, `assets/${tier.img}`, r.x - r.size / 2, r.y - r.size / 2 + bob, r.size, r.size);
    if (!ok) {
      ctx.fillStyle = tier.color;
      ctx.beginPath();
      ctx.moveTo(r.x, r.y - r.size / 2 + bob);
      ctx.lineTo(r.x + r.size / 2, r.y + bob);
      ctx.lineTo(r.x, r.y + r.size / 2 + bob);
      ctx.lineTo(r.x - r.size / 2, r.y + bob);
      ctx.closePath();
      ctx.fill();
    }
    text(ctx, tier.name, r.x, r.y + r.size / 2 + 14 + bob, 12, '#ffffff', 'center', '700');
  }
  drawParticles(ctx, view.particles);
  // Pemain + progres menambang.
  const mining = view.miner && view.miner.target;
  drawAstronaut(ctx, p.x, p.y, {
    t: view.time,
    moving: p.moving,
    facing: p.facing,
    swing: mining ? view.swingAngle : null,
    scale: 1,
  });
  if (mining) {
    const r = view.miner.target;
    bar(ctx, r.x - 40, r.y - r.size / 2 - 22, 80, 12, view.miner.progress, '#f2c14e');
    text(ctx, 'Menambang… tahan E', r.x, r.y - r.size / 2 - 34, 13, '#ffffff', 'center', '700');
  } else if (view.nearRock) {
    text(ctx, 'Tahan E untuk menambang', p.x, p.y - 70, 15, '#ffffff', 'center', '800');
  }
  ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
  rr(ctx, VIEW_W / 2 - 260, 112, 520, 34, 12);
  ctx.fill();
  text(ctx, `${planet.name} — ${planet.theme} · Hazard: ${planet.hazard}`, VIEW_W / 2, 128, 17, '#ffffff', 'center', '800');
}

// ---------- terbang ----------
export function drawFlight(ctx, view) {
  const f = view.flight;
  const st = view.state;
  if (!drawImgCover(ctx, 'assets/bg-space.jpg', 0, 0, VIEW_W, VIEW_H)) {
    ctx.fillStyle = '#1b1440';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  ctx.save();
  if (f.shake > 0) {
    ctx.translate((Math.random() - 0.5) * f.shake * 24, (Math.random() - 0.5) * f.shake * 24);
  }
  // Bintang latar.
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 60; i++) {
    const sx = ((i * 211 + f.x * 0.2) % VIEW_W + VIEW_W) % VIEW_W;
    const sy = (i * 131) % VIEW_H;
    ctx.globalAlpha = 0.5;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Kamera mengikuti roket supaya kapal selalu terlihat di layar
  // (tanpa ini roket terbang keluar dari tepi kanan dan hilang).
  const camX = Math.max(0, Math.min(FLIGHT_DIST_PX - VIEW_W, f.x - VIEW_W / 2));
  ctx.translate(-camX, 0);

  // (3) Garis neon putus-putus dari kapal menuju markas (arah pulang).
  const homeX = 40;
  const homeY = 360;
  ctx.save();
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 10]);
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(f.x - 30, f.y);
  ctx.lineTo(homeX, homeY);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#67e8f9';
  ctx.beginPath();
  ctx.arc(homeX, homeY, 10, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, '◀ MARKAS ZETA', homeX + 16, homeY - 18, 14, '#a5f3fc', 'left', '800');

  // Asteroid.
  for (const a of f.asteroids) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.rot);
    ctx.fillStyle = a.hit ? '#64748b' : '#78716c';
    ctx.strokeStyle = '#44403c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2;
      const rad = a.r * (0.85 + ((k * 37) % 10) / 50);
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    if (a.hit) {
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r + 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Jejak api roket.
  for (const t of f.trail) {
    if (t.life <= 0) continue;
    ctx.globalAlpha = Math.max(0, t.life / 0.35);
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(t.x, t.y, Math.max(0.5, 10 * (t.life / 0.35) + 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // (2) Asap/percikan bila BBM atau hull kritis (<30%).
  const fuelCrit = st.fuel < 30;
  const hullCrit = st.hull < 30;
  if (fuelCrit || hullCrit) {
    for (let i = 0; i < 5; i++) {
      const px = f.x - 30 - ((view.time * 120 + i * 23) % 90);
      const py = f.y + Math.sin(view.time * 6 + i * 2) * 14 + (i % 2 ? 8 : -8);
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = hullCrit ? '#f97316' : '#94a3b8';
      ctx.beginPath();
      ctx.arc(px, py, 5 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Roket + (1) kotak kargo berisi kristal menyala.
  ctx.save();
  ctx.translate(f.x, f.y);
  const tilt = Math.max(-0.4, Math.min(0.4, f.vy / 600));
  ctx.rotate(tilt);
  // Kotak kargo di bawah roket.
  const cargoCount = st.unsecured.reduce((a, b) => a + b, 0);
  if (cargoCount > 0) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = 2;
    rr(ctx, -26, 26, 52, 26, 6);
    ctx.fill();
    ctx.stroke();
    // Kristal menyala sesuai isi BELUM DIAMANKAN.
    let cx = -20;
    for (let tier = 0; tier < 5; tier++) {
      for (let k = 0; k < Math.min(st.unsecured[tier], 4); k++) {
        const glow = 0.6 + Math.sin(view.time * 4 + cx) * 0.4;
        ctx.globalAlpha = glow;
        ctx.fillStyle = ROCK_TIERS[tier].glow;
        ctx.beginPath();
        ctx.arc(cx, 39, 4, 0, Math.PI * 2);
        ctx.fill();
        cx += 10;
        if (cx > 20) break;
      }
      if (cx > 20) break;
    }
    ctx.globalAlpha = 1;
  }
  const rocketOk = drawImg(ctx, 'assets/rocket.png', -30, -34, 60, 68);
  if (!rocketOk) {
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(30, 0);
    ctx.lineTo(-20, -18);
    ctx.lineTo(-20, 18);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // (1) Label melayang "BELUM DIAMANKAN" di dekat kapal.
  if (cargoCount > 0) {
    const pulse = 0.75 + Math.sin(view.time * 4) * 0.25;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = 'rgba(245, 158, 11, 0.95)';
    rr(ctx, f.x - 105, f.y - 78, 210, 30, 10);
    ctx.fill();
    ctx.globalAlpha = 1;
    text(ctx, `⚠ BELUM DIAMANKAN: ${cargoCount}`, f.x, f.y - 62, 15, '#451a03', 'center', '800');
  }

  drawParticles(ctx, view.particles);
  // Kembali ke koordinat layar untuk panel tujuan.
  ctx.restore();
  ctx.save();

  // Tujuan & progres.
  const destName = f.returning ? 'Markas Zeta' : (f.dest ? f.dest.name : 'Planet');
  ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
  rr(ctx, VIEW_W / 2 - 220, 112, 440, 52, 12);
  ctx.fill();
  text(ctx, `✈ Menuju ${destName}`, VIEW_W / 2, 130, 18, '#ffffff', 'center', '800');
  bar(ctx, VIEW_W / 2 - 200, 146, 400, 10, f.progress, '#38bdf8');
  ctx.restore();
}

// ---------- STAR ATLAS ----------
export function drawAtlas(ctx, view) {
  const st = view.state;
  if (!drawImgCover(ctx, 'assets/bg-space.jpg', 0, 0, VIEW_W, VIEW_H)) {
    ctx.fillStyle = '#1b1440';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  ctx.fillStyle = 'rgba(255, 248, 231, 0.96)';
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 4;
  rr(ctx, 40, 24, VIEW_W - 80, VIEW_H - 48, 18);
  ctx.fill();
  ctx.stroke();
  text(ctx, '★ STAR ATLAS ★', VIEW_W / 2, 62, 34, '#7c2d12', 'center', '900');
  text(ctx, 'Peta bintang Sektor Zeta-9 — 10 planet, jarak, sumber daya, dan bahayanya', VIEW_W / 2, 96, 16, '#57534e', 'center');
  view.buttons.length = 0;
  const cols = 5;
  const cw = 216;
  const ch = 236;
  PLANETS.forEach((pl, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = 70 + col * (cw + 8);
    const y = 122 + row * (ch + 8);
    const found = st.discovered.includes(pl.id);
    const visited = st.visited.includes(pl.id);
    ctx.fillStyle = found ? '#ffffff' : '#e7e5e4';
    ctx.strokeStyle = pl.color;
    ctx.lineWidth = 3;
    rr(ctx, x, y, cw, ch, 14);
    ctx.fill();
    ctx.stroke();
    if (found) {
      const ok = drawImg(ctx, `assets/${pl.bg}`, x + 8, y + 8, cw - 16, 92);
      if (!ok) {
        ctx.fillStyle = pl.color;
        rr(ctx, x + 8, y + 8, cw - 16, 92, 8);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#44403c';
      rr(ctx, x + 8, y + 8, cw - 16, 92, 8);
      ctx.fill();
      text(ctx, '🔒 TERKUNCI', x + cw / 2, y + 54, 18, '#fbbf24', 'center', '800');
    }
    text(ctx, `${i + 1}. ${pl.name}`, x + cw / 2, y + 122, 19, '#1c1917', 'center', '800');
    text(ctx, pl.theme, x + cw / 2, y + 146, 13, '#57534e', 'center');
    text(ctx, `Jarak ${pl.dist} · ${pl.resource}`, x + cw / 2, y + 168, 12, '#44403c', 'center');
    text(ctx, `⚠ ${pl.hazard}`, x + cw / 2, y + 188, 12, '#b91c1c', 'center', '700');
    text(ctx, found ? (visited ? '✓ Pernah didarati' : '✓ Ditemukan') : `Butuh Radar lv${Math.ceil(pl.dist / 2)}`, x + cw / 2, y + 212, 12, found ? '#15803d' : '#78716c', 'center', '700');
  });
  btn(ctx, view, 'atlas-close', VIEW_W / 2 - 90, VIEW_H - 62, 180, 44, '✕ TUTUP', { color: '#38bdf8' });
}

// ---------- layar hasil misi (poster) ----------
export function drawResult(ctx, view) {
  const r = view.result;
  if (!drawImgCover(ctx, 'assets/bg-space.jpg', 0, 0, VIEW_W, VIEW_H)) {
    ctx.fillStyle = '#1b1440';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  ctx.fillStyle = 'rgba(255, 248, 231, 0.97)';
  ctx.strokeStyle = r.good ? '#f2c14e' : '#ef4444';
  ctx.lineWidth = 5;
  rr(ctx, 340, 70, 600, 560, 20);
  ctx.fill();
  ctx.stroke();
  text(ctx, r.title, VIEW_W / 2, 120, 32, '#7c2d12', 'center', '900');
  text(ctx, r.subtitle || '', VIEW_W / 2, 158, 17, '#57534e', 'center');
  let y = 210;
  for (const line of r.lines) {
    text(ctx, line, VIEW_W / 2, y, 19, '#1c1917', 'center', '700');
    y += 34;
  }
  if (r.medalsNew && r.medalsNew.length) {
    y += 10;
    text(ctx, '🏅 MEDALI BARU', VIEW_W / 2, y, 20, '#b45309', 'center', '800');
    y += 30;
    for (const m of r.medalsNew) {
      text(ctx, `★ ${m.name} — ${m.desc}`, VIEW_W / 2, y, 17, '#78350f', 'center');
      y += 28;
    }
  }
  if (r.missionsNew && r.missionsNew.length) {
    y += 6;
    text(ctx, '✓ MISI SELESAI', VIEW_W / 2, y, 20, '#15803d', 'center', '800');
    y += 30;
    for (const m of r.missionsNew) {
      text(ctx, `✓ ${m.name} — ${m.desc}`, VIEW_W / 2, y, 17, '#166534', 'center');
      y += 28;
    }
  }
  view.buttons.length = 0;
  btn(ctx, view, 'result-continue', VIEW_W / 2 - 110, 560, 220, 52, 'LANJUTKAN ▶', { color: '#4ade80' });
}

// ---------- layar menang ----------
export function drawWin(ctx, view) {
  const st = view.state;
  if (!drawImgCover(ctx, 'assets/bg-stellara.jpg', 0, 0, VIEW_W, VIEW_H)) {
    ctx.fillStyle = '#3b0764';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  ctx.fillStyle = 'rgba(255, 248, 231, 0.96)';
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 5;
  rr(ctx, 290, 90, 700, 500, 22);
  ctx.fill();
  ctx.stroke();
  text(ctx, '🏆 INTI BINTANG DIDAPAT!', VIEW_W / 2, 150, 36, '#7c2d12', 'center', '900');
  text(ctx, 'Misi utama selesai — kamu mengamankan Inti Bintang pertama!', VIEW_W / 2, 196, 18, '#57534e', 'center');
  drawImg(ctx, 'assets/crystal-starcore.png', VIEW_W / 2 - 50, 230, 100, 100);
  const mins = Math.floor(st.stats.playSeconds / 60);
  const secs = Math.floor(st.stats.playSeconds % 60);
  text(ctx, `Waktu: ${mins}m ${secs}d · Batu ditambang: ${st.stats.mined}`, VIEW_W / 2, 370, 19, '#1c1917', 'center', '700');
  text(ctx, `Kristal diamankan: ${st.stats.securedTotal} · Medali: ${Object.keys(st.medals).length}/12`, VIEW_W / 2, 402, 19, '#1c1917', 'center', '700');
  text(ctx, 'Kamu boleh lanjut menjelajah bebas — semesta masih luas!', VIEW_W / 2, 440, 17, '#57534e', 'center');
  view.buttons.length = 0;
  btn(ctx, view, 'win-continue', VIEW_W / 2 - 110, 490, 220, 52, 'JELAJAH LAGI ▶', { color: '#4ade80' });
}

// ---------- HUD ----------
export function drawHUD(ctx, view) {
  const st = view.state;
  const fuelCrit = st.fuel < 30;
  const hullCrit = st.hull < 30;
  // Bilah atas.
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  rr(ctx, 12, 10, 760, 96, 14);
  ctx.fill();
  text(ctx, `💰 ${st.credits}`, 30, 34, 22, '#fde68a', 'left', '800');
  text(ctx, `Radar lv${st.radarLevel} · Kapal lv${st.shipLevel}`, 30, 62, 15, '#e0e7ff', 'left', '700');
  text(ctx, `🏅 ${Object.keys(st.medals).length}/12`, 30, 88, 15, '#fde68a', 'left', '700');
  text(ctx, 'BBM', 220, 30, 14, '#e0e7ff', 'left', '800');
  bar(ctx, 260, 20, 150, 16, st.fuel / 100, '#38bdf8', fuelCrit);
  text(ctx, `${Math.round(st.fuel)}`, 418, 30, 14, fuelCrit ? '#ff6b6b' : '#e0e7ff', 'left', '800');
  text(ctx, 'HULL', 220, 58, 14, '#e0e7ff', 'left', '800');
  bar(ctx, 260, 48, 150, 16, st.hull / 100, '#4ade80', hullCrit);
  text(ctx, `${Math.round(st.hull)}`, 418, 58, 14, hullCrit ? '#ff6b6b' : '#e0e7ff', 'left', '800');
  text(ctx, `🛡 Aman: ${st.safe.reduce((a, b) => a + b, 0)}`, 220, 88, 15, '#bbf7d0', 'left', '700');
  text(ctx, `⏱ ${Math.floor(st.stats.playSeconds / 60)}:${String(Math.floor(st.stats.playSeconds % 60)).padStart(2, '0')}`, 470, 34, 16, '#e0e7ff', 'left', '700');
  text(ctx, view.planetName || 'Markas Zeta', 470, 62, 15, '#fde68a', 'left', '700');
  text(ctx, view.objective || 'Amankan Inti Bintang pertama!', 470, 88, 13, '#e0e7ff', 'left');

  // Lencana BELUM DIAMANKAN — besar, amber/merah mencolok.
  const unc = st.unsecured.reduce((a, b) => a + b, 0);
  const uncVal = st.unsecured.reduce((a, c, i) => a + c * ROCK_TIERS[i].value, 0);
  const danger = unc > 0 && (fuelCrit || hullCrit);
  const pulse = unc > 0 && Math.floor(view.time * 2) % 2 === 0;
  ctx.fillStyle = unc > 0 ? (danger || pulse ? '#dc2626' : '#f59e0b') : 'rgba(15,23,42,0.6)';
  ctx.strokeStyle = '#fff7ed';
  ctx.lineWidth = 2;
  rr(ctx, 790, 10, 330, 96, 14);
  ctx.fill();
  ctx.stroke();
  if (unc > 0) {
    text(ctx, `⚠ BELUM DIAMANKAN: ${unc} kristal`, 955, 34, 19, '#fff7ed', 'center', '800');
    text(ctx, `Nilai ${uncVal} 💰 — bisa HILANG! Pulang ke markas!`, 955, 62, 14, '#ffedd5', 'center', '700');
    text(ctx, 'Pulang = kristal jadi AMAN', 955, 86, 13, '#ffedd5', 'center');
  } else {
    text(ctx, '✓ Tidak ada kristal belum diamankan', 955, 44, 16, '#bbf7d0', 'center', '800');
    text(ctx, 'Tambang di planet untuk mengisi kargo', 955, 72, 13, '#e0e7ff', 'center');
  }

  // Tombol UJI + suara.
  view.buttons.push({ id: 'test-panel', x: 1136, y: 10, w: 60, h: 44, label: 'UJI' });
  ctx.fillStyle = '#a78bfa';
  rr(ctx, 1136, 10, 60, 44, 10);
  ctx.fill();
  text(ctx, 'UJI', 1166, 33, 16, '#ffffff', 'center', '800');
  view.buttons.push({ id: 'mute', x: 1204, y: 10, w: 60, h: 44, label: st.muted ? '🔇' : '🔊' });
  ctx.fillStyle = '#64748b';
  rr(ctx, 1204, 10, 60, 44, 10);
  ctx.fill();
  text(ctx, st.muted ? '🔇' : '🔊', 1234, 33, 18, '#ffffff', 'center');

  // Log 5 kejadian terakhir, kiri bawah.
  ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
  rr(ctx, 12, VIEW_H - 132, 420, 120, 12);
  ctx.fill();
  text(ctx, '📋 LOG PENEMUAN', 28, VIEW_H - 114, 14, '#fde68a', 'left', '800');
  st.log.slice(0, 5).forEach((line, i) => {
    text(ctx, line.slice(0, 52), 28, VIEW_H - 92 + i * 18, 13, '#e0e7ff', 'left');
  });

  // Toast.
  if (view.toast && view.toastT > 0) {
    ctx.globalAlpha = Math.min(1, view.toastT);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    const tw = 520;
    rr(ctx, VIEW_W / 2 - tw / 2, 120, tw, 40, 12);
    ctx.fill();
    text(ctx, view.toast, VIEW_W / 2, 141, 17, '#fde68a', 'center', '800');
    ctx.globalAlpha = 1;
  }
}

// ---------- kontrol sentuh ----------
export function drawTouch(ctx, view, input) {
  if (!input.touchMode) return;
  const joy = input.joy;
  // Joystick virtual kiri bawah.
  const jx = 120;
  const jy = VIEW_H - 120;
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(jx, jy, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.arc(jx + joy.x * 40, jy + joy.y * 40, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Tombol AKSI kanan bawah.
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = input.actionHeld ? '#f59e0b' : '#38bdf8';
  ctx.beginPath();
  ctx.arc(VIEW_W - 110, VIEW_H - 120, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  text(ctx, 'AKSI', VIEW_W - 110, VIEW_H - 118, 18, '#ffffff', 'center', '800');
}

// ---------- panel overlay ----------
export function drawPanel(ctx, view) {
  const panel = view.panel;
  if (!panel) return;
  const st = view.state;
  const W = 720;
  const H = 560;
  const x = (VIEW_W - W) / 2;
  const y = (VIEW_H - H) / 2;
  panelCard(ctx, x, y, W, H);
  view.buttons.length = 0;

  if (panel === 'howto') {
    text(ctx, '? CARA MAIN', VIEW_W / 2, y + 40, 30, '#7c2d12', 'center', '900');
    const lines = [
      'Gerak: WASD / panah, atau joystick sentuh di HP.',
      'Aksi: tahan E dekat batu untuk menambang.',
      '1. Lab Radar: bayar pindai untuk menemukan planet baru.',
      '2. Landasan: pilih planet, terbang, hindari asteroid.',
      '3. Di planet: tambang kristal — hasilnya BELUM DIAMANKAN.',
      '4. Pulang ke Markas Zeta: kristal jadi AMAN, tidak bisa hilang.',
      '5. Pasar: jual kristal AMAN jadi kredit.',
      '6. Bengkel: upgrade Radar & Kapal untuk planet yang lebih jauh.',
      '⚠ Kalau BBM habis atau hull 0 saat terbang, semua kristal',
      '   BELUM DIAMANKAN HILANG. Pulanglah sebelum terlambat!',
      'Misi utama: amankan Inti Bintang pertama (planet jarak 9-10).',
    ];
    lines.forEach((ln, i) => text(ctx, ln, VIEW_W / 2, y + 90 + i * 32, 17, '#1c1917', 'center'));
    btn(ctx, view, 'panel-close', VIEW_W / 2 - 90, y + H - 70, 180, 48, 'MENGERTI ✓', { color: '#4ade80' });
    return;
  }

  if (panel === 'radar') {
    text(ctx, '📡 LABORATORIUM RADAR', VIEW_W / 2, y + 40, 28, '#0369a1', 'center', '900');
    text(ctx, `Level Radar: ${st.radarLevel} · Jangkauan: planet jarak ≤ ${[0, 2, 4, 6, 8, 10][st.radarLevel]}`, VIEW_W / 2, y + 78, 17, '#1c1917', 'center');
    const cost = 40 + 20 * st.radarLevel;
    text(ctx, `Biaya pindai: ${cost} 💰 · Kreditmu: ${st.credits} 💰`, VIEW_W / 2, y + 108, 17, '#1c1917', 'center', '700');
    text(ctx, 'Planet ditemukan:', VIEW_W / 2, y + 150, 18, '#1c1917', 'center', '800');
    PLANETS.forEach((pl, i) => {
      const found = st.discovered.includes(pl.id);
      text(ctx, `${found ? '✓' : '🔒'} ${pl.name} — ${pl.theme} (jarak ${pl.dist})`, VIEW_W / 2, y + 180 + i * 26, 15, found ? '#15803d' : '#78716c', 'center');
    });
    btn(ctx, view, 'scan', VIEW_W / 2 - 140, y + H - 130, 280, 52, `PINDAI (${cost} 💰)`, { color: '#38bdf8', disabled: st.credits < cost });
    if (view.panelMsg) { ctx.fillStyle = 'rgba(15, 23, 42, 0.9)'; rr(ctx, VIEW_W / 2 - 340, y + H + 8, 680, 32, 10); ctx.fill(); text(ctx, view.panelMsg, VIEW_W / 2, y + H + 24, 15, '#fef9c3', 'center', '700'); }
    btn(ctx, view, 'panel-close', VIEW_W / 2 - 90, y + H - 70, 180, 44, '✕ TUTUP', { color: '#94a3b8' });
    return;
  }

  if (panel === 'pad') {
    text(ctx, '🚀 LANDASAN PESAWAT', VIEW_W / 2, y + 40, 28, '#92400e', 'center', '900');
    text(ctx, `Kapal lv${st.shipLevel} · Jangkauan jarak ≤ ${[0, 2, 4, 6, 8, 10][st.shipLevel]} · BBM: ${Math.round(st.fuel)}`, VIEW_W / 2, y + 78, 17, '#1c1917', 'center');
    const inRange = PLANETS.filter((pl) => st.discovered.includes(pl.id) && pl.dist <= [0, 2, 4, 6, 8, 10][st.shipLevel]);
    // Grid 2 kolom supaya 10 planet muat tanpa menabrak tombol bawah.
    inRange.forEach((pl, i) => {
      const need = pl.dist * 10;
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = x + 24 + col * 340;
      const cy = y + 112 + row * 62;
      text(ctx, `${pl.name} — ${pl.theme}`, cx + 8, cy + 16, 14, '#1c1917', 'left', '700');
      text(ctx, `butuh BBM ${need}`, cx + 8, cy + 38, 13, '#57534e', 'left');
      btn(ctx, view, `fly-${pl.id}`, cx + 212, cy + 4, 118, 40, 'TERBANG ✈', { color: '#f2c14e', size: 15, disabled: st.fuel < need });
    });
    if (!inRange.length) text(ctx, 'Belum ada planet dalam jangkauan kapal.', VIEW_W / 2, y + 150, 17, '#b91c1c', 'center');
    const tankMax = [0, 100, 140, 180, 230, 300][st.shipLevel];
    const fillCost = Math.ceil((tankMax - st.fuel) * 5);
    btn(ctx, view, 'refuel', VIEW_W / 2 - 160, y + H - 130, 320, 48, `⛽ ISI BBM PENUH (${fillCost} 💰)`, { color: '#4ade80', disabled: st.fuel >= tankMax || st.credits < fillCost });
    if (view.panelMsg) { ctx.fillStyle = 'rgba(15, 23, 42, 0.9)'; rr(ctx, VIEW_W / 2 - 340, y + H + 8, 680, 32, 10); ctx.fill(); text(ctx, view.panelMsg, VIEW_W / 2, y + H + 24, 15, '#fef9c3', 'center', '700'); }
    btn(ctx, view, 'panel-close', VIEW_W / 2 - 90, y + H - 70, 180, 44, '✕ TUTUP', { color: '#94a3b8' });
    return;
  }

  if (panel === 'market') {
    text(ctx, '🛒 PASAR', VIEW_W / 2, y + 40, 28, '#166534', 'center', '900');
    text(ctx, 'Hanya kristal AMAN yang bisa dijual. Kristal BELUM DIAMANKAN harus dipulangkan dulu.', VIEW_W / 2, y + 76, 15, '#57534e', 'center');
    let total = 0;
    ROCK_TIERS.forEach((tier, i) => {
      const n = st.safe[i];
      const by = y + 116 + i * 48;
      text(ctx, `${tier.name} — ${n} × ${tier.value} 💰 = ${n * tier.value} 💰`, VIEW_W / 2 - 140, by + 14, 16, '#1c1917', 'center', '700');
      btn(ctx, view, `sell-${i}`, VIEW_W / 2 + 130, by - 6, 150, 36, n > 0 ? 'JUAL' : '—', { color: '#4ade80', size: 16, disabled: n <= 0 });
      total += n * tier.value;
    });
    text(ctx, `Total semua: ${total} 💰`, VIEW_W / 2, y + 380, 18, '#166534', 'center', '800');
    btn(ctx, view, 'sell-all', VIEW_W / 2 - 140, y + H - 130, 280, 52, `JUAL SEMUA (${total} 💰)`, { color: '#22c55e', disabled: total <= 0 });
    if (view.panelMsg) { ctx.fillStyle = 'rgba(15, 23, 42, 0.9)'; rr(ctx, VIEW_W / 2 - 340, y + H + 8, 680, 32, 10); ctx.fill(); text(ctx, view.panelMsg, VIEW_W / 2, y + H + 24, 15, '#fef9c3', 'center', '700'); }
    btn(ctx, view, 'panel-close', VIEW_W / 2 - 90, y + H - 70, 180, 44, '✕ TUTUP', { color: '#94a3b8' });
    return;
  }

  if (panel === 'workshop') {
    text(ctx, '🔧 BENGKEL', VIEW_W / 2, y + 40, 28, '#9a3412', 'center', '900');
    text(ctx, `Kreditmu: ${st.credits} 💰`, VIEW_W / 2, y + 78, 18, '#1c1917', 'center', '700');
    // Radar.
    const rc = 150 * st.radarLevel;
    text(ctx, `📡 Radar lv${st.radarLevel}/5 — jangkauan jarak ${[0, 2, 4, 6, 8, 10][st.radarLevel]}`, VIEW_W / 2, y + 130, 18, '#1c1917', 'center', '800');
    text(ctx, st.radarLevel >= 5 ? 'Sudah maksimal!' : `Berikutnya: jangkauan jarak ${[0, 2, 4, 6, 8, 10][st.radarLevel + 1]}`, VIEW_W / 2, y + 158, 15, '#57534e', 'center');
    btn(ctx, view, 'up-radar', VIEW_W / 2 - 140, y + 180, 280, 48, st.radarLevel >= 5 ? 'MAKS ✓' : `UPGRADE RADAR (${rc} 💰)`, { color: '#38bdf8', disabled: st.radarLevel >= 5 || st.credits < rc });
    // Kapal.
    const sc = 200 * st.shipLevel;
    text(ctx, `🚀 Kapal lv${st.shipLevel}/5 — tangki ${[0, 100, 140, 180, 230, 300][st.shipLevel]} BBM · hull ${[0, 100, 120, 140, 165, 200][st.shipLevel]}`, VIEW_W / 2, y + 270, 18, '#1c1917', 'center', '800');
    text(ctx, st.shipLevel >= 5 ? 'Sudah maksimal!' : `Berikutnya: tangki ${[0, 100, 140, 180, 230, 300][st.shipLevel + 1]} BBM · hull ${[0, 100, 120, 140, 165, 200][st.shipLevel + 1]}`, VIEW_W / 2, y + 298, 15, '#57534e', 'center');
    btn(ctx, view, 'up-ship', VIEW_W / 2 - 140, y + 320, 280, 48, st.shipLevel >= 5 ? 'MAKS ✓' : `UPGRADE KAPAL (${sc} 💰)`, { color: '#f2c14e', disabled: st.shipLevel >= 5 || st.credits < sc });
    // Perbaiki hull.
    const hullMax = [0, 100, 120, 140, 165, 200][st.shipLevel];
    const repCost = Math.ceil((hullMax - st.hull) * 2);
    btn(ctx, view, 'repair', VIEW_W / 2 - 140, y + 400, 280, 48, `🔧 PERBAIKI KAPAL (${repCost} 💰)`, { color: '#fb923c', disabled: st.hull >= hullMax || st.credits < repCost });
    if (view.panelMsg) { ctx.fillStyle = 'rgba(15, 23, 42, 0.9)'; rr(ctx, VIEW_W / 2 - 340, y + H + 8, 680, 32, 10); ctx.fill(); text(ctx, view.panelMsg, VIEW_W / 2, y + H + 24, 15, '#fef9c3', 'center', '700'); }
    btn(ctx, view, 'panel-close', VIEW_W / 2 - 90, y + H - 70, 180, 44, '✕ TUTUP', { color: '#94a3b8' });
    return;
  }

  if (panel === 'test') {
    text(ctx, '🧪 PANEL UJI', VIEW_W / 2, y + 40, 28, '#6d28d9', 'center', '900');
    text(ctx, 'Panel pengembang — untuk mencoba semua sistem dengan cepat.', VIEW_W / 2, y + 78, 16, '#57534e', 'center');
    btn(ctx, view, 'test-credits', VIEW_W / 2 - 160, y + 120, 320, 48, '+1000 KREDIT', { color: '#a78bfa' });
    btn(ctx, view, 'test-max', VIEW_W / 2 - 160, y + 182, 320, 48, 'UPGRADE MAKS (Radar+Kapal)', { color: '#a78bfa' });
    btn(ctx, view, 'test-scan', VIEW_W / 2 - 160, y + 244, 320, 48, 'PINDAI GRATIS', { color: '#a78bfa' });
    btn(ctx, view, 'test-speed', VIEW_W / 2 - 160, y + 306, 320, 48, st.fastWalk ? 'JALAN CEPAT: ON ✓' : 'JALAN CEPAT: OFF', { color: '#a78bfa' });
    btn(ctx, view, 'test-fuel', VIEW_W / 2 - 160, y + 368, 320, 48, 'ISI BBM + HULL PENUH', { color: '#a78bfa' });
    if (view.panelMsg) { ctx.fillStyle = 'rgba(15, 23, 42, 0.9)'; rr(ctx, VIEW_W / 2 - 340, y + H + 8, 680, 32, 10); ctx.fill(); text(ctx, view.panelMsg, VIEW_W / 2, y + H + 24, 15, '#fef9c3', 'center', '700'); }
    btn(ctx, view, 'panel-close', VIEW_W / 2 - 90, y + H - 70, 180, 44, '✕ TUTUP', { color: '#94a3b8' });
    return;
  }
}

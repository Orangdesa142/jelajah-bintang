// render.js — SEMUA gambar game Jelajah Bintang v3.
// Satu pintu masuk: render(ctx, view). Tiap layar digambar sesuai view.screen.
// Gambar latar & sprite dimuat dari game/assets/ (offline, tanpa CDN/font luar).
// Teks memakai font sistem saja (system-ui, sans-serif).

import { VIEW_W, VIEW_H, PLANETS, ROCK_TIERS, BUILDINGS } from "./config.js";
import { isTouch } from "./input.js";

// ---------------------------------------------------------------------------
// Muat gambar (cache). Jalur relatif terhadap index.html (game/index.html).
// ---------------------------------------------------------------------------
const cacheGambar = new Map();
function ambilGambar(jalur) {
  if (!cacheGambar.has(jalur)) {
    const g = new Image();
    g.src = jalur;
    cacheGambar.set(jalur, g);
  }
  const g = cacheGambar.get(jalur);
  return g.complete && g.naturalWidth > 0 ? g : null;
}
function gambarLatar(ctx, jalur, warnaCadangan) {
  const g = ambilGambar(jalur);
  if (g) ctx.drawImage(g, 0, 0, VIEW_W, VIEW_H);
  else { ctx.fillStyle = warnaCadangan || "#0b1026"; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
}

// Daftar tombol layar terakhir — dipakai main.js untuk hit-test tap/klik.
let tombolTerakhir = [];
export function daftarTombol() { return tombolTerakhir.slice(); }
function catatTombol(id, x, y, w, h) { tombolTerakhir.push({ id, x, y, w, h }); }

// ---------------------------------------------------------------------------
// Util gambar kecil.
// ---------------------------------------------------------------------------
function teks(ctx, isi, x, y, ukuran, warna, rata = "left", tebal = 600) {
  ctx.font = `${tebal} ${ukuran}px system-ui, sans-serif`;
  ctx.textAlign = rata;
  ctx.textBaseline = "middle";
  ctx.fillStyle = warna;
  ctx.fillText(isi, x, y);
}
function panel(ctx, x, y, w, h, isi, garis, radius = 12) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = isi;
  ctx.fill();
  if (garis) { ctx.strokeStyle = garis; ctx.lineWidth = 2; ctx.stroke(); }
}
function tombol(ctx, id, x, y, w, h, label, warna, aktif = true, ukuranTeks = 20) {
  catatTombol(id, x, y, w, h);
  const isi = aktif ? warna : "#3a4356";
  panel(ctx, x, y, w, h, isi, aktif ? "rgba(255,255,255,0.55)" : "#555f73", 12);
  // Kilau atas tombol supaya terasa chunky dan terang.
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.fillRect(x + 4, y + 4, w - 8, Math.min(14, h / 3));
  teks(ctx, label, x + w / 2, y + h / 2 + 1, ukuranTeks, aktif ? "#0b1026" : "#aab4c8", "center", 800);
}
function bilah(ctx, x, y, w, h, rasio, warnaIsi, warnaLatar = "rgba(0,0,0,0.55)") {
  panel(ctx, x, y, w, h, warnaLatar, "rgba(255,255,255,0.35)", h / 2);
  const r = Math.max(0, Math.min(1, rasio));
  if (r > 0) {
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, Math.max(6, (w - 4) * r), h - 4, (h - 4) / 2);
    ctx.fillStyle = warnaIsi;
    ctx.fill();
  }
}
function pil(ctx, x, y, w, h, isi, garis) { panel(ctx, x, y, w, h, isi, garis, h / 2); }

// Jumlah kristal + nilainya dari array tier (state.safe / state.unsecured).
function totalKristal(arr) { return (arr || [0, 0, 0, 0, 0]).reduce((a, b) => a + (b || 0), 0); }
function nilaiKristal(arr) {
  return (arr || [0, 0, 0, 0, 0]).reduce((s, n, i) => s + (n || 0) * (ROCK_TIERS[i] ? ROCK_TIERS[i].price : 0), 0);
}

// ---------------------------------------------------------------------------
// Astronot — segmen astro/*.png diputar di sendi (rotate), TANPA scale.
// Kaki bergantian mengayun ±20°, badan bob ±5px, tangan berlawanan arah.
// ---------------------------------------------------------------------------
const SEG = {
  head: "assets/astro/head.png",
  torso: "assets/astro/torso.png",
  armUpperL: "assets/astro/arm-upper-l.png",
  armUpperR: "assets/astro/arm-upper-r.png",
  armLowerL: "assets/astro/arm-lower-l.png",
  armLowerR: "assets/astro/arm-lower-r.png",
  legUpperL: "assets/astro/leg-upper-l.png",
  legUpperR: "assets/astro/leg-upper-r.png",
  legLowerL: "assets/astro/leg-lower-l.png",
  legLowerR: "assets/astro/leg-lower-r.png",
};
// Gambar satu segmen dengan pivot di tengah-atas (titik sendi).
function segmen(ctx, jalur, px, py, sudut, lebar, tinggi, warnaCadangan) {
  const g = ambilGambar(jalur);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(sudut);
  if (g) ctx.drawImage(g, -lebar / 2, 0, lebar, tinggi);
  else {
    ctx.fillStyle = warnaCadangan;
    ctx.beginPath();
    ctx.roundRect(-lebar / 2, 0, lebar, tinggi, lebar / 2);
    ctx.fill();
  }
  ctx.restore();
}
function gambarAstronot(ctx, p, waktu) {
  const x = p.x, kakiY = p.y;
  const bergerak = !!p.moving;
  const fase = p.phase || 0;
  const arah = p.dir === -1 ? -1 : 1;
  // Bob badan: 2x per siklus jalan (±5px); idle: napas pelan ±2px, periode ~3 detik.
  const bob = bergerak
    ? Math.sin(fase * Math.PI * 4) * 5
    : Math.sin((waktu * Math.PI * 2) / 3) * 2;
  const ayun = bergerak ? Math.sin(fase * Math.PI * 2) * (20 * Math.PI / 180) : 0;
  const kakiKiri = ayun, kakiKanan = -ayun;
  const tanganKiri = -kakiKiri * 0.8, tanganKanan = -kakiKanan * 0.8;
  // Bayangan kaki di tanah.
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(x, kakiY + 4, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, kakiY - bob);
  ctx.scale(arah, 1);
  // Kaki belakang dulu supaya tumpang tindihnya benar.
  gambarKaki(ctx, -1, kakiKanan);
  gambarKaki(ctx, 1, kakiKiri);
  // Lengan belakang, torso, kepala, lengan depan.
  gambarLengan(ctx, -1, tanganKanan);
  segmen(ctx, SEG.torso, 0, -82, 0, 46, 52, "#2b6cb0");
  // Kepala: menoleh pelan saat idle (putaran kecil, bukan jalan).
  const toleh = bergerak ? 0 : Math.sin(waktu * 0.5) * 0.12;
  segmen(ctx, SEG.head, 0, -118, toleh, 36, 36, "#e8eef7");
  gambarLengan(ctx, 1, tanganKiri);
  ctx.restore();

  // Debu kecil di kaki saat berjalan (digambar main.js lewat partikel; di sini
  // hanya bayangan). Fungsi pembantu kaki/lengan didefinisikan di bawah.
  function gambarKaki(c, sisi, sudut) {
    const pinggulX = sisi * 9;
    // Paha diputar di pinggul; betis sedikit menekuk berlawanan saat kaki ke belakang.
    const lutut = sudut > 0 ? -sudut * 0.45 : -sudut * 0.15;
    c.save();
    c.translate(pinggulX, -52);
    c.rotate(sudut);
    const gAtas = ambilGambar(sisi < 0 ? SEG.legUpperL : SEG.legUpperR);
    if (gAtas) c.drawImage(gAtas, -9, 0, 18, 28);
    else { c.fillStyle = "#dfe7f2"; c.beginPath(); c.roundRect(-9, 0, 18, 28, 8); c.fill(); }
    c.translate(0, 26);
    c.rotate(lutut);
    const gBawah = ambilGambar(sisi < 0 ? SEG.legLowerL : SEG.legLowerR);
    if (gBawah) c.drawImage(gBawah, -8, 0, 16, 28);
    else { c.fillStyle = "#b9c4d6"; c.beginPath(); c.roundRect(-8, 0, 16, 28, 7); c.fill(); }
    c.restore();
  }
  function gambarLengan(c, sisi, sudut) {
    const bahuX = sisi * 20;
    c.save();
    c.translate(bahuX, -74);
    c.rotate(sudut);
    const gAtas = ambilGambar(sisi < 0 ? SEG.armUpperL : SEG.armUpperR);
    if (gAtas) c.drawImage(gAtas, -8, 0, 16, 24);
    else { c.fillStyle = "#2b6cb0"; c.beginPath(); c.roundRect(-8, 0, 16, 24, 7); c.fill(); }
    c.translate(0, 22);
    c.rotate(-sudut * 0.4);
    const gBawah = ambilGambar(sisi < 0 ? SEG.armLowerL : SEG.armLowerR);
    if (gBawah) c.drawImage(gBawah, -7, 0, 14, 22);
    else { c.fillStyle = "#dfe7f2"; c.beginPath(); c.roundRect(-7, 0, 14, 22, 6); c.fill(); }
    c.restore();
  }
}

// ---------------------------------------------------------------------------
// HUD — bar atas + lencana BELUM DIAMANKAN (kiri) + panel MISI (kanan).
// Keduanya dipisah jauh supaya TIDAK menumpuk.
// ---------------------------------------------------------------------------
function gambarHUD(ctx, view, denganAtlas = true) {
  const s = view.state;
  if (!s) return;
  // Bar atas gelap tembus pandang.
  ctx.fillStyle = "rgba(6,10,26,0.82)";
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = "rgba(34,211,238,0.5)";
  ctx.fillRect(0, 64, VIEW_W, 3);
  teks(ctx, "💰 " + Math.floor(s.credits), 18, 33, 24, "#ffd97a", "left", 800);
  teks(ctx, "⛽ " + Math.floor(s.fuel), 170, 33, 22, "#7fe8f5", "left", 800);
  teks(ctx, "🛡 " + Math.floor(s.hull), 300, 33, 22, "#ff9ec0", "left", 800);
  teks(ctx, "RADAR Lv" + s.radarLevel + "  ·  KAPAL Lv" + s.shipLevel, 440, 33, 18, "#cfe6ff", "left", 700);
  // Tombol kanan bar atas: STAR ATLAS + bisu.
  let kx = VIEW_W - 18;
  const bisu = view.muted ? "🔇" : "🔊";
  tombol(ctx, "mute", kx - 64, 10, 64, 44, bisu, "#22d3ee", true, 20);
  kx -= 64 + 12;
  if (denganAtlas) {
    tombol(ctx, "atlas", kx - 190, 10, 190, 44, "★ STAR ATLAS", "#f2c14e", true, 18);
  }
  gambarLencana(ctx, s);
  gambarPanelMisi(ctx, view);
}
function gambarLencana(ctx, s) {
  const belum = totalKristal(s.unsecured);
  const aman = totalKristal(s.safe);
  let isi, warna;
  if (belum > 0) {
    // Teks dipendekkan supaya muat di dalam pil (emoji diukur lebih lebar
    // dari aslinya, teks panjang meluber keluar pil).
    isi = "⚠ BELUM DIAMANKAN: " + belum + " kristal (" + nilaiKristal(s.unsecured) + " 💰) — Pulang = AMAN";
    warna = "#ffb020";
  } else if (aman > 0) {
    isi = "✓ Semua kristal sudah aman";
    warna = "#4ade80";
  } else {
    isi = "✓ Belum ada kristal yang diamankan";
    warna = "#4ade80";
  }
  // Lencana di kiri atas, di bawah bar atas; lebar mengikuti teks (maks 640).
  ctx.font = "800 17px system-ui, sans-serif";
  const lebar = Math.min(660, ctx.measureText(isi).width + 28);
  pil(ctx, 14, 76, lebar, 38, "rgba(6,10,26,0.85)", warna);
  teks(ctx, isi, 28, 96, 17, warna, "left", 800);
}
function gambarPanelMisi(ctx, view) {
  const s = view.state;
  const utamaSelesai = !!(s.missions && s.missions.utama);
  const daftar = Array.isArray(view.missions) ? view.missions : [];
  const baris = [];
  baris.push(utamaSelesai ? "Misi utama SELESAI ✓ — jelajah bebas!" : "Misi utama: amankan Inti Bintang pertama!");
  for (const m of daftar.slice(0, 2)) {
    const nama = m.name || m.nama || "Misi";
    const prog = (m.progress !== undefined ? m.progress : m.current) || 0;
    const target = m.target || m.max || 1;
    const selesai = m.done || prog >= target;
    baris.push((selesai ? "✓ " : "• ") + nama + ": " + prog + "/" + target);
  }
  const h = 34 + baris.length * 24;
  const w = 400, x = VIEW_W - w - 14, y = 76;
  panel(ctx, x, y, w, h, "rgba(6,10,26,0.82)", "#f2c14e", 12);
  teks(ctx, "★ MISI", x + 16, y + 20, 18, "#f2c14e", "left", 800);
  baris.forEach((b, i) => teks(ctx, b, x + 16, y + 46 + i * 24, 15, "#e8f6ff", "left", 600));
}

// Banner panduan langkah pertama (game baru, belum pernah pindai).
function gambarBannerPanduan(ctx, view) {
  const s = view.state;
  if (!s || !s.stats || s.stats.scans > 0) return;
  const sentuh = isTouch();
  const isi = sentuh
    ? "Langkah pertama: Tap RADAR dulu buat cari planet!"
    : "Langkah pertama: jalan ke RADAR, lalu tekan E buat cari planet!";
  ctx.font = "800 22px system-ui, sans-serif";
  const w = Math.min(760, ctx.measureText(isi).width + 48);
  // y=200: di bawah panel MISI (berakhir y~182), di atas bangunan (y=300).
  const x = (VIEW_W - w) / 2, y = 200;
  panel(ctx, x, y, w, 58, "rgba(8,20,44,0.92)", "#22d3ee", 14);
  teks(ctx, "🚀 " + isi, VIEW_W / 2, y + 30, 22, "#ffffff", "center", 800);
  // Panah kecil ke arah bangunan Radar (paling kiri).
  const radar = BUILDINGS.find((b) => b.id === "radar");
  if (radar) {
    const ax = radar.doorX || radar.x + radar.w / 2;
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 60, y + 58);
    ctx.lineTo(ax, radar.y + 30);
    ctx.stroke();
    ctx.fillStyle = "#22d3ee";
    ctx.beginPath();
    ctx.moveTo(ax, radar.y + 44);
    ctx.lineTo(ax - 9, radar.y + 28);
    ctx.lineTo(ax + 9, radar.y + 28);
    ctx.closePath();
    ctx.fill();
  }
}

// Joystick virtual (kiri bawah) + tombol AKSI (kanan bawah) — layar sentuh.
function gambarKontrolSentuh(ctx, view) {
  if (!isTouch()) return;
  const inp = view.input || { x: 0, y: 0 };
  const cx = 110, cy = 600, r = 62;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(10,18,40,0.55)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 3;
  ctx.stroke();
  const kx = cx + (inp.x || 0) * 34, ky = cy + (inp.y || 0) * 34;
  ctx.beginPath();
  ctx.arc(kx, ky, 28, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(34,211,238,0.85)";
  ctx.fill();
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 2;
  ctx.stroke();
  // Tombol AKSI.
  const ax = VIEW_W - 110, ay = 600, ar = 48;
  const tekan = view.input && view.input.actionHeld;
  ctx.beginPath();
  ctx.arc(ax, ay, ar, 0, Math.PI * 2);
  ctx.fillStyle = tekan ? "#f59e0b" : "#22d3ee";
  ctx.fill();
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 3;
  ctx.stroke();
  teks(ctx, "AKSI", ax, ay, 20, "#0b1026", "center", 800);
}

// Toast — umpan balik singkat di tengah bawah, hilang setelah 3 detik.
function gambarToast(ctx, view) {
  if (!view.toast || !(view.toastT > 0)) return;
  const alpha = Math.min(1, view.toastT);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = "800 22px system-ui, sans-serif";
  const w = Math.min(880, ctx.measureText(view.toast).width + 44);
  panel(ctx, (VIEW_W - w) / 2, 648, w, 52, "rgba(8,20,44,0.92)", "#22d3ee", 12);
  teks(ctx, view.toast, VIEW_W / 2, 675, 22, "#ffffff", "center", 800);
  ctx.restore();
}

// Partikel kecil (debu langkah, serpihan tambang, percik hazard).
function gambarPartikel(ctx, view) {
  const daftar = view.particles || [];
  for (const p of daftar) {
    ctx.globalAlpha = Math.max(0, Math.min(1, (p.life || 0) / (p.maxLife || 1)));
    ctx.fillStyle = p.color || "#cfe6ff";
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size || 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------------------
// MARKAS (base) — bangunan teknologi + papan nama + jalur jalan.
// ---------------------------------------------------------------------------
function gambarGarisHazard(ctx, x, y, w, h) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  for (let i = -h; i < w + h; i += 24) {
    ctx.fillStyle = (Math.floor(i / 24) % 2 === 0) ? "#facc15" : "#111827";
    ctx.beginPath();
    ctx.moveTo(x + i, y + h);
    ctx.lineTo(x + i + 12, y);
    ctx.lineTo(x + i + 24, y);
    ctx.lineTo(x + i + 12, y + h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
function gambarIkonPiktogram(ctx, ikon, x, y, warna) {
  ctx.strokeStyle = warna;
  ctx.fillStyle = warna;
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  if (ikon === "radar") {
    // Gelombang radio: titik + dua busur.
    ctx.beginPath(); ctx.arc(x, y + 4, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y + 4, 8, -0.9, 0.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y + 4, 13, -0.9, 0.9); ctx.stroke();
  } else if (ikon === "hangar") {
    // Roket kecil: badan + sirip + api.
    ctx.beginPath();
    ctx.moveTo(x, y - 9); ctx.lineTo(x + 5, y + 3); ctx.lineTo(x + 2, y + 8);
    ctx.lineTo(x - 2, y + 8); ctx.lineTo(x - 5, y + 3);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 3, y + 9); ctx.lineTo(x, y + 14); ctx.lineTo(x + 3, y + 9); ctx.closePath(); ctx.fill();
  } else if (ikon === "market") {
    // Koin: lingkaran + garis dolar.
    ctx.beginPath(); ctx.arc(x, y + 3, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y - 3); ctx.lineTo(x, y + 9); ctx.stroke();
  } else {
    // Kunci inggris: gagang + rahang terbuka.
    ctx.beginPath(); ctx.moveTo(x - 7, y + 10); ctx.lineTo(x + 4, y - 1); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 5, y - 3, 5, 0.6, 4.4); ctx.stroke();
  }
}
function gambarPapanNama(ctx, b) {
  const px = (b.doorX || b.x + b.w / 2) - 78;
  const py = b.y + b.h - 48;
  panel(ctx, px, py, 156, 36, "rgba(17,24,39,0.95)", b.color, 6);
  // Baut kecil di empat sudut plat.
  ctx.fillStyle = "#9aa5b1";
  [[px + 6, py + 6], [px + 150, py + 6], [px + 6, py + 30], [px + 150, py + 30]].forEach(([bx, by]) => {
    ctx.beginPath(); ctx.arc(bx, by, 2.5, 0, Math.PI * 2); ctx.fill();
  });
  gambarIkonPiktogram(ctx, b.icon || b.id, px + 20, py + 14, b.color);
  teks(ctx, (b.name || "").toUpperCase(), px + 38, py + 19, 16, "#ffffff", "left", 800);
}
function gambarBangunan(ctx, b, view, dekat) {
  const t = view.time || 0;
  // Dinding panel metal: gradasi abu-abu + garis panel.
  const grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  grad.addColorStop(0, "#4b5563");
  grad.addColorStop(1, "#1f2937");
  ctx.fillStyle = grad;
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 1;
  for (let gx = b.x + 34; gx < b.x + b.w; gx += 34) {
    ctx.beginPath(); ctx.moveTo(gx, b.y + 8); ctx.lineTo(gx, b.y + b.h - 8); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(b.x + 8, b.y + b.h * 0.45); ctx.lineTo(b.x + b.w - 8, b.y + b.h * 0.45); ctx.stroke();
  // Atap + strip neon warna bangunan (berdenyut pelan).
  ctx.fillStyle = "#111827";
  ctx.fillRect(b.x - 4, b.y - 10, b.w + 8, 14);
  const denyut = 0.65 + 0.35 * Math.sin(t * 2 + b.x);
  ctx.globalAlpha = denyut;
  ctx.fillStyle = b.color;
  ctx.fillRect(b.x, b.y + 2, b.w, 6);
  ctx.globalAlpha = 1;
  // Viewport: jendela kaca menampilkan bintang.
  const jw = Math.min(64, b.w * 0.32), jh = 44;
  const jx = b.x + 18, jy = b.y + 26;
  ctx.fillStyle = "#060a18";
  ctx.beginPath(); ctx.roundRect(jx, jy, jw, jh, 6); ctx.fill();
  ctx.strokeStyle = b.color; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#fff";
  [[jx + 10, jy + 10], [jx + 34, jy + 22], [jx + 48, jy + 12]].forEach(([sx, sy]) => {
    ctx.beginPath(); ctx.arc(sx, sy, 2, 0, Math.PI * 2); ctx.fill();
  });
  const jx2 = b.x + b.w - 18 - jw;
  ctx.fillStyle = "#060a18";
  ctx.beginPath(); ctx.roundRect(jx2, jy, jw, jh, 6); ctx.fill();
  ctx.strokeStyle = b.color; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#9fd8ef";
  ctx.beginPath(); ctx.arc(jx2 + 16, jy + 14, 2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(jx2 + 40, jy + 28, 2, 0, Math.PI * 2); ctx.fill();
  // Ventilasi + uap sesekali (berdasarkan waktu, bergantian tiap bangunan).
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(b.x + b.w - 46, b.y + b.h - 90, 30, 12);
  ctx.strokeStyle = "rgba(255,255,255,0.25)";
  for (let v = 0; v < 3; v++) {
    ctx.beginPath();
    ctx.moveTo(b.x + b.w - 42, b.y + b.h - 86 + v * 4);
    ctx.lineTo(b.x + b.w - 20, b.y + b.h - 86 + v * 4);
    ctx.stroke();
  }
  const faseUap = (t + b.x * 0.01) % 7;
  if (faseUap < 1.2) {
    ctx.globalAlpha = 0.35 * (1 - faseUap / 1.2);
    ctx.fillStyle = "#e8f6ff";
    ctx.beginPath();
    ctx.ellipse(b.x + b.w - 31, b.y + b.h - 108 - faseUap * 14, 16, 10 + faseUap * 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // LED berkedip di tiap bangunan.
  const ledNyala = (Math.floor(t * 1000 + b.x) % 1400) < 220;
  ctx.fillStyle = ledNyala ? "#4ade80" : "#14532d";
  ctx.beginPath(); ctx.arc(b.x + 14, b.y + b.h - 60, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = (Math.floor(t * 1000 + b.x * 2) % 1800) < 220 ? "#facc15" : "#713f12";
  ctx.beginPath(); ctx.arc(b.x + 28, b.y + b.h - 60, 4, 0, Math.PI * 2); ctx.fill();
  // Pintu airlock dua daun di bawah tengah bangunan.
  const dx = b.doorX || b.x + b.w / 2;
  const dw = 72, dh = 96;
  const dTop = b.y + b.h - dh;
  ctx.fillStyle = "#0b1026";
  ctx.fillRect(dx - dw / 2 - 4, dTop - 4, dw + 8, dh + 4);
  ctx.fillStyle = dekat ? "#155e75" : "#334155";
  ctx.fillRect(dx - dw / 2, dTop, dw / 2 - 2, dh);
  ctx.fillRect(dx + 2, dTop, dw / 2 - 2, dh);
  ctx.strokeStyle = dekat ? "#22d3ee" : b.color;
  ctx.lineWidth = dekat ? 4 : 2;
  ctx.strokeRect(dx - dw / 2, dTop, dw, dh);
  // Lampu status hijau di pintu hanggar.
  if (b.id === "hangar") {
    ctx.fillStyle = "#4ade80";
    ctx.beginPath(); ctx.arc(dx + dw / 2 + 12, dTop + 12, 5, 0, Math.PI * 2); ctx.fill();
  }
  // Garis hazard kuning-hitam di kaki hanggar.
  if (b.id === "hangar") gambarGarisHazard(ctx, b.x, b.y + b.h - 10, b.w, 10);
  // Papan nama menempel di atas pintu.
  gambarPapanNama(ctx, b);
}
function layarBase(ctx, view) {
  gambarLatar(ctx, "assets/base-tech.jpg", "#0b1026");
  // Lapisan terang supaya screenshot pertama padat & terang.
  ctx.fillStyle = "rgba(120,180,255,0.08)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Jalur jalan: pita dek metal horizontal (Y 500..640).
  const grad = ctx.createLinearGradient(0, 500, 0, 660);
  grad.addColorStop(0, "#374151");
  grad.addColorStop(1, "#111827");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 500, VIEW_W, 160);
  ctx.fillStyle = "#22d3ee";
  ctx.fillRect(0, 500, VIEW_W, 4);
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 2;
  for (let gx = 20; gx < VIEW_W; gx += 80) {
    ctx.beginPath(); ctx.moveTo(gx, 512); ctx.lineTo(gx, 648); ctx.stroke();
  }
  // Bangunan berderet di atas jalur.
  const pemain = view.player || { x: 640, y: 560 };
  for (const b of BUILDINGS) {
    const dekat = view.pintuDekat === b.id;
    gambarBangunan(ctx, b, view, dekat);
  }
  // Petunjuk masuk saat dekat pintu.
  if (view.pintuDekat) {
    const b = BUILDINGS.find((x) => x.id === view.pintuDekat);
    if (b) {
      const isi = isTouch() ? "Tap AKSI untuk masuk" : "Tekan E untuk masuk";
      const px = b.doorX || b.x + b.w / 2;
      ctx.font = "800 17px system-ui, sans-serif";
      const w = ctx.measureText(isi).width + 28;
      pil(ctx, px - w / 2, b.y + b.h - 108, w, 34, "rgba(8,20,44,0.95)", "#22d3ee");
      teks(ctx, isi, px, b.y + b.h - 90, 17, "#ffffff", "center", 800);
    }
  }
  // Astronot + partikel + HUD + banner + kontrol.
  gambarAstronot(ctx, pemain, view.time || 0);
  gambarPartikel(ctx, view);
  gambarHUD(ctx, view, true);
  gambarBannerPanduan(ctx, view);
  gambarKontrolSentuh(ctx, view);
  gambarToast(ctx, view);
}

// ---------------------------------------------------------------------------
// INTERIOR — latar gambar + dinding potong + satu objek utama + tombol besar.
// ---------------------------------------------------------------------------
function kerangkaInterior(ctx, view, judul, aksen, latar) {
  gambarLatar(ctx, latar, "#0b1026");
  // Dinding belakang panel metal (atas) + dinding depan rendah (bawah).
  ctx.fillStyle = "rgba(15,23,42,0.55)";
  ctx.fillRect(0, 64, VIEW_W, 90);
  ctx.strokeStyle = "rgba(255,255,255,0.15)";
  for (let gx = 40; gx < VIEW_W; gx += 90) {
    ctx.beginPath(); ctx.moveTo(gx, 64); ctx.lineTo(gx, 154); ctx.stroke();
  }
  // Dinding depan setinggi lutut supaya terlihat ke dalam ruangan.
  const grad = ctx.createLinearGradient(0, 620, 0, 720);
  grad.addColorStop(0, "#3f4a5c");
  grad.addColorStop(1, "#141b2a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 620, VIEW_W, 100);
  ctx.fillStyle = aksen;
  ctx.fillRect(0, 620, VIEW_W, 5);
  gambarHUD(ctx, view, false);
  // Judul ruangan di kanan tombol KELUAR, di bawah lencana (berakhir y~114)
  // supaya tidak menumpuk dengan lencana BELUM DIAMANKAN.
  teks(ctx, judul, 200, 140, 26, "#ffffff", "left", 800);
  // Tombol KELUAR besar di kiri bawah judul (tinggi 56px).
  tombol(ctx, "keluar", 16, 116, 170, 56, "◀ KELUAR", "#e2e8f0", true, 19);
}
function layarInteriorRadar(ctx, view) {
  const s = view.state;
  kerangkaInterior(ctx, view, "📡 LABORATORIUM RADAR", "#22d3ee", "assets/interior-radar.jpg");
  const panelInfo = view.panel || {};
  // Daftar planet ditemukan (kiri).
  panel(ctx, 24, 190, 380, 400, "rgba(6,16,32,0.88)", "#22d3ee", 12);
  teks(ctx, "PLANET DITEMUKAN", 44, 216, 18, "#22d3ee", "left", 800);
  PLANETS.forEach((p, i) => {
    const ketemu = (s.discovered || []).includes(p.id);
    const y = 246 + i * 33;
    ctx.fillStyle = ketemu ? p.color : "#475569";
    ctx.beginPath(); ctx.arc(44, y, 7, 0, Math.PI * 2); ctx.fill();
    teks(ctx, ketemu ? p.name : "???", 60, y, 17, ketemu ? "#ffffff" : "#7d8aa0", "left", 700);
    teks(ctx, ketemu ? ("Jarak " + p.distance + " · " + p.resources) : "Belum dipindai", 200, y, 15, "#cfe6ff", "left", 600);
  });
  // Meja holo proyektor bundar di tengah ruangan (objek utama radar).
  const hx = 760, hy = 380;
  ctx.fillStyle = "rgba(6,10,26,0.6)";
  ctx.beginPath(); ctx.ellipse(hx, hy + 90, 190, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#1f2937";
  ctx.beginPath(); ctx.ellipse(hx, hy + 78, 170, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(hx, hy + 78, 170, 22, 0, 0, Math.PI * 2); ctx.stroke();
  // Hologram planet berputar pelan (cincin + bola warna).
  const putar = (view.time || 0) * 0.6;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(putar * 0.2);
  const hg = ctx.createRadialGradient(-18, -20, 6, 0, 0, 62);
  hg.addColorStop(0, "#a5f3fc");
  hg.addColorStop(1, "#0891b2");
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(165,243,252,0.9)";
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(0, 0, 78, 20, -0.35, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = 0.25 + 0.15 * Math.sin((view.time || 0) * 3);
  ctx.fillStyle = "#22d3ee";
  ctx.beginPath();
  ctx.moveTo(hx - 60, hy + 78); ctx.lineTo(hx - 20, hy - 40);
  ctx.lineTo(hx + 20, hy - 40); ctx.lineTo(hx + 60, hy + 78);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
  teks(ctx, "MEJA HOLO — klik PINDAI untuk memindai sektor", hx, hy + 128, 16, "#e8f6ff", "center", 600);
  // Pesan hasil pindai.
  if (panelInfo.scanMsg) {
    panel(ctx, 460, 560, 560, 44, "rgba(6,16,32,0.9)", "#22d3ee", 10);
    teks(ctx, panelInfo.scanMsg, 740, 583, 18, "#ffffff", "center", 700);
  }
  // Tombol PINDAI besar + biaya + tombol atlas.
  const biaya = 40 + 20 * (s.radarLevel || 1);
  tombol(ctx, "pindai", 520, 620, 340, 64, "📡 PINDAI PLANET (" + biaya + " 💰)", "#22d3ee", (s.credits || 0) >= biaya, 20);
  tombol(ctx, "atlas", 880, 620, 200, 64, "★ STAR ATLAS", "#f2c14e", true, 18);
  gambarToast(ctx, view);
}
function layarInteriorHangar(ctx, view) {
  const s = view.state;
  kerangkaInterior(ctx, view, "🚀 HANGAR — LANDASAN", "#facc15", "assets/interior-hangar.jpg");
  const panelInfo = view.panel || {};
  const dipilih = panelInfo.selectedPlanet || null;
  // Kapal rocket.png + pompa BBM di kiri.
  const roket = ambilGambar("assets/rocket.png");
  if (roket) ctx.drawImage(roket, 60, 210, 220, 300);
  else { ctx.fillStyle = "#e2e8f0"; ctx.beginPath(); ctx.moveTo(170, 210); ctx.lineTo(220, 330); ctx.lineTo(120, 330); ctx.closePath(); ctx.fill(); }
  teks(ctx, "KAPAL ZETA-9", 170, 540, 18, "#ffffff", "center", 800);
  // Pompa BBM.
  panel(ctx, 300, 300, 130, 180, "rgba(6,16,32,0.88)", "#facc15", 10);
  teks(ctx, "⛽ BBM", 365, 330, 20, "#facc15", "center", 800);
  teks(ctx, Math.floor(s.fuel) + " / " + (panelInfo.fuelMax || 100), 365, 362, 18, "#fff", "center", 700);
  bilah(ctx, 320, 380, 90, 16, (s.fuel || 0) / (panelInfo.fuelMax || 100), "#22d3ee");
  teks(ctx, "5 💰 / unit", 365, 420, 15, "#cfe6ff", "center", 600);
  // Grid planet 2 kolom x 5 baris (kanan).
  panel(ctx, 470, 190, 560, 340, "rgba(6,16,32,0.88)", "#facc15", 12);
  teks(ctx, "PILIH TUJUAN", 490, 216, 18, "#facc15", "left", 800);
  PLANETS.forEach((p, i) => {
    const kolom = i % 2, baris = Math.floor(i / 2);
    const x = 490 + kolom * 270, y = 236 + baris * 56;
    const ketemu = (s.discovered || []).includes(p.id);
    const aktif = ketemu && dipilih === p.id;
    const warna = aktif ? "#facc15" : ketemu ? "#334155" : "#1e293b";
    panel(ctx, x, y, 250, 48, warna, aktif ? "#fff" : "#475569", 8);
    ctx.fillStyle = ketemu ? p.color : "#475569";
    ctx.beginPath(); ctx.arc(x + 18, y + 24, 8, 0, Math.PI * 2); ctx.fill();
    teks(ctx, ketemu ? p.name : "???", x + 34, y + 25, 17, ketemu ? "#fff" : "#7d8aa0", "left", 700);
    teks(ctx, ketemu ? ("Jarak " + p.distance) : "???", x + 200, y + 25, 15, "#cfe6ff", "left", 600);
    if (ketemu) catatTombol("planet-" + p.id, x, y, 250, 48);
  });
  // Baris jangkauan BBM + tombol aksi.
  const jarak = panelInfo.fuelRange !== undefined ? panelInfo.fuelRange : 0;
  teks(ctx, "Jangkauan BBM: sejauh jarak " + jarak + " dengan BBM saat ini", 470, 556, 18, "#ffffff", "left", 700);
  const planetDipilih = PLANETS.find((p) => p.id === dipilih);
  const bisaTerbang = !!planetDipilih && (panelInfo.canFly || false);
  const alasan = panelInfo.flyReason || (planetDipilih ? "" : "Pilih planet dulu");
  tombol(ctx, "isi-bbm", 470, 580, 250, 64, "⛽ ISI BBM", "#22d3ee", (s.credits || 0) >= 5, 19);
  tombol(ctx, "terbang", 740, 580, 290, 64, "🚀 TERBANG", "#facc15", bisaTerbang, 20);
  if (alasan) teks(ctx, alasan, 470, 668, 16, "#ffb020", "left", 700);
  gambarToast(ctx, view);
}
function layarInteriorMarket(ctx, view) {
  const s = view.state;
  kerangkaInterior(ctx, view, "🛒 PASAR — JUAL KRISTAL AMAN", "#fb923c", "assets/interior-market.jpg");
  // Kios konverter / drop-off di kiri.
  panel(ctx, 40, 220, 220, 260, "rgba(6,16,32,0.88)", "#fb923c", 12);
  ctx.fillStyle = "#fb923c";
  ctx.beginPath(); ctx.moveTo(150, 240); ctx.lineTo(230, 240); ctx.lineTo(230, 300); ctx.lineTo(70, 300); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#7c2d12";
  ctx.fillRect(70, 300, 160, 14);
  teks(ctx, "KIOS", 150, 270, 20, "#fff", "center", 800);
  teks(ctx, "JUAL", 150, 292, 16, "#fff", "center", 800);
  teks(ctx, "Drop-off kristal aman.\nKredit langsung masuk.", 150, 360, 16, "#e8f6ff", "center", 600);
  teks(ctx, "💰 " + Math.floor(s.credits), 150, 440, 24, "#ffd97a", "center", 800);
  // Daftar tier aman.
  panel(ctx, 300, 190, 940, 380, "rgba(6,16,32,0.88)", "#fb923c", 12);
  teks(ctx, "KRISTAL AMAN MILIKMU", 324, 216, 18, "#fb923c", "left", 800);
  let total = 0;
  ROCK_TIERS.forEach((tier, i) => {
    const jumlah = (s.safe || [0, 0, 0, 0, 0])[i] || 0;
    total += jumlah * tier.price;
    const y = 240 + i * 58;
    const g = ambilGambar("assets/" + tier.img);
    if (g) ctx.drawImage(g, 324, y, 44, 44);
    else { ctx.fillStyle = tier.color; ctx.beginPath(); ctx.arc(346, y + 22, 18, 0, Math.PI * 2); ctx.fill(); }
    teks(ctx, tier.name, 384, y + 14, 19, "#ffffff", "left", 800);
    teks(ctx, "x" + jumlah + "  ·  " + tier.price + " 💰 / buah", 384, y + 38, 16, "#cfe6ff", "left", 600);
    teks(ctx, (jumlah * tier.price) + " 💰", 900, y + 22, 19, "#ffd97a", "left", 800);
    tombol(ctx, "jual-" + i, 1000, y + 2, 200, 44, "JUAL", "#fb923c", jumlah > 0, 18);
  });
  teks(ctx, "Total bila dijual semua: " + total + " 💰", 324, 556, 20, "#ffffff", "left", 800);
  tombol(ctx, "jual-semua", 860, 600, 340, 64, "💰 JUAL SEMUA", "#fb923c", total > 0, 20);
  gambarToast(ctx, view);
}
function layarInteriorWorkshop(ctx, view) {
  const s = view.state;
  kerangkaInterior(ctx, view, "🔧 BENGKEL — UPGRADE", "#ef4444", "assets/interior-workshop.jpg");
  // Lengan robot + meja kerja (objek utama, kiri).
  panel(ctx, 40, 220, 260, 300, "rgba(6,16,32,0.88)", "#ef4444", 12);
  ctx.strokeStyle = "#fca5a5";
  ctx.lineWidth = 14;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(120, 480); ctx.lineTo(170, 360); ctx.lineTo(230, 300); ctx.stroke();
  ctx.fillStyle = "#ef4444";
  ctx.beginPath(); ctx.arc(120, 480, 26, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(230, 300, 16, 0, Math.PI * 2); ctx.fill();
  teks(ctx, "LENGAN ROBOT", 170, 250, 18, "#fff", "center", 800);
  teks(ctx, "Meja kerja Zeta", 170, 500, 16, "#cfe6ff", "center", 600);
  // Kartu upgrade Radar.
  kartuUpgrade(ctx, view, 340, 200, 430, 380, "📡 RADAR", "#22d3ee",
    s.radarLevel, 5, "Pindai planet makin jauh", "Biaya: " + 150 * (s.radarLevel || 1) + " 💰",
    150 * (s.radarLevel || 1), "upgrade-radar");
  // Kartu upgrade Kapal.
  kartuUpgrade(ctx, view, 800, 200, 430, 380, "🚀 KAPAL", "#facc15",
    s.shipLevel, 5, "Jangkauan + tangki BBM + hull", "Biaya: " + 200 * (s.shipLevel || 1) + " 💰",
    200 * (s.shipLevel || 1), "upgrade-kapal");
  gambarToast(ctx, view);
}
function kartuUpgrade(ctx, view, x, y, w, h, judul, aksen, level, maks, efek, biayaTeks, biaya, idTombol) {
  const s = view.state;
  panel(ctx, x, y, w, h, "rgba(6,16,32,0.9)", aksen, 14);
  teks(ctx, judul, x + 24, y + 36, 24, aksen, "left", 800);
  teks(ctx, "Level " + level + " / " + maks, x + 24, y + 78, 22, "#ffffff", "left", 800);
  // Pip level.
  for (let i = 0; i < maks; i++) {
    ctx.fillStyle = i < level ? aksen : "#334155";
    ctx.beginPath(); ctx.roundRect(x + 24 + i * 40, y + 100, 32, 14, 7); ctx.fill();
  }
  teks(ctx, efek, x + 24, y + 150, 17, "#cfe6ff", "left", 600);
  teks(ctx, biayaTeks, x + 24, y + 182, 18, "#ffd97a", "left", 700);
  const sudahMaks = level >= maks;
  const kurang = (s.credits || 0) < biaya;
  const label = sudahMaks ? "MAKS ✓" : kurang ? "KREDIT KURANG" : "⬆ UPGRADE";
  tombol(ctx, idTombol, x + 24, y + h - 92, w - 48, 64, label, aksen, !sudahMaks && !kurang, 20);
}

// ---------------------------------------------------------------------------
// PLANET — latar gambar dominan + tanah + batu sprite + cincin progres.
// ---------------------------------------------------------------------------
function planetAktif(view) {
  const w = view.world || {};
  if (w.planet) return w.planet;
  if (w.planetId) return PLANETS.find((p) => p.id === w.planetId) || PLANETS[0];
  if (view.state && view.state.currentPlanet) {
    return PLANETS.find((p) => p.id === view.state.currentPlanet) || PLANETS[0];
  }
  return PLANETS[0];
}
function layarPlanet(ctx, view) {
  const planet = planetAktif(view);
  gambarLatar(ctx, "assets/" + planet.bg, "#0b1026");
  // Tanah planet: pita tanah tema + tekstur garis (bukan lingkaran/kotak besar).
  const grad = ctx.createLinearGradient(0, 560, 0, 720);
  grad.addColorStop(0, planet.color);
  grad.addColorStop(1, "#0b1026");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 560, VIEW_W, 160);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fillRect(0, 560, VIEW_W, 6);
  // Elemen tema kecil di tanah (garis/segitiga kecil, bukan visual utama).
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 10; i++) {
    const ex = 60 + i * 124 + ((i * 37) % 40);
    ctx.beginPath();
    ctx.moveTo(ex, 600 + ((i * 53) % 60));
    ctx.lineTo(ex + 14, 580 + ((i * 53) % 60));
    ctx.lineTo(ex + 28, 600 + ((i * 53) % 60));
    ctx.stroke();
  }
  // Peringatan hazard.
  if (view.hazard && view.hazard.peringatan) {
    panel(ctx, (VIEW_W - 560) / 2, 76, 560, 48, "rgba(120,20,20,0.92)", "#ff5e5e", 12);
    teks(ctx, "⚠ " + (view.hazard.nama || planet.hazardName) + " — menjauh!", VIEW_W / 2, 101, 20, "#ffffff", "center", 800);
  }
  // Nama + hazard planet di bawah lencana (berakhir y~114) supaya tidak
  // tertutup lencana BELUM DIAMANKAN.
  teks(ctx, "🪐 " + planet.name + "  ·  " + planet.theme, 24, 140, 24, "#ffffff", "left", 800);
  teks(ctx, "Hazard: " + planet.hazard, 24, 172, 17, "#ffd97a", "left", 600);
  // Batu-batu (sprite crystal sesuai tier).
  const dunia = view.world || {};
  const daftarBatu = Array.isArray(dunia.rocks) ? dunia.rocks : [];
  const pemain = view.player || { x: 640, y: 620 };
  const labelDipakai = [];
  daftarBatu.forEach((batu, i) => {
    const bx = batu.x !== undefined ? batu.x : 150 + i * 150;
    const by = batu.y !== undefined ? batu.y : 620;
    const tier = ROCK_TIERS[batu.tier || 0] || ROCK_TIERS[0];
    // Cahaya tier di bawah batu.
    ctx.globalAlpha = 0.35 + 0.15 * Math.sin((view.time || 0) * 3 + i);
    ctx.fillStyle = tier.glow || tier.color;
    ctx.beginPath(); ctx.ellipse(bx, by + 8, 34, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    const g = ambilGambar("assets/" + tier.img);
    if (g) ctx.drawImage(g, bx - 27, by - 54, 54, 54);
    else { ctx.fillStyle = tier.color; ctx.beginPath(); ctx.moveTo(bx, by - 54); ctx.lineTo(bx + 22, by); ctx.lineTo(bx - 22, by); ctx.closePath(); ctx.fill(); }
    // Cincin progres menambang di sekitar batu aktif.
    if (view.miner && view.miner.rock === batu && view.miner.progress > 0) {
      const prog = Math.min(1, view.miner.progress);
      ctx.lineWidth = 7;
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.beginPath(); ctx.arc(bx, by - 27, 40, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#4ade80";
      ctx.beginPath(); ctx.arc(bx, by - 27, 40, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2); ctx.stroke();
    }
    // Label nama saat pemain dekat (pil gelap + jarak minimum antar label).
    const jarak = Math.hypot(pemain.x - bx, pemain.y - by);
    if (jarak < 150) {
      const nama = tier.name;
      ctx.font = "700 16px system-ui, sans-serif";
      const w = ctx.measureText(nama).width + 24;
      let lx = bx - w / 2, ly = by - 96 - (labelDipakai.length % 2) * 26;
      // Geser label bila tumpang tindih dengan label sebelumnya.
      for (const l of labelDipakai) {
        if (Math.abs(lx - l.x) < 90 && Math.abs(ly - l.y) < 26) ly = l.y - 30;
      }
      labelDipakai.push({ x: lx, y: ly });
      pil(ctx, lx, ly, w, 28, "rgba(6,10,26,0.88)", tier.color);
      teks(ctx, nama, lx + w / 2, ly + 15, 16, "#ffffff", "center", 700);
    }
  });
  // Astronot + partikel.
  gambarAstronot(ctx, pemain, view.time || 0);
  gambarPartikel(ctx, view);
  // Tombol pulang + HUD ringkas. Tombol di y=200 (di bawah panel MISI yang
  // berakhir y~182) supaya tidak menumpuk dengan panel MISI.
  gambarHUD(ctx, view, false);
  tombol(ctx, "pulang", VIEW_W - 300, 200, 286, 52, "🚀 PULANG KE MARKAS", "#22d3ee", true, 18);
  const petunjuk = isTouch()
    ? "Dekati batu, TAHAN tombol AKSI untuk menambang"
    : "Dekati batu, TAHAN E untuk menambang";
  pil(ctx, (VIEW_W - 560) / 2, 668, 560, 36, "rgba(6,10,26,0.85)", "#22d3ee");
  teks(ctx, petunjuk, VIEW_W / 2, 687, 16, "#ffffff", "center", 700);
  gambarKontrolSentuh(ctx, view);
  gambarToast(ctx, view);
}

// ---------------------------------------------------------------------------
// FLIGHT — luar angkasa, roket, asteroid, api pendorong.
// ---------------------------------------------------------------------------
function layarFlight(ctx, view) {
  gambarLatar(ctx, "assets/bg-space.jpg", "#05081a");
  const f = view.flight || {};
  // Bintang-bintang kecil (pola tetap dari indeks).
  for (let i = 0; i < 90; i++) {
    const sx = (i * 173) % VIEW_W, sy = (i * 97) % 560;
    ctx.globalAlpha = 0.4 + 0.6 * ((i * 7) % 10) / 10;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Garis kecepatan di belakang kapal.
  const kapalX = f.shipX !== undefined ? f.shipX : 640;
  const kapalY = 520;
  ctx.strokeStyle = "rgba(165,243,252,0.5)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const lx = ((kapalX - 120 + i * 40 + (view.time || 0) * 300) % 300 + 300) % 300 + kapalX - 260;
    const ly = 430 + ((i * 67) % 180);
    ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + 46, ly); ctx.stroke();
  }
  // Asteroid.
  const daftar = Array.isArray(f.asteroids) ? f.asteroids : [];
  for (const a of daftar) {
    const g = ambilGambar("assets/asteroid.png");
    const r = a.r || 30;
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.rot || 0);
    if (g) ctx.drawImage(g, -r, -r, r * 2, r * 2);
    else { ctx.fillStyle = "#8d9bb5"; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  // Api pendorong (berkedip) + roket.
  const nyala = 26 + Math.sin((view.time || 0) * 22) * 8;
  ctx.fillStyle = "#fb923c";
  ctx.beginPath();
  ctx.moveTo(kapalX - 18, kapalY + 34);
  ctx.lineTo(kapalX, kapalY + 34 + nyala + 22);
  ctx.lineTo(kapalX + 18, kapalY + 34);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fde68a";
  ctx.beginPath();
  ctx.moveTo(kapalX - 10, kapalY + 34);
  ctx.lineTo(kapalX, kapalY + 34 + nyala);
  ctx.lineTo(kapalX + 10, kapalY + 34);
  ctx.closePath(); ctx.fill();
  const roket = ambilGambar("assets/rocket.png");
  if (roket) ctx.drawImage(roket, kapalX - 34, kapalY - 60, 68, 96);
  else { ctx.fillStyle = "#e2e8f0"; ctx.beginPath(); ctx.moveTo(kapalX, kapalY - 60); ctx.lineTo(kapalX + 26, kapalY + 30); ctx.lineTo(kapalX - 26, kapalY + 30); ctx.closePath(); ctx.fill(); }
  // Bar progres perjalanan + BBM.
  const prog = Math.max(0, Math.min(1, f.progress || 0));
  teks(ctx, f.arahPulang ? "✈ PULANG KE MARKAS ZETA" : "✈ MENUJU " + (planetAktif(view).name || "").toUpperCase(), VIEW_W / 2, 100, 24, "#ffffff", "center", 800);
  bilah(ctx, 340, 122, 600, 20, prog, "#22d3ee");
  teks(ctx, Math.floor(prog * 100) + "%", VIEW_W / 2, 162, 18, "#cfe6ff", "center", 700);
  gambarHUD(ctx, view, false);
  teks(ctx, "Geser kiri-kanan untuk menghindari asteroid!", VIEW_W / 2, 680, 18, "#ffffff", "center", 700);
  gambarToast(ctx, view);
}

// ---------------------------------------------------------------------------
// STAR ATLAS — poster grid 10 planet, terang & padat.
// ---------------------------------------------------------------------------
function layarAtlas(ctx, view) {
  gambarLatar(ctx, "assets/bg-space.jpg", "#05081a");
  ctx.fillStyle = "rgba(6,10,26,0.55)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  teks(ctx, "★ STAR ATLAS — SEKTOR ZETA-9", VIEW_W / 2, 48, 32, "#f2c14e", "center", 800);
  teks(ctx, "Semua planet yang dikenal umat manusia di sektor ini", VIEW_W / 2, 82, 17, "#cfe6ff", "center", 600);
  const s = view.state;
  const cw = 236, ch = 252, gap = 10;
  const x0 = (VIEW_W - (cw * 5 + gap * 4)) / 2, y0 = 108;
  PLANETS.forEach((p, i) => {
    const kolom = i % 5, baris = Math.floor(i / 5);
    const x = x0 + kolom * (cw + gap), y = y0 + baris * (ch + gap);
    const ketemu = (s.discovered || []).includes(p.id);
    panel(ctx, x, y, cw, ch, ketemu ? "rgba(10,20,44,0.92)" : "rgba(10,14,26,0.75)", ketemu ? p.color : "#334155", 12);
    // Header warna tema planet.
    ctx.fillStyle = ketemu ? p.color : "#1e293b";
    ctx.beginPath(); ctx.roundRect(x, y, cw, 54, [12, 12, 0, 0]); ctx.fill();
    teks(ctx, ketemu ? p.name.toUpperCase() : "???", x + cw / 2, y + 28, 22, ketemu ? "#0b1026" : "#64748b", "center", 800);
    teks(ctx, "Jarak " + p.distance, x + 14, y + 82, 16, "#ffd97a", "left", 700);
    teks(ctx, "Tema: " + (ketemu ? p.theme : "???"), x + 14, y + 110, 15, "#e8f6ff", "left", 600);
    teks(ctx, ketemu ? p.resources : "???", x + 14, y + 138, 15, "#cfe6ff", "left", 600);
    teks(ctx, "⚠ " + (ketemu ? p.hazard : "???"), x + 14, y + 166, 15, "#ffb020", "left", 600);
    const dikunjungi = (s.visited || []).includes(p.id);
    teks(ctx, dikunjungi ? "✓ Pernah dikunjungi" : ketemu ? "Ditemukan — belum dikunjungi" : "Belum ditemukan", x + 14, y + 210, 14, dikunjungi ? "#4ade80" : "#9aa5b1", "left", 600);
    // Mini planet: bola warna tema (hiasan kecil kartu, bukan visual utama).
    ctx.fillStyle = ketemu ? p.color : "#334155";
    ctx.beginPath(); ctx.arc(x + cw - 30, y + 82, 14, 0, Math.PI * 2); ctx.fill();
  });
  tombol(ctx, "tutup-atlas", (VIEW_W - 260) / 2, 640, 260, 56, "◀ TUTUP ATLAS", "#f2c14e", true, 19);
  gambarToast(ctx, view);
}

// ---------------------------------------------------------------------------
// RESULT (poster hasil misi) + WIN (menang) + TITLE (judul).
// ---------------------------------------------------------------------------
function layarResult(ctx, view) {
  gambarLatar(ctx, "assets/bg-space.jpg", "#05081a");
  const r = view.result || { title: "HASIL MISI", lines: [] };
  panel(ctx, 290, 90, 700, 480, "rgba(8,18,40,0.95)", "#22d3ee", 18);
  teks(ctx, r.title || "HASIL MISI", VIEW_W / 2, 140, 32, "#f2c14e", "center", 800);
  ctx.fillStyle = "#22d3ee";
  ctx.fillRect(490, 168, 300, 3);
  (r.lines || []).forEach((baris, i) => {
    teks(ctx, baris, VIEW_W / 2, 210 + i * 36, 20, "#ffffff", "center", 600);
  });
  if (r.medals && r.medals.length) {
    teks(ctx, "🏅 Medali baru: " + r.medals.join(", "), VIEW_W / 2, 210 + (r.lines || []).length * 36 + 10, 19, "#4ade80", "center", 800);
  }
  tombol(ctx, "lanjutkan", (VIEW_W - 320) / 2, 500, 320, 64, "LANJUTKAN ▶", "#22d3ee", true, 20);
  gambarToast(ctx, view);
}
function layarWin(ctx, view) {
  gambarLatar(ctx, "assets/title-hero.jpg", "#0b1026");
  ctx.fillStyle = "rgba(6,10,26,0.45)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 240, 80, 800, 500, "rgba(8,18,40,0.95)", "#f2c14e", 20);
  teks(ctx, "🏆 INTI BINTANG DIDAPAT!", VIEW_W / 2, 140, 38, "#f2c14e", "center", 800);
  teks(ctx, "Kamu berhasil mengamankan Inti Bintang pertama!", VIEW_W / 2, 190, 20, "#ffffff", "center", 600);
  const r = view.result || {};
  (r.lines || [
    "Misi utama SELESAI — Sektor Zeta-9 kini mengenal namamu.",
    "Terus jelajahi: masih ada planet dan medali lain menanti.",
  ]).forEach((baris, i) => {
    teks(ctx, baris, VIEW_W / 2, 240 + i * 34, 19, "#e8f6ff", "center", 600);
  });
  if (r.medals && r.medals.length) {
    teks(ctx, "🏅 " + r.medals.join("  ·  "), VIEW_W / 2, 240 + (r.lines || []).length * 34 + 16, 19, "#4ade80", "center", 800);
  }
  tombol(ctx, "lanjut-jelajah", (VIEW_W - 340) / 2, 480, 340, 64, "LANJUT JELAJAH ▶", "#f2c14e", true, 20);
}
function layarTitle(ctx, view) {
  gambarLatar(ctx, "assets/title-hero.jpg", "#0b1026");
  ctx.fillStyle = "rgba(6,10,26,0.35)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  teks(ctx, "JELAJAH BINTANG", VIEW_W / 2, 150, 72, "#ffffff", "center", 800);
  teks(ctx, "RPG EKSPLORASI ANTARIKSA  ·  MARKAS ZETA, SEKTOR ZETA-9", VIEW_W / 2, 205, 20, "#a5f3fc", "center", 700);
  // Lencana mekanik khas — tampil besar di layar judul.
  const isi = "⚠ KRISTAL BELUM DIAMANKAN — kristal hasil tambang bisa HILANG kalau kapal rusak! Pulang = kristal jadi AMAN.";
  ctx.font = "800 19px system-ui, sans-serif";
  const w = Math.min(980, ctx.measureText(isi).width + 40);
  pil(ctx, (VIEW_W - w) / 2, 246, w, 48, "rgba(8,20,44,0.92)", "#ffb020");
  teks(ctx, isi, VIEW_W / 2, 271, 19, "#ffd97a", "center", 800);
  // Astronot + roket sebagai pemanis judul.
  const roket = ambilGambar("assets/rocket.png");
  if (roket) ctx.drawImage(roket, 180, 380, 130, 180);
  gambarAstronot(ctx, { x: 1010, y: 560, dir: -1, phase: 0, moving: false }, view.time || 0);
  tombol(ctx, "mulai", (VIEW_W - 340) / 2, 380, 340, 76, "▶ MULAI MENJELAJAH", "#22d3ee", true, 24);
  teks(ctx, isTouch()
    ? "Joystick kiri untuk jalan · tombol AKSI untuk berinteraksi"
    : "WASD / Panah untuk jalan · E untuk aksi · M untuk STAR ATLAS · Esc untuk kembali",
    VIEW_W / 2, 500, 17, "#e8f6ff", "center", 600);
  teks(ctx, "Pindai planet di RADAR → terbang → tambang → pulang & amankan → jual di PASAR → upgrade di BENGKEL",
    VIEW_W / 2, 532, 16, "#cfe6ff", "center", 600);
  gambarToast(ctx, view);
}

// ---------------------------------------------------------------------------
// Pintu masuk utama render.
// ---------------------------------------------------------------------------
export function render(ctx, view) {
  tombolTerakhir = [];
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  // Getar layar singkat saat tabrakan (dipakai flight & hazard).
  if (view.shake > 0) {
    const s = view.shake;
    ctx.save();
    ctx.translate((Math.random() - 0.5) * s * 14, (Math.random() - 0.5) * s * 14);
  }
  const layar = view.screen || "title";
  if (layar === "title") layarTitle(ctx, view);
  else if (layar === "base") layarBase(ctx, view);
  else if (layar === "interior-radar") layarInteriorRadar(ctx, view);
  else if (layar === "interior-hangar") layarInteriorHangar(ctx, view);
  else if (layar === "interior-market") layarInteriorMarket(ctx, view);
  else if (layar === "interior-workshop") layarInteriorWorkshop(ctx, view);
  else if (layar === "planet") layarPlanet(ctx, view);
  else if (layar === "flight") layarFlight(ctx, view);
  else if (layar === "atlas") layarAtlas(ctx, view);
  else if (layar === "result") layarResult(ctx, view);
  else if (layar === "win") layarWin(ctx, view);
  else layarTitle(ctx, view);
  if (view.shake > 0) ctx.restore();
}

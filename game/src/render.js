// render.js — semua gambar canvas game "Jelajah Bintang" v2.
// Satu file menggambar semua layar: judul, markas, planet, terbang,
// atlas, hasil, menang, HUD, panel, dan kontrol sentuh.
import { VIEW_W, VIEW_H, PLANETS, ROCK_TIERS, SIDE_MISSIONS } from './config.js';
import { BASE_BUILDINGS } from './world.js';
import { FLIGHT_DIST_PX } from './flight.js';
import { missionProgressText } from './missions.js';

// ---------- Utilitas gambar ----------
const cacheGambar = new Map();

// Ambil gambar dari cache, buat baru bila belum ada.
function loadImage(jalur) {
  let img = cacheGambar.get(jalur);
  if (!img) {
    img = new Image();
    img.src = jalur;
    cacheGambar.set(jalur, img);
  }
  return img;
}

// true bila gambar sudah selesai dimuat dan punya ukuran.
function ready(img) {
  return !!img && img.complete && img.naturalWidth > 0;
}

// Gambar biasa di posisi tengah (cx, cy) dengan ukuran w x h.
function drawImg(ctx, jalur, cx, cy, w, h) {
  const img = loadImage(jalur);
  if (!ready(img)) return false;
  ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
  return true;
}

// Gambar menutup seluruh area (crop tengah), false bila belum siap.
function drawImgCover(ctx, jalur, x, y, w, h) {
  const img = loadImage(jalur);
  if (!ready(img)) return false;
  const skala = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * skala;
  const dh = img.naturalHeight * skala;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  return true;
}

// ---------- Utilitas bentuk & teks ----------
// Jalur persegi bersudut membulat.
function rr(ctx, x, y, w, h, r) {
  const jari = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + jari, y);
  ctx.lineTo(x + w - jari, y);
  ctx.arcTo(x + w, y, x + w, y + jari, jari);
  ctx.lineTo(x + w, y + h - jari);
  ctx.arcTo(x + w, y + h, x + w - jari, y + h, jari);
  ctx.lineTo(x + jari, y + h);
  ctx.arcTo(x, y + h, x, y + h - jari, jari);
  ctx.lineTo(x, y + jari);
  ctx.arcTo(x, y, x + jari, y, jari);
  ctx.closePath();
}

// Tulis teks dengan font system-ui.
function text(ctx, isi, x, y, ukuran, warna, align = 'left', weight = 'normal') {
  ctx.font = weight + ' ' + ukuran + 'px system-ui, sans-serif';
  ctx.fillStyle = warna;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(isi, x, y);
}

// Kartu panel: latar gelap transparan + kartu krem berbingkai emas.
function panelCard(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(5, 8, 25, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fdf3d0';
  rr(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#d4a017';
  ctx.stroke();
}

// Tombol chunky; selalu didaftarkan ke view.buttons.
function btn(ctx, view, id, x, y, w, h, label, warna = '#f2c14e', disabled = false) {
  const hover = view.hover && view.hover.id === id;
  ctx.fillStyle = disabled ? '#9aa5b1' : (hover ? '#ffe08a' : warna);
  rr(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#3a2a12';
  ctx.stroke();
  const ukuran = h > 52 ? 22 : 18;
  text(ctx, label, x + w / 2, y + h / 2 + 1, ukuran, disabled ? '#5b6672' : '#2a1e08', 'center', 'bold');
  view.buttons.push({ id, x, y, w, h, disabled });
}

// Bilah progres; blink membuat isi berkedip merah.
function bar(ctx, x, y, w, h, fraksi, warna, blink = false, waktu = 0) {
  const f = Math.max(0, Math.min(1, fraksi));
  ctx.fillStyle = 'rgba(10, 14, 35, 0.85)';
  rr(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (f > 0) {
    let isi = warna;
    if (blink && Math.floor(waktu * 2) % 2 === 0) isi = '#ef4444';
    ctx.fillStyle = isi;
    rr(ctx, x + 2, y + 2, Math.max(h - 4, (w - 4) * f), h - 4, (h - 4) / 2);
    ctx.fill();
  }
}

// Potong teks supaya muat dalam lebar maks (tambah … bila dipotong).
function muatkanTeks(ctx, isi, lebarMaks, ukuran, weight = 'normal') {
  ctx.font = weight + ' ' + ukuran + 'px system-ui, sans-serif';
  if (ctx.measureText(isi).width <= lebarMaks) return { teks: isi, ukuran };
  let u = ukuran;
  while (u > 10 && ctx.measureText(isi).width > lebarMaks) {
    u -= 1;
    ctx.font = weight + ' ' + u + 'px system-ui, sans-serif';
  }
  if (ctx.measureText(isi).width <= lebarMaks) return { teks: isi, ukuran: u };
  let pendek = isi;
  while (pendek.length > 3 && ctx.measureText(pendek + '…').width > lebarMaks) {
    pendek = pendek.slice(0, -1);
  }
  return { teks: pendek + '…', ukuran: u };
}

// ---------- Bone rig astronot ----------
// Gambar satu segmen gambar dengan putaran, membalik bila menghadap kiri.
function segImg(ctx, jalur, x, y, sudut, skala, facing) {
  const img = loadImage(jalur);
  const w = 34 * skala;
  const h = 34 * skala;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sudut);
  ctx.scale(facing, 1);
  if (ready(img)) {
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
  } else {
    ctx.fillStyle = '#a5d8ff';
    ctx.strokeStyle = '#1e3a5f';
    ctx.lineWidth = 2;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeRect(-w / 2, -h / 2, w, h);
  }
  ctx.restore();
}

// Astronot 10 segmen. opts: t, moving, swing (sudut beliung/null),
// facing (1/-1), scale.
export function drawAstronaut(ctx, x, y, opts = {}) {
  const t = opts.t || 0;
  const moving = !!opts.moving;
  const swing = opts.swing !== undefined ? opts.swing : null;
  const facing = opts.facing || 1;
  const s = opts.scale || 1;
  const dasar = 'assets/astro/';

  // Bayangan elips lembut di bawah kaki.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + 52 * s, 26 * s, 7 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Siklus jalan: 4 pose per detik; idle: napas pelan.
  const fase = moving ? t * Math.PI * 2 * 2 : 0;
  const ayunKaki = moving ? Math.sin(fase) * 0.55 : 0;
  const ayunLengan = moving ? Math.sin(fase + Math.PI) * 0.45 : Math.sin(t * 2) * 0.05;
  const napas = 1 + Math.sin(t * (Math.PI * 2 / 3.5)) * 0.02;

  const pinggulY = y + 6 * s;
  const bahuY = y - 22 * s;
  const kepalaY = y - 46 * s;

  // Kaki belakang (kiri) dan depan (kanan).
  segImg(ctx, dasar + 'leg-upper-l.png', x - 6 * s, pinggulY + 12 * s, ayunKaki * 0.6, s, facing);
  segImg(ctx, dasar + 'leg-lower-l.png', x - 6 * s + Math.sin(ayunKaki * 0.6) * 10 * s, pinggulY + 30 * s, ayunKaki * 0.5, s, facing);
  segImg(ctx, dasar + 'leg-upper-r.png', x + 6 * s, pinggulY + 12 * s, -ayunKaki * 0.6, s, facing);
  segImg(ctx, dasar + 'leg-lower-r.png', x + 6 * s + Math.sin(-ayunKaki * 0.6) * 10 * s, pinggulY + 30 * s, -ayunKaki * 0.5, s, facing);

  // Badan (sedikit mengembang saat napas).
  ctx.save();
  ctx.translate(x, bahuY + 8 * s);
  ctx.scale(napas, napas);
  const imgTorso = loadImage(dasar + 'torso.png');
  if (ready(imgTorso)) {
    ctx.drawImage(imgTorso, -20 * s, -20 * s, 40 * s, 40 * s);
  } else {
    ctx.fillStyle = '#a5d8ff';
    ctx.fillRect(-20 * s, -20 * s, 40 * s, 40 * s);
  }
  ctx.restore();

  // Lengan belakang.
  segImg(ctx, dasar + 'arm-upper-l.png', x - 14 * s, bahuY + 4 * s, ayunLengan * 0.7, s, facing);
  segImg(ctx, dasar + 'arm-lower-l.png', x - 20 * s, bahuY + 18 * s, ayunLengan * 0.5, s, facing);

  // Lengan depan: memegang beliung bila sedang menambang.
  if (swing !== null) {
    const px = x + 16 * s * facing;
    const py = bahuY + 6 * s;
    segImg(ctx, dasar + 'arm-upper-r.png', px, py, swing * 0.5, s, facing);
    segImg(ctx, dasar + 'arm-lower-r.png', px + 8 * s * facing, py + 12 * s, swing * 0.5, s, facing);
    // Beliung: gagang coklat + kepala abu-abu melengkung.
    const tanganX = px + 12 * s * facing;
    const tanganY = py + 20 * s;
    ctx.save();
    ctx.translate(tanganX, tanganY);
    ctx.rotate(swing);
    ctx.strokeStyle = '#8b5a2b';
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.moveTo(0, -26 * s);
    ctx.lineTo(0, 26 * s);
    ctx.stroke();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 6 * s;
    ctx.beginPath();
    ctx.arc(0, -26 * s, 16 * s, Math.PI * 0.9, Math.PI * 2.1);
    ctx.stroke();
    ctx.restore();
  } else {
    segImg(ctx, dasar + 'arm-upper-r.png', x + 14 * s, bahuY + 4 * s, -ayunLengan * 0.7, s, facing);
    segImg(ctx, dasar + 'arm-lower-r.png', x + 20 * s, bahuY + 18 * s, -ayunLengan * 0.5, s, facing);
  }

  // Kepala + visor (berkedip singkat tiap ~3,5 detik).
  segImg(ctx, dasar + 'head.png', x, kepalaY, 0, s, facing);
  const siklusKedip = (t % 3.5);
  const berkedip = siklusKedip < 0.12;
  ctx.save();
  ctx.translate(x + 6 * s * facing, kepalaY + 2 * s);
  if (berkedip) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-9 * s, -1.5 * s, 18 * s, 3 * s);
  } else {
    ctx.fillStyle = '#bfe9ff';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------- Partikel ----------
export function drawParticles(ctx, particles) {
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color || '#ffd97a';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size || 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---------- Layar judul ----------
export function drawTitle(ctx, view) {
  view.buttons.length = 0;
  const st = view.state;
  if (!drawImgCover(ctx, 'assets/title-hero.jpg', 0, 0, VIEW_W, VIEW_H)) {
    if (!drawImgCover(ctx, 'assets/bg-space.jpg', 0, 0, VIEW_W, VIEW_H)) {
      ctx.fillStyle = '#2a1a5e';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }
  // Bintang kecil, posisi deterministik dari indeks.
  for (let i = 0; i < 70; i++) {
    const sx = (i * 173 + 41) % VIEW_W;
    const sy = (i * 97 + 23) % 320;
    ctx.globalAlpha = 0.35 + ((i * 37) % 60) / 100;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  text(ctx, 'JELAJAH BINTANG', VIEW_W / 2, 118, 64, '#ffffff', 'center', 'bold');
  text(ctx, 'RPG Eksplorasi Antariksa · Markas Zeta, Sektor Zeta-9', VIEW_W / 2, 168, 22, '#ffd97a', 'center');

  // Banner peringatan mekanik khas.
  ctx.fillStyle = 'rgba(234, 88, 12, 0.92)';
  rr(ctx, VIEW_W / 2 - 330, 196, 660, 46, 12);
  ctx.fill();
  text(ctx, '⚠ Kristal BELUM DIAMANKAN — pulanglah sebelum hilang!', VIEW_W / 2, 220, 20, '#ffffff', 'center', 'bold');

  // Astronot besar kiri + roket kanan.
  drawAstronaut(ctx, 300, 430, { t: view.time, moving: false, swing: null, facing: 1, scale: 2.2 });
  drawImg(ctx, 'assets/rocket.png', 990, 430, 130, 148);

  text(ctx, 'Pindai planet · Terbang · Tambang kristal · Pulang & amankan', VIEW_W / 2, 560, 20, '#e8ecff', 'center');
  if (st && (st.credits > 100 || (st.discovered && st.discovered.length > 2) || (st.stats && st.stats.mined > 0))) {
    text(ctx, 'Lanjutan tersimpan — tekan MULAI untuk melanjutkan', VIEW_W / 2, 588, 16, '#ffd97a', 'center');
  }

  btn(ctx, view, 'start', VIEW_W / 2 - 260, 612, 160, 56, '▶ MULAI', '#f2c14e');
  btn(ctx, view, 'atlas', VIEW_W / 2 - 80, 612, 160, 56, '★ STAR ATLAS', '#38bdf8');
  btn(ctx, view, 'howto', VIEW_W / 2 + 100, 612, 160, 56, '? CARA MAIN', '#4ade80');
}

// ---------- Layar markas ----------
export function drawBase(ctx, view) {
  if (!drawImgCover(ctx, 'assets/bg-base.jpg', 0, 0, VIEW_W, VIEW_H)) {
    ctx.fillStyle = '#7ec8f0';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  const ikon = { radar: '📡', pad: '🚀', market: '🛒', workshop: '🔧' };
  for (const b of BASE_BUILDINGS) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = b.color;
    ctx.stroke();
    text(ctx, ikon[b.id] || '★', b.x, b.y - 34, 40, '#1e293b', 'center');
    text(ctx, b.short, b.x, b.y + 8, 24, '#1e293b', 'center', 'bold');
    text(ctx, b.desc, b.x, b.y + 36, 14, '#475569', 'center');
    if (view.nearBuilding && view.nearBuilding.id === b.id) {
      text(ctx, 'Tekan E / ketuk: ' + b.name, b.x, b.y - b.r - 16, 16, '#0f172a', 'center', 'bold');
    }
  }
  // Roket parkir di dekat landasan.
  drawImg(ctx, 'assets/rocket.png', 640, 150, 54, 62);
  // Tiga astronot NPC supaya markas terasa ramai.
  drawAstronaut(ctx, 420, 480, { t: view.time + 1.3, moving: false, swing: null, facing: -1, scale: 1 });
  drawAstronaut(ctx, 860, 500, { t: view.time, moving: true, swing: null, facing: 1, scale: 1 });
  drawAstronaut(ctx, 180, 560, { t: view.time + 2.7, moving: false, swing: null, facing: 1, scale: 1 });
  // Dua kristal hiasan di kiri-kanan bawah.
  drawImg(ctx, 'assets/crystal-quartz.png', 90, 640, 44, 44);
  drawImg(ctx, 'assets/crystal-rare.png', 1190, 640, 44, 44);

  drawParticles(ctx, view.particles);
  const p = view.player;
  drawAstronaut(ctx, p.x, p.y, { t: view.time, moving: p.moving, swing: null, facing: p.facing, scale: 1 });

  // Banner bawah tengah (di kanan panel LOG, tidak menutupi).
  ctx.fillStyle = 'rgba(10, 14, 35, 0.8)';
  rr(ctx, VIEW_W / 2 - 200, 672, 400, 34, 10);
  ctx.fill();
  text(ctx, 'MARKAS ZETA — dekati bangunan lalu tekan E', VIEW_W / 2, 690, 16, '#ffffff', 'center', 'bold');
}

// ---------- Layar planet ----------
export function drawPlanet(ctx, view) {
  const world = view.world;
  const planet = world.planet;
  const st = view.state;
  if (!drawImgCover(ctx, 'assets/' + planet.bg, 0, 0, VIEW_W, VIEW_H)) {
    ctx.fillStyle = '#1b1440';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  // Peringatan hazard.
  if (world.hazardWarn > 0 && Math.floor(view.time * 4) % 2 === 0) {
    ctx.fillStyle = 'rgba(220, 38, 38, 0.9)';
    rr(ctx, VIEW_W / 2 - 150, 118, 300, 44, 10);
    ctx.fill();
    text(ctx, '⚠ ' + planet.hazardName + ' DATANG!', VIEW_W / 2, 141, 22, '#ffffff', 'center', 'bold');
  }
  if (world.hazardActive > 0) {
    ctx.fillStyle = 'rgba(220, 38, 38, 0.18)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  // Landasan pulang dari logam berlampu.
  const pad = world.pad;
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.ellipse(pad.x, pad.y, 78, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pad.x - 52, pad.y);
  ctx.lineTo(pad.x + 52, pad.y);
  ctx.stroke();
  // Empat lampu tepi berkedip bergantian.
  for (let i = 0; i < 4; i++) {
    const sudut = (i / 4) * Math.PI * 2;
    const lx = pad.x + Math.cos(sudut) * 66;
    const ly = pad.y + Math.sin(sudut) * 20;
    const nyala = Math.floor(view.time * 2 + i) % 2 === 0;
    ctx.fillStyle = nyala ? '#facc15' : '#78350f';
    ctx.beginPath();
    ctx.arc(lx, ly, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.strokeText('🛬 LANDASAN PULANG (E)', pad.x, pad.y - 44);
  ctx.fillStyle = '#1e293b';
  ctx.fillText('🛬 LANDASAN PULANG (E)', pad.x, pad.y - 44);

  // Batu-batu kristal: besar 1,6x + glow radial + pil label.
  for (const rock of world.rocks) {
    if (rock.mined) continue;
    const tier = ROCK_TIERS[rock.tier];
    const naik = Math.sin(view.time * 2 + rock.wobble) * 4;
    const ukuran = rock.size * 1.6;
    // Cahaya lembut radial di belakang batu.
    const glow = ctx.createRadialGradient(rock.x, rock.y + naik, 4, rock.x, rock.y + naik, ukuran);
    glow.addColorStop(0, tier.glow);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(rock.x, rock.y + naik, ukuran, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Sprite kristal; pengganti belah ketupat bila belum siap.
    if (!drawImg(ctx, 'assets/' + tier.img, rock.x, rock.y + naik, ukuran, ukuran)) {
      ctx.fillStyle = tier.color;
      ctx.beginPath();
      ctx.moveTo(rock.x, rock.y + naik - ukuran / 2);
      ctx.lineTo(rock.x + ukuran / 2, rock.y + naik);
      ctx.lineTo(rock.x, rock.y + naik + ukuran / 2);
      ctx.lineTo(rock.x - ukuran / 2, rock.y + naik);
      ctx.closePath();
      ctx.fill();
    }
    // Pil gelap berisi nama tier di atas batu.
    const label = tier.name;
    ctx.font = 'bold 12px system-ui, sans-serif';
    const lebarTeks = ctx.measureText(label).width;
    const lebarPil = lebarTeks + 26;
    const pilX = rock.x - lebarPil / 2;
    const pilY = rock.y + naik - ukuran / 2 - 26;
    ctx.fillStyle = 'rgba(10, 14, 35, 0.78)';
    rr(ctx, pilX, pilY, lebarPil, 20, 10);
    ctx.fill();
    ctx.fillStyle = tier.color;
    ctx.beginPath();
    ctx.arc(pilX + 11, pilY + 10, 4, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, label, pilX + 18, pilY + 11, 12, '#ffffff', 'left', 'bold');
    // Bilah progres menambang di atas batu target.
    if (view.miner && view.miner.target === rock) {
      const prog = view.miner.progress || 0;
      text(ctx, 'Menambang… tahan E', rock.x, pilY - 30, 14, '#ffffff', 'center', 'bold');
      bar(ctx, rock.x - 40, pilY - 18, 80, 10, prog, '#f2c14e');
    }
  }

  drawParticles(ctx, view.particles);
  const p = view.player;
  const sedangMenambang = view.miner && view.miner.target;
  drawAstronaut(ctx, p.x, p.y, {
    t: view.time,
    moving: p.moving,
    swing: sedangMenambang ? view.swingAngle : null,
    facing: p.facing,
    scale: 1,
  });
  // Cincin progres melingkar di atas kepala saat menambang.
  if (sedangMenambang) {
    const prog = view.miner.progress || 0;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 62, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#f2c14e';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 62, 34, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2);
    ctx.stroke();
  } else if (view.nearRock) {
    text(ctx, 'Tahan E untuk menambang', p.x, p.y - 78, 15, '#ffffff', 'center', 'bold');
  }

  // Banner atas tengah (sempit supaya tidak menutupi panel MISI).
  ctx.fillStyle = 'rgba(10, 14, 35, 0.7)';
  rr(ctx, VIEW_W / 2 - 150, 118, 300, 34, 10);
  ctx.fill();
  const muatBanner = muatkanTeks(ctx, planet.name + ' — ' + planet.theme, 280, 17);
  text(ctx, muatBanner.teks, VIEW_W / 2, 136, muatBanner.ukuran, '#ffffff', 'center', 'bold');
}

// ---------- Layar terbang ----------
export function drawFlight(ctx, view) {
  const flight = view.flight;
  const st = view.state;
  if (!drawImgCover(ctx, 'assets/bg-space.jpg', 0, 0, VIEW_W, VIEW_H)) {
    ctx.fillStyle = '#0b1026';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  const kamera = Math.max(0, Math.min(FLIGHT_DIST_PX - VIEW_W, flight.x - 640));

  ctx.save();
  if (flight.shake > 0) {
    ctx.translate((Math.random() - 0.5) * flight.shake * 24, (Math.random() - 0.5) * flight.shake * 24);
  }
  // Bintang latar bergeser pelan mengikuti roket.
  for (let i = 0; i < 60; i++) {
    const bx = ((i * 211 + 53 - kamera * 0.3) % (VIEW_W + 40) + VIEW_W + 40) % (VIEW_W + 40) - 20;
    const by = (i * 131 + 17) % VIEW_H;
    ctx.globalAlpha = 0.4 + ((i * 29) % 50) / 100;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx, by, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Garis neon putus-putus menuju markas.
  const markasX = 40 - kamera;
  const roketX = flight.x - kamera;
  ctx.save();
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 10]);
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(markasX, 360);
  ctx.lineTo(roketX, flight.y);
  ctx.stroke();
  ctx.restore();
  ctx.setLineDash([]);
  text(ctx, '◀ MARKAS ZETA', markasX + 8, 336, 15, '#67e8f9', 'left', 'bold');

  // Speed lines saat roket bergerak cepat.
  const cepat = Math.abs(flight.vx || 0);
  if (cepat > 180) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const ly = (i * 89 + 31) % VIEW_H;
      const lx = ((i * 347 - view.time * 900) % (VIEW_W + 200) + VIEW_W + 200) % (VIEW_W + 200) - 100;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + 60 + cepat * 0.15, ly);
      ctx.stroke();
    }
  }

  // Asteroid: sprite PNG + fallback poligon berkawah.
  const imgAst = loadImage('assets/asteroid.png');
  for (const a of flight.asteroids) {
    const ax = a.x - kamera;
    if (ax < -80 || ax > VIEW_W + 80) continue;
    ctx.save();
    ctx.translate(ax, a.y);
    ctx.rotate(a.rot);
    if (ready(imgAst)) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
      ctx.shadowBlur = 6;
      ctx.drawImage(imgAst, -a.r, -a.r, a.r * 2, a.r * 2);
    } else {
      // Poligon berbatu 8 sisi dengan shading + kawah.
      ctx.fillStyle = '#8d7d6b';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const sudut = (i / 8) * Math.PI * 2;
        const jari = a.r * (0.85 + ((i * 37) % 30) / 100);
        const px = Math.cos(sudut) * jari;
        const py = Math.sin(sudut) * jari;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.beginPath();
      ctx.arc(-a.r * 0.3, a.r * 0.25, a.r * 0.22, 0, Math.PI * 2);
      ctx.arc(a.r * 0.35, -a.r * 0.1, a.r * 0.16, 0, Math.PI * 2);
      ctx.arc(a.r * 0.1, a.r * 0.45, a.r * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, a.r * 0.9, Math.PI * 1.1, Math.PI * 1.6);
      ctx.stroke();
    }
    ctx.restore();
    if (a.hit) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ax, a.y, a.r + 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Jejak api roket (partikel trail).
  for (const titik of flight.trail || []) {
    const alpha = Math.max(0, titik.life / 0.35);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(titik.x - kamera, titik.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Roket + semburan api + asap kritis + kotak kargo.
  const sudutRoket = Math.max(-0.4, Math.min(0.4, (flight.vy || 0) / 500));
  const panjangApi = 34 + Math.sin(view.time * 22) * 10 + (cepat > 100 ? 14 : 0);
  ctx.save();
  ctx.translate(roketX, flight.y);
  ctx.rotate(sudutRoket);
  // Semburan api utama di belakang roket.
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.moveTo(-30, -10);
  ctx.lineTo(-30 - panjangApi, 0);
  ctx.lineTo(-30, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.moveTo(-30, -5);
  ctx.lineTo(-30 - panjangApi * 0.6, 0);
  ctx.lineTo(-30, 5);
  ctx.closePath();
  ctx.fill();
  // Percikan kecil di ujung api.
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = '#fdba74';
    ctx.beginPath();
    ctx.arc(-30 - panjangApi - 6 - i * 7, Math.sin(view.time * 18 + i * 2) * 6, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!drawImg(ctx, 'assets/rocket.png', 0, 0, 60, 68)) {
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.moveTo(30, 0);
    ctx.lineTo(-22, -18);
    ctx.lineTo(-22, 18);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Asap bila BBM atau hull kritis.
  if (st.fuel < 30 || st.hull < 30) {
    for (let i = 0; i < 5; i++) {
      ctx.globalAlpha = 0.5 - i * 0.08;
      ctx.fillStyle = i % 2 ? '#fb923c' : '#94a3b8';
      ctx.beginPath();
      ctx.arc(roketX - 44 - i * 12, flight.y + 14 + Math.sin(view.time * 6 + i) * 5, 5 + i, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Kotak kargo di bawah roket bila ada kristal belum diamankan.
  const kargo = st.unsecured || [0, 0, 0, 0, 0];
  const isiKargo = kargo.reduce((a, b) => a + b, 0);
  if (isiKargo > 0) {
    const kx = roketX - 26;
    const ky = flight.y + 44;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    rr(ctx, kx, ky, 52, 22, 5);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#f2c14e';
    ctx.stroke();
    let titik = 0;
    for (let tier = 0; tier < 5 && titik < 12; tier++) {
      for (let n = 0; n < Math.min(4, kargo[tier]) && titik < 12; n++) {
        const dx = kx + 8 + (titik % 6) * 7;
        const dy = ky + 7 + Math.floor(titik / 6) * 8;
        ctx.fillStyle = ROCK_TIERS[tier].glow;
        ctx.beginPath();
        ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
        ctx.fill();
        titik++;
      }
    }
    const denyut = 0.7 + Math.sin(view.time * 5) * 0.3;
    ctx.globalAlpha = denyut;
    text(ctx, '⚠ BELUM DIAMANKAN: ' + isiKargo, roketX, flight.y - 52, 16, '#fde047', 'center', 'bold');
    ctx.globalAlpha = 1;
  }

  ctx.restore();

  // Panel tujuan (koordinat layar).
  const tujuan = flight.returning ? 'Markas Zeta' : (flight.dest ? flight.dest.name : 'Planet');
  ctx.fillStyle = 'rgba(10, 14, 35, 0.75)';
  rr(ctx, VIEW_W / 2 - 150, 118, 300, 56, 12);
  ctx.fill();
  text(ctx, '✈ Menuju ' + tujuan, VIEW_W / 2, 138, 19, '#ffffff', 'center', 'bold');
  bar(ctx, VIEW_W / 2 - 130, 154, 260, 12, flight.progress || 0, '#38bdf8');
}

// ---------- Layar atlas ----------
export function drawAtlas(ctx, view) {
  const st = view.state;
  if (!drawImgCover(ctx, 'assets/bg-space.jpg', 0, 0, VIEW_W, VIEW_H)) {
    ctx.fillStyle = '#0b1026';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  panelCard(ctx, 70, 36, 1140, 600);
  text(ctx, '★ STAR ATLAS ★', VIEW_W / 2, 78, 32, '#92400e', 'center', 'bold');
  text(ctx, 'Peta bintang Sektor Zeta-9 — 10 planet, jarak, sumber daya, dan bahayanya', VIEW_W / 2, 112, 16, '#57534e', 'center');

  const kartuW = 216;
  const kartuH = 236;
  const awalX = 94;
  const awalY = 136;
  const jarakX = 226;
  const jarakY = 246;
  PLANETS.forEach((planet, i) => {
    const kx = awalX + (i % 5) * jarakX;
    const ky = awalY + Math.floor(i / 5) * jarakY;
    const ditemukan = st.discovered.includes(planet.id);
    const didarati = st.visited.includes(planet.id);
    const butuhLv = Math.ceil(planet.dist / 2);
    ctx.fillStyle = ditemukan ? '#1e293b' : '#0f172a';
    rr(ctx, kx, ky, kartuW, kartuH, 12);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ditemukan ? planet.color : '#334155';
    ctx.stroke();
    if (ditemukan) {
      drawImgCover(ctx, 'assets/' + planet.bg, kx + 6, ky + 6, kartuW - 12, 74);
      ctx.fillStyle = 'rgba(10, 14, 35, 0.55)';
      ctx.fillRect(kx + 6, ky + 6, kartuW - 12, 74);
    } else {
      text(ctx, '🔒 TERKUNCI', kx + kartuW / 2, ky + 42, 18, '#94a3b8', 'center', 'bold');
    }
    text(ctx, planet.dist + '. ' + planet.name, kx + 12, ky + 100, 19, '#ffffff', 'left', 'bold');
    text(ctx, planet.theme, kx + 12, ky + 126, 14, '#cbd5e1', 'left');
    // Teks sumber daya HARUS muat di kartu: ukur lalu kecilkan/potong.
    const isiSumber = 'Jarak ' + planet.dist + ' · ' + planet.resource;
    const muat = muatkanTeks(ctx, isiSumber, kartuW - 24, 13);
    text(ctx, muat.teks, kx + 12, ky + 150, muat.ukuran, '#fde68a', 'left');
    text(ctx, '⚠ ' + planet.hazard, kx + 12, ky + 174, 13, '#fca5a5', 'left');
    let status = 'Butuh Radar lv' + butuhLv;
    let warnaStatus = '#fca5a5';
    if (didarati) { status = '✓ Pernah didarati'; warnaStatus = '#86efac'; }
    else if (ditemukan) { status = '✓ Ditemukan'; warnaStatus = '#86efac'; }
    text(ctx, status, kx + 12, ky + 204, 13, warnaStatus, 'left', 'bold');
  });

  btn(ctx, view, 'atlas-close', VIEW_W / 2 - 90, 648, 180, 48, '✕ TUTUP', '#38bdf8');
}

// ---------- Layar hasil ----------
export function drawResult(ctx, view) {
  const r = view.result;
  if (!drawImgCover(ctx, 'assets/bg-space.jpg', 0, 0, VIEW_W, VIEW_H)) {
    ctx.fillStyle = '#0b1026';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  panelCard(ctx, VIEW_W / 2 - 300, 80, 600, 560);
  const cx = VIEW_W / 2;
  text(ctx, r.title, cx, 130, 34, '#92400e', 'center', 'bold');
  text(ctx, r.subtitle, cx, 168, 17, '#57534e', 'center');
  let y = 214;
  for (const baris of r.lines || []) {
    text(ctx, baris, cx, y, 18, '#1e293b', 'center');
    y += 30;
  }
  if (r.medalsNew && r.medalsNew.length > 0) {
    y += 10;
    text(ctx, '🏅 MEDALI BARU', cx, y, 20, '#92400e', 'center', 'bold');
    y += 28;
    for (const m of r.medalsNew) {
      text(ctx, '★ ' + m.name + ' — ' + m.desc, cx, y, 16, '#1e293b', 'center');
      y += 26;
    }
  }
  if (r.missionsNew && r.missionsNew.length > 0) {
    y += 10;
    text(ctx, '✓ MISI SELESAI', cx, y, 20, '#166534', 'center', 'bold');
    y += 28;
    for (const m of r.missionsNew) {
      text(ctx, '✓ ' + m.name + ' — ' + m.desc, cx, y, 16, '#1e293b', 'center');
      y += 26;
    }
  }
  btn(ctx, view, 'result-continue', cx - 110, 576, 220, 52, 'LANJUTKAN ▶', '#4ade80');
}

// ---------- Layar menang ----------
export function drawWin(ctx, view) {
  const st = view.state;
  if (!drawImgCover(ctx, 'assets/bg-stellara.jpg', 0, 0, VIEW_W, VIEW_H)) {
    ctx.fillStyle = '#2a1a5e';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  panelCard(ctx, VIEW_W / 2 - 350, 110, 700, 500);
  const cx = VIEW_W / 2;
  text(ctx, '🏆 INTI BINTANG DIDAPAT!', cx, 168, 34, '#92400e', 'center', 'bold');
  text(ctx, 'Misi utama selesai — Inti Bintang berhasil diamankan di Markas Zeta!', cx, 204, 17, '#57534e', 'center');
  drawImg(ctx, 'assets/crystal-starcore.png', cx, 290, 100, 100);
  const menit = Math.floor((st.stats.playSeconds || 0) / 60);
  const detik = Math.floor((st.stats.playSeconds || 0) % 60);
  text(ctx, '⏱ Waktu: ' + menit + 'm ' + detik + 'd · ⛏ Batu ditambang: ' + (st.stats.mined || 0), cx, 372, 18, '#1e293b', 'center');
  const medali = Object.keys(st.medals || {}).length;
  text(ctx, '🛡 Kristal diamankan: ' + (st.stats.securedTotal || 0) + ' · 🏅 Medali: ' + medali + '/12', cx, 402, 18, '#1e293b', 'center');
  text(ctx, 'Kamu boleh lanjut menjelajah bebas — semesta masih luas!', cx, 442, 17, '#166534', 'center', 'bold');
  btn(ctx, view, 'win-continue', cx - 120, 500, 240, 52, 'JELAJAH LAGI ▶', '#f2c14e');
}

// ---------- HUD ----------
export function drawHUD(ctx, view) {
  const st = view.state;
  const t = view.time;
  // Bilah atas kiri.
  ctx.fillStyle = 'rgba(10, 14, 35, 0.8)';
  rr(ctx, 12, 10, 760, 96, 12);
  ctx.fill();
  text(ctx, '💰 ' + st.credits, 30, 40, 28, '#fde047', 'left', 'bold');
  text(ctx, 'Radar lv' + st.radarLevel + ' · Kapal lv' + st.shipLevel, 30, 70, 15, '#e8ecff', 'left');
  const medali = Object.keys(st.medals || {}).length;
  text(ctx, '🏅 ' + medali + '/12', 30, 92, 15, '#e8ecff', 'left');
  // BBM + HULL.
  const { fuelMax, hullMax } = fuelHullMaks(st);
  text(ctx, 'BBM', 250, 34, 14, '#e8ecff', 'left', 'bold');
  bar(ctx, 300, 24, 180, 16, st.fuel / fuelMax, '#38bdf8', st.fuel < 30, t);
  text(ctx, Math.floor(st.fuel) + '/' + fuelMax, 488, 33, 14, '#ffffff', 'left');
  text(ctx, 'HULL', 250, 62, 14, '#e8ecff', 'left', 'bold');
  bar(ctx, 300, 52, 180, 16, st.hull / hullMax, '#4ade80', st.hull < 30, t);
  text(ctx, Math.floor(st.hull) + '/' + hullMax, 488, 61, 14, '#ffffff', 'left');
  const aman = (st.safe || [0, 0, 0, 0, 0]).reduce((a, b) => a + b, 0);
  text(ctx, '🛡 Aman: ' + aman, 250, 90, 15, '#e8ecff', 'left');
  // Kolom kanan: timer, lokasi, objective.
  const menit = Math.floor((st.stats.playSeconds || 0) / 60);
  const detik = Math.floor((st.stats.playSeconds || 0) % 60);
  text(ctx, '⏱ ' + menit + ':' + String(detik).padStart(2, '0'), 560, 34, 16, '#ffffff', 'left', 'bold');
  text(ctx, view.planetName || 'Markas Zeta', 560, 60, 16, '#fde047', 'left', 'bold');
  const obj = muatkanTeks(ctx, view.objective || '', 200, 13);
  text(ctx, obj.teks, 560, 86, obj.ukuran, '#e8ecff', 'left');

  // Lencana BELUM DIAMANKAN.
  const belum = (st.unsecured || [0, 0, 0, 0, 0]).reduce((a, b) => a + b, 0);
  const nilai = (st.unsecured || [0, 0, 0, 0, 0]).reduce((a, n, i) => a + n * ROCK_TIERS[i].price, 0);
  const bahaya = st.fuel < 30 || st.hull < 30;
  let latarLencana = 'rgba(10, 14, 35, 0.8)';
  if (belum > 0) {
    if (bahaya) latarLencana = Math.floor(t * 2) % 2 === 0 ? '#dc2626' : '#b91c1c';
    else if (Math.floor(t * 2) % 2 === 0) latarLencana = '#ea580c';
    else latarLencana = '#c2410c';
  }
  ctx.fillStyle = latarLencana;
  rr(ctx, 790, 10, 330, 96, 12);
  ctx.fill();
  if (belum > 0) {
    text(ctx, '⚠ BELUM DIAMANKAN: ' + belum + ' kristal', 806, 38, 18, '#ffffff', 'left', 'bold');
    text(ctx, 'Nilai ' + nilai + ' 💰 — bisa HILANG!', 806, 66, 15, '#ffffff', 'left');
    text(ctx, 'Pulang = kristal jadi AMAN', 806, 90, 15, '#ffffff', 'left');
  } else {
    text(ctx, aman > 0 ? '✓ Semua kristal sudah aman' : '✓ Belum ada kristal yang diamankan', 806, 42, 16, '#ffffff', 'left', 'bold');
    text(ctx, 'Tambang di planet untuk mengisi kargo', 806, 72, 14, '#e8ecff', 'left');
  }

  // Panel MISI di kanan atas, tepat di bawah lencana (latar solid supaya
  // tidak tembus oleh gambar bangunan di belakangnya).
  ctx.fillStyle = '#0f172a';
  rr(ctx, 790, 114, 330, 110, 12);
  ctx.fill();
  text(ctx, '★ MISI', 806, 134, 16, '#f2c14e', 'left', 'bold');
  const utamaSelesai = st.stats && st.stats.starCoreSecured;
  text(ctx, utamaSelesai ? 'Misi utama SELESAI ✓ — jelajah bebas!' : 'Misi utama: amankan Inti Bintang pertama!', 806, 156, 13, '#ffffff', 'left');
  const belumSelesai = SIDE_MISSIONS.filter((m) => !st.missionDone || !st.missionDone[m.id]);
  if (belumSelesai.length === 0) {
    text(ctx, 'Semua misi sampingan selesai ✓', 806, 184, 13, '#86efac', 'left');
  } else {
    let my = 184;
    for (const misi of belumSelesai.slice(0, 2)) {
      text(ctx, misi.name, 806, my, 13, '#e8ecff', 'left');
      bar(ctx, 806, my + 8, 190, 8, (st.missions[misi.id] || 0) / misi.target, '#4ade80');
      text(ctx, missionProgressText(st, misi), 1004, my + 12, 12, '#ffffff', 'left');
      my += 26;
    }
  }

  // Tombol UJI + suara.
  btn(ctx, view, 'test-panel', 1136, 10, 60, 44, 'UJI', '#a55eea');
  btn(ctx, view, 'mute', 1204, 10, 60, 44, st.muted ? '🔇' : '🔊', '#64748b');

  // Log 5 kejadian terakhir.
  ctx.fillStyle = 'rgba(10, 14, 35, 0.8)';
  rr(ctx, 12, 588, 420, 120, 12);
  ctx.fill();
  text(ctx, '📋 LOG PENEMUAN', 28, 606, 15, '#fde047', 'left', 'bold');
  (st.log || []).slice(0, 5).forEach((baris, i) => {
    text(ctx, String(baris).slice(0, 52), 28, 628 + i * 16, 13, '#e8ecff', 'left');
  });

  // Toast tengah.
  if (view.toast && view.toastT > 0) {
    ctx.globalAlpha = Math.max(0, Math.min(1, view.toastT));
    ctx.fillStyle = 'rgba(10, 14, 35, 0.88)';
    rr(ctx, VIEW_W / 2 - 150, 120, 300, 44, 10);
    ctx.fill();
    const muat = muatkanTeks(ctx, view.toast, 280, 17);
    text(ctx, muat.teks, VIEW_W / 2, 143, muat.ukuran, '#ffffff', 'center', 'bold');
    ctx.globalAlpha = 1;
  }
}

// Tangki + hull maks tanpa impor state (rumus dari config).
function fuelHullMaks(st) {
  // Diimpor malas lewat config di bawah: gunakan tabel lokal agar tidak
  // ada ketergantungan melingkar — nilai sama dengan config.
  const tangki = [100, 140, 180, 230, 300];
  const hull = [100, 120, 140, 165, 200];
  const lv = Math.max(1, Math.min(5, st.shipLevel || 1));
  return { fuelMax: tangki[lv - 1], hullMax: hull[lv - 1] };
}

// ---------- Kontrol sentuh ----------
export function drawTouch(ctx, view, input) {
  if (!input || !input.touchMode) return;
  const joy = input.joy || { x: 0, y: 0, active: false };
  // Joystick virtual kiri bawah.
  const jx = 120;
  const jy = 600;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.beginPath();
  ctx.arc(jx, jy, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.arc(jx + joy.x * 34, jy + joy.y * 34, 24, 0, Math.PI * 2);
  ctx.fill();
  // Tombol AKSI kanan bawah.
  ctx.fillStyle = input.actionHeld ? '#f97316' : '#38bdf8';
  ctx.beginPath();
  ctx.arc(1160, 600, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  text(ctx, 'AKSI', 1160, 602, 20, '#ffffff', 'center', 'bold');
}

// ---------- Panel overlay ----------
export function drawPanel(ctx, view) {
  const st = view.state;
  const panel = view.panel;
  if (!panel) return;
  const cx = VIEW_W / 2 - 360;
  const cy = 80;
  panelCard(ctx, cx, cy, 720, 560);
  const tengah = VIEW_W / 2;
  const pesan = view.panelMsg;

  if (panel === 'howto') {
    text(ctx, '? CARA MAIN', tengah, cy + 40, 28, '#92400e', 'center', 'bold');
    const baris = [
      'Gerak: WASD / panah / joystick (sentuh kiri layar).',
      'Tahan E (atau tombol AKSI) untuk menambang kristal.',
      '1. Lab Radar: pindai planet baru dengan kredit.',
      '2. Landasan: terbang ke planet, hindari asteroid!',
      '3. Di planet: tambang kristal — hasilnya BELUM DIAMANKAN.',
      '4. Pulang ke markas lewat Landasan = kristal jadi AMAN.',
      '5. Pasar: jual kristal AMAN untuk dapat kredit.',
      '6. Bengkel: upgrade Radar & Kapal, perbaiki hull.',
      'Peringatan: BBM atau hull habis = kristal BELUM DIAMANKAN HILANG!',
      'Misi utama: amankan Inti Bintang dari planet jarak 9–10.',
      'Kristal langka ada di planet yang makin jauh!',
    ];
    baris.forEach((b, i) => text(ctx, b, tengah, cy + 86 + i * 30, 16, '#1e293b', 'center'));
    btn(ctx, view, 'panel-close', tengah - 90, cy + 480, 180, 48, 'MENGERTI ✓', '#4ade80');
    return;
  }

  if (panel === 'radar') {
    text(ctx, '📡 LABORATORIUM RADAR', tengah, cy + 40, 28, '#92400e', 'center', 'bold');
    const biaya = 40 + 20 * st.radarLevel;
    text(ctx, 'Radar lv' + st.radarLevel + ' · Jangkauan: planet jarak ≤ ' + [2, 4, 6, 8, 10][st.radarLevel - 1], tengah, cy + 76, 17, '#1e293b', 'center');
    text(ctx, 'Biaya pindai: ' + biaya + ' 💰 · Kreditmu: ' + st.credits, tengah, cy + 102, 16, '#57534e', 'center');
    let y = cy + 132;
    for (const planet of PLANETS) {
      const ketemu = st.discovered.includes(planet.id);
      text(ctx, (ketemu ? '✓ ' : '🔒 ') + planet.dist + '. ' + planet.name + ' — ' + planet.theme + ' (jarak ' + planet.dist + ')', tengah, y, 15, ketemu ? '#166534' : '#94a3b8', 'center');
      y += 24;
    }
    btn(ctx, view, 'scan', tengah - 230, cy + 400, 220, 48, 'PINDAI (' + biaya + ' 💰)', '#38bdf8', st.credits < biaya);
    btn(ctx, view, 'panel-close', tengah + 10, cy + 400, 220, 48, '✕ TUTUP', '#9aa5b1');
    if (pesan) {
      ctx.fillStyle = 'rgba(10, 14, 35, 0.8)';
      rr(ctx, tengah - 300, cy + 462, 600, 36, 8);
      ctx.fill();
      text(ctx, pesan, tengah, cy + 481, 15, '#ffffff', 'center');
    }
    return;
  }

  if (panel === 'pad') {
    text(ctx, '🚀 LANDASAN PESAWAT', tengah, cy + 40, 28, '#92400e', 'center', 'bold');
    const { fuelMax } = fuelHullMaks(st);
    const jangkauanKapal = [2, 4, 6, 8, 10][st.shipLevel - 1];
    text(ctx, 'Kapal lv' + st.shipLevel + ' · Jangkauan kapal: jarak ≤ ' + jangkauanKapal + ' · BBM ' + Math.floor(st.fuel) + '/' + fuelMax, tengah, cy + 76, 16, '#1e293b', 'center');
    const jangkauanBBM = Math.floor(st.fuel / 10);
    text(ctx, 'Jangkauan BBM: dengan BBM ' + Math.floor(st.fuel) + ' kamu bisa sampai planet jarak ≤ ' + jangkauanBBM + ' — planet yang lebih jauh butuh isi BBM dulu.', tengah, cy + 104, 14, '#92400e', 'center');
    const tujuan = PLANETS.filter((p) => st.discovered.includes(p.id) && p.dist <= jangkauanKapal);
    if (tujuan.length === 0) {
      text(ctx, 'Belum ada planet dalam jangkauan kapal.', tengah, cy + 170, 17, '#57534e', 'center');
    } else {
      // Semua tujuan dalam jangkauan ditampilkan (2 kolom x 5 baris,
      // baris rapat) supaya planet jauh pun bisa diterbangi — misi utama
      // butuh Inti Bintang dari planet jarak 9-10.
      const tampil = tujuan.slice(0, 10);
      let y = cy + 140;
      tampil.forEach((planet, i) => {
        const kolom = i % 2;
        const barisIdx = Math.floor(i / 2);
        const kx = tengah - 320 + kolom * 330;
        const ky = y + barisIdx * 46;
        ctx.fillStyle = '#fffbeb';
        rr(ctx, kx, ky, 310, 40, 10);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = planet.color;
        ctx.stroke();
        text(ctx, planet.name + ' — ' + planet.theme, kx + 12, ky + 14, 15, '#1e293b', 'left', 'bold');
        text(ctx, 'butuh BBM ' + planet.dist * 10, kx + 12, ky + 32, 13, '#57534e', 'left');
        btn(ctx, view, 'fly-' + planet.id, kx + 196, ky + 2, 104, 36, 'TERBANG ✈', '#f2c14e', st.fuel < planet.dist * 10);
      });
      if (tujuan.length > 10) {
        text(ctx, '…dan ' + (tujuan.length - 10) + ' planet lagi dalam jangkauan.', tengah, y + 5 * 46 + 8, 13, '#57534e', 'center');
      }
    }
    const kekurangan = fuelMax - Math.floor(st.fuel);
    const biayaBBM = kekurangan * 5;
    const yBawah = cy + 400;
    btn(ctx, view, 'refuel', tengah - 320, yBawah, 300, 48, '⛽ ISI BBM PENUH (' + biayaBBM + ' 💰)', '#4ade80', kekurangan <= 0 || st.credits < biayaBBM);
    btn(ctx, view, 'panel-close', tengah + 20, yBawah, 300, 48, '✕ TUTUP', '#9aa5b1');
    if (pesan) {
      ctx.fillStyle = 'rgba(10, 14, 35, 0.8)';
      rr(ctx, tengah - 300, yBawah + 60, 600, 36, 8);
      ctx.fill();
      text(ctx, pesan, tengah, yBawah + 79, 15, '#ffffff', 'center');
    }
    return;
  }

  if (panel === 'market') {
    text(ctx, '🛒 PASAR', tengah, cy + 40, 28, '#92400e', 'center', 'bold');
    text(ctx, 'Hanya kristal AMAN yang bisa dijual di sini.', tengah, cy + 76, 16, '#57534e', 'center');
    let total = 0;
    let y = cy + 112;
    ROCK_TIERS.forEach((tier, i) => {
      const jumlah = st.safe[i] || 0;
      const nilai = jumlah * tier.price;
      total += nilai;
      text(ctx, tier.name + ' — ' + jumlah + ' × ' + tier.price + ' = ' + nilai + ' 💰', tengah - 300, y, 17, '#1e293b', 'left');
      btn(ctx, view, 'sell-' + i, tengah + 180, y - 18, 120, 36, 'JUAL', '#4ade80', jumlah <= 0);
      y += 48;
    });
    text(ctx, 'Total semua: ' + total + ' 💰', tengah, y + 8, 19, '#92400e', 'center', 'bold');
    btn(ctx, view, 'sell-all', tengah - 230, y + 44, 220, 48, 'JUAL SEMUA (' + total + ' 💰)', '#f2c14e', total <= 0);
    btn(ctx, view, 'panel-close', tengah + 10, y + 44, 220, 48, '✕ TUTUP', '#9aa5b1');
    if (pesan) {
      ctx.fillStyle = 'rgba(10, 14, 35, 0.8)';
      rr(ctx, tengah - 300, y + 108, 600, 36, 8);
      ctx.fill();
      text(ctx, pesan, tengah, y + 127, 15, '#ffffff', 'center');
    }
    return;
  }

  if (panel === 'workshop') {
    text(ctx, '🔧 BENGKEL', tengah, cy + 40, 28, '#92400e', 'center', 'bold');
    text(ctx, 'Kredit: ' + st.credits + ' 💰', tengah, cy + 76, 17, '#1e293b', 'center');
    const biayaRadar = 150 * st.radarLevel;
    const biayaKapal = 200 * st.shipLevel;
    const { fuelMax, hullMax } = fuelHullMaks(st);
    // Bagian Radar.
    text(ctx, '📡 RADAR — lv' + st.radarLevel + ' · Jangkauan jarak ≤ ' + [2, 4, 6, 8, 10][st.radarLevel - 1], tengah, cy + 122, 17, '#1e293b', 'center');
    if (st.radarLevel < 5) {
      text(ctx, 'Berikutnya: jangkauan jarak ≤ ' + [2, 4, 6, 8, 10][st.radarLevel], tengah, cy + 148, 15, '#57534e', 'center');
      btn(ctx, view, 'up-radar', tengah - 140, cy + 168, 280, 46, 'UPGRADE RADAR (' + biayaRadar + ' 💰)', '#38bdf8', st.credits < biayaRadar);
    } else {
      text(ctx, 'Radar sudah MAKS ✓', tengah, cy + 148, 16, '#166534', 'center', 'bold');
    }
    // Bagian Kapal.
    text(ctx, '🚀 KAPAL — lv' + st.shipLevel + ' · Tangki ' + fuelMax + ' · Hull maks ' + hullMax, tengah, cy + 248, 17, '#1e293b', 'center');
    if (st.shipLevel < 5) {
      const tangkiBaru = [100, 140, 180, 230, 300][st.shipLevel];
      const hullBaru = [100, 120, 140, 165, 200][st.shipLevel];
      text(ctx, 'Berikutnya: tangki ' + tangkiBaru + ' · hull maks ' + hullBaru, tengah, cy + 274, 15, '#57534e', 'center');
      btn(ctx, view, 'up-ship', tengah - 140, cy + 294, 280, 46, 'UPGRADE KAPAL (' + biayaKapal + ' 💰)', '#f2c14e', st.credits < biayaKapal);
    } else {
      text(ctx, 'Kapal sudah MAKS ✓', tengah, cy + 274, 16, '#166534', 'center', 'bold');
    }
    const biayaPerbaiki = Math.ceil((hullMax - st.hull) * 2);
    btn(ctx, view, 'repair', tengah - 320, cy + 380, 300, 48, '🔧 PERBAIKI KAPAL (' + biayaPerbaiki + ' 💰)', '#fb923c', st.hull >= hullMax || st.credits < biayaPerbaiki);
    btn(ctx, view, 'panel-close', tengah + 20, cy + 380, 300, 48, '✕ TUTUP', '#9aa5b1');
    if (pesan) {
      ctx.fillStyle = 'rgba(10, 14, 35, 0.8)';
      rr(ctx, tengah - 300, cy + 442, 600, 36, 8);
      ctx.fill();
      text(ctx, pesan, tengah, cy + 461, 15, '#ffffff', 'center');
    }
    return;
  }

  if (panel === 'test') {
    text(ctx, '🧪 PANEL UJI', tengah, cy + 40, 28, '#92400e', 'center', 'bold');
    text(ctx, 'Panel pengembang — untuk menguji game dengan cepat.', tengah, cy + 76, 16, '#57534e', 'center');
    btn(ctx, view, 'test-credits', tengah - 280, cy + 120, 260, 48, '+1000 KREDIT', '#a55eea');
    btn(ctx, view, 'test-max', tengah + 20, cy + 120, 260, 48, 'UPGRADE MAKS (Radar+Kapal)', '#a55eea');
    btn(ctx, view, 'test-scan', tengah - 280, cy + 186, 260, 48, 'PINDAI GRATIS', '#a55eea');
    btn(ctx, view, 'test-speed', tengah + 20, cy + 186, 260, 48, 'JALAN CEPAT: ' + (st.fastWalk ? 'ON' : 'OFF'), '#a55eea');
    btn(ctx, view, 'test-fuel', tengah - 280, cy + 252, 260, 48, 'ISI BBM + HULL PENUH', '#a55eea');
    btn(ctx, view, 'panel-close', tengah + 20, cy + 252, 260, 48, '✕ TUTUP', '#9aa5b1');
    if (pesan) {
      ctx.fillStyle = 'rgba(10, 14, 35, 0.8)';
      rr(ctx, tengah - 300, cy + 330, 600, 36, 8);
      ctx.fill();
      text(ctx, pesan, tengah, cy + 349, 15, '#ffffff', 'center');
    }
    return;
  }
}

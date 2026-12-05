// main.js — loop game Jelajah Bintang v3 (glue).
// Tugas file ini: baca input -> gerak pemain + collision -> aksi -> misi/medali
// -> simpan berkala -> gambar lewat render.js. Logika aturan (pindai, terbang,
// tambang, misi) tinggal di modul Builder A; file ini yang mengorkestranya.
//
// Pilihan yang diambil saat spec kurang rinci (dicatat untuk koordinator):
// - Jalur jalan markas: kaki pemain dijepit Y 500..620 (pita dek metal).
// - Collision: bangunan AABB padat; dorong keluar sumbu penetrasi terkecil,
//   tapi sumbu vertikal SELALU mendorong ke bawah (pemain tidak boleh naik atap).
// - BBM pulang-pergi: jarak * 10 per arah (lihat fuelRange di world.js).
// - Flight: hasil akhir (arrived/crashed) otoritas updateFlight; main hanya
//   menggerakkan visual kapal + asteroid hiasan dan timer pengaman 12 detik.

import { VIEW_W, VIEW_H, BUILDINGS, PLANETS, ROCK_TIERS, LEVEL } from "./config.js";
import { newGame, loadGame, saveGame, secureAll, loseUnsecured, addMedal } from "./state.js";
import { buildWorld, scanPlanet, canReach, fuelRange } from "./world.js";
import { startMining, updateMining } from "./mining.js";
import { startFlight, updateFlight } from "./flight.js";
import { checkMissions, missionProgress } from "./missions.js";
import { input, isTouch, bindInput, endFrame } from "./input.js";
import { sfx, setMuted, isMuted } from "./audio.js";
import { stageShot } from "./shots.js";
import { render, daftarTombol } from "./render.js";

// ---------------------------------------------------------------------------
// Elemen halaman + canvas.
// ---------------------------------------------------------------------------
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const promptPutar = document.getElementById("rotate-prompt");

// ---------------------------------------------------------------------------
// State permainan (dirangkai dari modul Builder A).
// ---------------------------------------------------------------------------
let state = loadGame();
if (!state) state = newGame();
let screen = "title";
let layarSebelumAtlas = "base";
let beku = false; // mode screenshot: bekukan layar, jangan update.

const pemain = { x: 640, y: 560, dir: 1, phase: 0, moving: false };
let world = null;            // dunia planet aktif dari buildWorld(state)
let flight = null;           // status terbang dari startFlight(state, planet)
let flightArahPulang = false;
let flightPlanet = null;
let flightT = 0;
let miner = { rock: null, progress: 0, aktif: false };
let panel = { selectedPlanet: null, scanMsg: "", flyReason: "", fuelMax: 100, fuelRange: 0, canFly: false };
let result = null;
let particles = [];
let toast = "";
let toastT = 0;
let waktu = 0;
let shake = 0;
let pintuDekat = null;       // id bangunan yang pintunya sedang didekati
let hazardT = 0;             // pewaktu hazard planet
let hazard = { peringatan: false, nama: "" };
let simpanT = 0;
let tapTertunda = null;      // tap/klik yang menunggu diproses frame berikut
let sudahMenang = !!(state.missions && state.missions.utama);

function tampilToast(pesan, detik = 3) {
  toast = pesan;
  toastT = detik;
}
function tambahPartikel(x, y, warna, jumlah = 6) {
  for (let i = 0; i < jumlah; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 90, vy: -Math.random() * 70 - 20,
      life: 0.6, maxLife: 0.6, size: 2 + Math.random() * 3, color: warna,
    });
  }
}
function cekMisiDanMedali() {
  const baru = checkMissions(state) || [];
  for (const m of baru) {
    const nama = typeof m === "string" ? m : (m.name || m.nama || m.id || "Misi");
    tampilToast("🏅 " + nama + " selesai!");
    sfx("medal");
  }
  return baru;
}
function simpan() { try { saveGame(state); } catch (e) { /* abaikan gagal simpan */ } }

// ---------------------------------------------------------------------------
// fitCanvas + overlay putar HP.
// ---------------------------------------------------------------------------
function fitCanvas() {
  const skala = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = Math.floor(VIEW_W * skala) + "px";
  canvas.style.height = Math.floor(VIEW_H * skala) + "px";
  const portrait = window.innerHeight > window.innerWidth;
  if (promptPutar) promptPutar.classList.toggle("tampil", portrait);
}
window.addEventListener("resize", fitCanvas);
window.addEventListener("orientationchange", fitCanvas);

// ---------------------------------------------------------------------------
// Tap/klik di canvas -> koordinat logis 1280x720.
// ---------------------------------------------------------------------------
function keKoordinatLogis(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) / r.width) * VIEW_W,
    y: ((e.clientY - r.top) / r.height) * VIEW_H,
  };
}
canvas.addEventListener("pointerdown", (e) => {
  tapTertunda = keKoordinatLogis(e);
});

// Keyboard tambahan (input.js menangani gerak + E; di sini Esc/M/Enter).
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") keluarLayar();
  if ((e.key === "m" || e.key === "M") && (screen === "base" || screen === "atlas")) {
    bukaAtlas();
  }
  if (e.key === "Enter" && screen === "title") mulaiGame();
});
window.addEventListener("beforeunload", simpan);

// ---------------------------------------------------------------------------
// Transisi layar.
// ---------------------------------------------------------------------------
function mulaiGame() {
  screen = "base";
  pemain.x = 640; pemain.y = 560;
  sfx("click");
}
function masukInterior(bangunan) {
  screen = bangunan.interior;
  panel.scanMsg = "";
  panel.flyReason = "";
  hitungHangar();
  sfx("click");
}
function keluarLayar() {
  if (screen === "atlas") { screen = layarSebelumAtlas; return; }
  if (screen === "result") { screen = "base"; return; }
  if (screen === "win") { screen = "base"; return; }
  if (screen && screen.startsWith("interior-")) {
    // Kembali ke markas, pemain muncul di depan pintu bangunan itu.
    const b = BUILDINGS.find((x) => x.interior === screen);
    if (b) {
      pemain.x = b.doorX || b.x + b.w / 2;
      pemain.y = 560;
    }
    screen = "base";
    sfx("click");
  }
}
function bukaAtlas() {
  if (screen === "atlas") { screen = layarSebelumAtlas; return; }
  layarSebelumAtlas = screen;
  screen = "atlas";
  sfx("click");
}

// ---------------------------------------------------------------------------
// Hanggar: hitung jangkauan BBM + kelayakan terbang (dipakai render + aksi).
// ---------------------------------------------------------------------------
function hitungHangar() {
  // LEVEL.fuelTank diindeks level-1 (level 1 -> indeks 0 = 100).
  const maks = (LEVEL && LEVEL.fuelTank && LEVEL.fuelTank[state.shipLevel - 1]) || 100;
  panel.fuelMax = maks;
  panel.fuelRange = fuelRange(state);
  const p = PLANETS.find((x) => x.id === panel.selectedPlanet);
  if (!p) { panel.canFly = false; panel.flyReason = "Pilih planet dulu"; return; }
  if (!canReach(state, p)) {
    panel.canFly = false;
    panel.flyReason = "Kapal belum sampai — upgrade Kapal di Bengkel";
    return;
  }
  const butuh = p.distance * 10 * 2; // pulang-pergi, 10 BBM per jarak per arah
  if (state.fuel < butuh) {
    panel.canFly = false;
    panel.flyReason = "BBM kurang — butuh " + butuh + ", isi BBM dulu";
    return;
  }
  panel.canFly = true;
  panel.flyReason = "";
}

// ---------------------------------------------------------------------------
// Aksi interior (tombol-tombol yang diklik).
// ---------------------------------------------------------------------------
function aksiPindai() {
  const hasil = scanPlanet(state);
  if (hasil && hasil.ok && hasil.planet) {
    panel.scanMsg = "Planet baru ditemukan: " + hasil.planet.name + "!";
    sfx("medal");
  } else {
    // Tanpa toast: panel scanMsg sudah menampilkan pesan, toast hanya
    // menduplikasi dan menutupi tombol PINDAI selama 3 detik.
    panel.scanMsg = (hasil && hasil.reason) || "Tidak ada planet baru — coba lagi";
  }
  cekMisiDanMedali();
  simpan();
}
function aksiIsiBBM() {
  const maks = panel.fuelMax;
  const kurang = Math.max(0, Math.floor(maks - state.fuel));
  if (kurang <= 0) { tampilToast("Tangki BBM sudah penuh"); return; }
  const mampu = Math.floor(state.credits / 5);
  const isi = Math.min(kurang, mampu);
  if (isi <= 0) { tampilToast("Kredit kurang untuk isi BBM"); return; }
  state.fuel += isi;
  state.credits -= isi * 5;
  tampilToast("⛽ BBM +" + isi + " (biaya " + isi * 5 + " 💰)");
  sfx("pickup");
  hitungHangar();
  simpan();
}
function aksiTerbang() {
  const p = PLANETS.find((x) => x.id === panel.selectedPlanet);
  if (!p || !panel.canFly) { tampilToast(panel.flyReason || "Belum bisa terbang"); return; }
  mulaiTerbang(p, false);
}
function mulaiTerbang(planet, pulang) {
  flightPlanet = planet;
  flightArahPulang = pulang;
  flightT = 0;
  // buildWorld membaca state.currentPlanet — set sebelum terbang supaya
  // dunia planet yang dibangun adalah planet tujuan, bukan Verdia.
  if (!pulang) state.currentPlanet = planet.id;
  flight = startFlight(state, planet, pulang ? "home" : "out") || {};
  flight.arahPulang = pulang;
  // Supaya render tahu tujuan selama terbang (judul flight + nama planet).
  world = { planet, planetId: planet.id, rocks: [] };
  screen = "flight";
  sfx("launch");
}
function aksiJualTier(i) {
  const jumlah = (state.safe[i] || 0);
  if (jumlah <= 0) return;
  const dapat = jumlah * ROCK_TIERS[i].price;
  state.safe[i] = 0;
  state.credits += dapat;
  state.stats.creditsEarned = (state.stats.creditsEarned || 0) + dapat;
  if (i === 0) state.stats.ironSold = (state.stats.ironSold || 0) + jumlah;
  tampilToast("💰 Terjual " + jumlah + " " + ROCK_TIERS[i].name + " = " + dapat + " 💰");
  sfx("pickup");
  cekMisiDanMedali();
  simpan();
}
function aksiJualSemua() {
  let total = 0;
  const besi = state.safe[0] || 0;
  state.safe.forEach((n, i) => { total += (n || 0) * ROCK_TIERS[i].price; state.safe[i] = 0; });
  if (total <= 0) { tampilToast("Tidak ada kristal aman untuk dijual"); return; }
  state.credits += total;
  state.stats.creditsEarned = (state.stats.creditsEarned || 0) + total;
  state.stats.ironSold = (state.stats.ironSold || 0) + besi;
  tampilToast("💰 Terjual semua = " + total + " 💰");
  sfx("pickup");
  cekMisiDanMedali();
  simpan();
}
function aksiUpgrade(jenis) {
  const levelSekarang = jenis === "radar" ? state.radarLevel : state.shipLevel;
  if (levelSekarang >= 5) { tampilToast("Sudah level MAKS"); return; }
  const biaya = (jenis === "radar" ? 150 : 200) * levelSekarang;
  if (state.credits < biaya) { tampilToast("Kredit kurang — butuh " + biaya + " 💰"); return; }
  state.credits -= biaya;
  if (jenis === "radar") state.radarLevel += 1; else state.shipLevel += 1;
  tampilToast("⬆ " + (jenis === "radar" ? "Radar" : "Kapal") + " naik ke level " + (levelSekarang + 1) + "!");
  sfx("medal");
  cekMisiDanMedali();
  simpan();
}

// ---------------------------------------------------------------------------
// Tap pada tombol (dari daftarTombol render.js) + tap pintu di markas.
// ---------------------------------------------------------------------------
function prosesTap(tap) {
  const daftar = daftarTombol();
  for (const t of daftar) {
    if (tap.x >= t.x && tap.x <= t.x + t.w && tap.y >= t.y && tap.y <= t.y + t.h) {
      tanganiTombol(t.id);
      return;
    }
  }
  // Tap pintu bangunan di markas = masuk interior.
  if (screen === "base") {
    for (const b of BUILDINGS) {
      const dx = b.doorX || b.x + b.w / 2;
      const dy = b.doorY !== undefined ? b.doorY : b.y + b.h;
      if (Math.abs(tap.x - dx) < 60 && tap.y > dy - 120 && tap.y < dy + 140) {
        masukInterior(b);
        return;
      }
    }
  }
}
function tanganiTombol(id) {
  if (id === "mulai") { mulaiGame(); return; }
  if (id === "mute") { setMuted(!isMuted()); return; }
  if (id === "atlas") { bukaAtlas(); return; }
  if (id === "tutup-atlas") { screen = layarSebelumAtlas; return; }
  if (id === "keluar") { keluarLayar(); return; }
  if (id === "pindai") { aksiPindai(); return; }
  if (id === "isi-bbm") { aksiIsiBBM(); return; }
  if (id === "terbang") { aksiTerbang(); return; }
  if (id === "jual-semua") { aksiJualSemua(); return; }
  if (id === "upgrade-radar") { aksiUpgrade("radar"); return; }
  if (id === "upgrade-kapal") { aksiUpgrade("kapal"); return; }
  if (id === "pulang") {
    const planet = planetAktif();
    if (planet) mulaiTerbang(planet, true);
    return;
  }
  if (id === "lanjutkan") {
    if (screen === "result") { screen = "base"; }
    return;
  }
  if (id === "lanjut-jelajah") { screen = "base"; return; }
  if (id.startsWith("planet-")) {
    panel.selectedPlanet = id.slice("planet-".length);
    hitungHangar();
    sfx("click");
    return;
  }
  if (id.startsWith("jual-")) {
    aksiJualTier(parseInt(id.slice("jual-".length), 10));
    return;
  }
}
function planetAktif() {
  if (world && world.planet) return world.planet;
  if (world && world.planetId) return PLANETS.find((p) => p.id === world.planetId);
  return null;
}

// ---------------------------------------------------------------------------
// Gerakan pemain + collision AABB markas.
// ---------------------------------------------------------------------------
function gerakkanPemain(dt, batasYMin, batasYMax) {
  const kecepatan = 220; // piksel/detik (sesuai spec Bagian 5)
  const mx = input.x || 0;
  const my = input.y || 0;
  const bergerak = Math.abs(mx) > 0.05 || Math.abs(my) > 0.05;
  pemain.moving = bergerak;
  if (bergerak) {
    if (Math.abs(mx) > 0.05) pemain.dir = mx > 0 ? 1 : -1;
    pemain.x += mx * kecepatan * dt;
    pemain.y += my * kecepatan * dt;
    // Satu langkah 200ms -> fase penuh (kiri+kanan) 400ms.
    pemain.phase += (kecepatan * dt * Math.max(Math.abs(mx), Math.abs(my))) / 88;
    if (Math.random() < dt * 6) {
      tambahPartikel(pemain.x - pemain.dir * 10, pemain.y, "#cbd5e1", 1);
    }
  }
  pemain.x = Math.max(40, Math.min(1240, pemain.x));
  pemain.y = Math.max(batasYMin, Math.min(batasYMax, pemain.y));
}
function tabrakanBangunan() {
  // Kotak pemain: lebar 40, tinggi 88 di atas kaki.
  const pr = { x: pemain.x - 20, y: pemain.y - 88, w: 40, h: 88 };
  for (const b of BUILDINGS) {
    if (pr.x < b.x + b.w && pr.x + pr.w > b.x && pr.y < b.y + b.h && pr.y + pr.h > b.y) {
      const kiri = (pr.x + pr.w) - b.x;
      const kanan = (b.x + b.w) - pr.x;
      const bawah = (b.y + b.h) - pr.y; // dorong ke bawah bangunan
      const min = Math.min(kiri, kanan, bawah);
      if (min === kiri) pemain.x = b.x - 20;
      else if (min === kanan) pemain.x = b.x + b.w + 20;
      else pemain.y = b.y + b.h + 88; // SELALU ke bawah — tidak boleh naik atap
    }
  }
}
function cekPintuDekat() {
  pintuDekat = null;
  for (const b of BUILDINGS) {
    const dx = b.doorX || b.x + b.w / 2;
    const dy = (b.doorY !== undefined ? b.doorY : b.y + b.h) + 40;
    if (Math.hypot(pemain.x - dx, pemain.y - dy) < 90) { pintuDekat = b.id; break; }
  }
}

// ---------------------------------------------------------------------------
// Update per layar.
// ---------------------------------------------------------------------------
function updateBase(dt) {
  gerakkanPemain(dt, 500, 620);
  tabrakanBangunan();
  pemain.y = Math.max(500, Math.min(620, pemain.y)); // jepit lagi ke jalur jalan
  cekPintuDekat();
  if (input.action && pintuDekat) {
    const b = BUILDINGS.find((x) => x.id === pintuDekat);
    if (b) masukInterior(b);
  }
  if (tapTertunda) { prosesTap(tapTertunda); tapTertunda = null; }
}
function updatePlanet(dt) {
  gerakkanPemain(dt, 560, 660);
  // Cari batu terdekat (yang belum ditambang).
  let dekat = null, jarakTerdekat = 1e9;
  for (const batu of (world && world.rocks) || []) {
    if (batu.mined) continue;
    const j = Math.hypot(pemain.x - (batu.x || 0), pemain.y - (batu.y || 620));
    if (j < jarakTerdekat) { jarakTerdekat = j; dekat = batu; }
  }
  if (dekat && jarakTerdekat < 60 && input.actionHeld) {
    // Pakai modul mining sebagai otoritas: durasi per tier (MINING_SECONDS),
    // hitstop + ayunan beliung, dan penambahan unsecured + toast + bunyi
    // saat selesai. main.js hanya menghapus batu dari dunia + partikel.
    if (!miner || !miner.rock || miner.rock !== dekat || miner.done) {
      const m = startMining(state, world, dekat);
      miner = m || { rock: null, progress: 0, aktif: false };
    }
    if (miner && miner.rock) {
      const hasilTambang = updateMining(dt, miner, state, world, { sfx, toast: tampilToast });
      if (Math.random() < dt * 8) tambahPartikel(dekat.x || pemain.x, (dekat.y || 620) - 20, "#fde68a", 1);
      if (hasilTambang === "done") {
        const idx = (world.rocks || []).indexOf(dekat);
        if (idx >= 0) world.rocks.splice(idx, 1);
        tambahPartikel(dekat.x || pemain.x, (dekat.y || 620) - 30, ROCK_TIERS[dekat.tier || 0].glow || "#fff", 10);
        miner = { rock: null, progress: 0, aktif: false };
        cekMisiDanMedali();
        simpan();
      }
    }
  } else {
    miner = { rock: null, progress: 0, aktif: false };
  }
  // Hazard planet berkala: peringatan 2 detik, lalu hantam hull -10.
  hazardT += dt;
  if (hazardT > 9 && !hazard.peringatan) {
    hazard = { peringatan: true, nama: (planetAktif() || {}).hazardName || "Hazard" };
  }
  if (hazardT > 11) {
    hazardT = 0;
    hazard = { peringatan: false, nama: "" };
    state.hull = Math.max(0, state.hull - 10);
    state.stats.hazardsSurvived = (state.stats.hazardsSurvived || 0) + 1;
    shake = 0.6;
    sfx("hit");
    tampilToast("⚠ Kena hazard! Hull -10");
    if (state.hull <= 0) kapalRusak();
    cekMisiDanMedali();
  }
  if (tapTertunda) { prosesTap(tapTertunda); tapTertunda = null; }
}
function perbaruiFlight(dt) {
  flightT += dt;
  // updateFlight adalah otoritas penuh: gerak kapal, asteroid + tabrakan,
  // BBM, progres. main.js hanya menangani hasil akhirnya.
  let hasil = null;
  try { hasil = updateFlight(dt, flight, state, input, { sfx }); } catch (e) { hasil = null; }
  // Pengaman: bila modul flight tidak pernah mengembalikan hasil, paksa tiba 12 detik.
  if (!hasil && flightT > 12) hasil = "arrived";
  if (hasil === "arrived") tibaDiTujuan();
  else if (hasil === "crashed") kapalRusak();
}
function tibaDiTujuan() {
  const planet = flightPlanet;
  // Tangkap kondisi kapal SEBELUM flight dinolkan (untuk statistik misi/medali).
  const kapalRusakTadi = !!(flight && flight.damaged);
  if (flightArahPulang) {
    const hasilAman = secureAll(state);
    // secureAll mengembalikan jumlah (atau objek {count}) — terima keduanya.
    const jmlAman = typeof hasilAman === "number" ? hasilAman : (hasilAman && hasilAman.count) || 0;
    if (kapalRusakTadi) state.stats.damagedReturns = (state.stats.damagedReturns || 0) + 1;
    else state.stats.flightsNoDamage = (state.stats.flightsNoDamage || 0) + 1;
    flight = null;
    screen = "base";
    pemain.x = 640; pemain.y = 560;
    tampilToast("✓ " + jmlAman + " kristal berhasil DIAMANKAN di markas!");
    sfx("medal");
    // Menang: Inti Bintang pertama berhasil diamankan.
    if (!sudahMenang && (state.safe[4] || 0) > 0) {
      sudahMenang = true;
      state.missions.utama = true;
      try { addMedal(state, "intibintang"); } catch (e) { /* abaikan */ }
      result = {
        title: "MENANG",
        lines: [
          "Waktu bermain: " + Math.floor((state.stats.playSeconds || 0) / 60) + " menit",
          "Planet dikunjungi: " + (state.visited || []).length,
          "Kristal diamankan: " + state.safe.reduce((a, b) => a + (b || 0), 0),
        ],
        medals: ["Pemburu Inti Bintang"],
      };
      screen = "win";
      sfx("medal");
    }
    cekMisiDanMedali();
    simpan();
  } else if (planet) {
    if (!kapalRusakTadi) state.stats.flightsNoDamage = (state.stats.flightsNoDamage || 0) + 1;
    state.currentPlanet = planet.id;
    try { world = buildWorld(state); } catch (e) { world = { planet, rocks: [] }; }
    if (world && !world.planet) world.planet = planet;
    if (world && !world.planetId) world.planetId = planet.id;
    if (!state.visited.includes(planet.id)) {
      state.visited.push(planet.id);
      state.stats.planetsVisited = state.visited.length;
    }
    state.stats.flights = (state.stats.flights || 0) + 1;
    flight = null;
    hazardT = 0;
    hazard = { peringatan: false, nama: "" };
    pemain.x = 200; pemain.y = 620;
    screen = "planet";
    tampilToast("🪐 Mendarat di " + planet.name + " — tambang kristalnya!");
    cekMisiDanMedali();
    simpan();
  }
}
function kapalRusak() {
  const hilang = loseUnsecured(state);
  state.hull = 40;
  state.fuel = 20;
  flight = null;
  result = {
    title: "💥 KAPAL RUSAK!",
    lines: [
      "Semua kristal BELUM DIAMANKAN hilang: " + (hilang.count || 0) + " kristal",
      "Nilai yang hilang: " + (hilang.value || 0) + " 💰",
      "Kapal darurat: hull 40, BBM 20 — kembali ke markas.",
    ],
    medals: [],
  };
  screen = "result";
  sfx("hit");
  simpan();
}
function update(dt) {
  waktu += dt;
  state.stats.playSeconds = (state.stats.playSeconds || 0) + dt;
  if (toastT > 0) toastT -= dt;
  if (shake > 0) shake = Math.max(0, shake - dt * 1.5);
  for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; p.life -= dt; }
  particles = particles.filter((p) => p.life > 0);
  simpanT += dt;
  if (simpanT > 5) { simpanT = 0; simpan(); }

  if (tapTertunda && screen !== "base" && screen !== "planet") {
    prosesTap(tapTertunda);
    tapTertunda = null;
  }
  if (screen === "base") updateBase(dt);
  else if (screen === "planet") updatePlanet(dt);
  else if (screen === "flight") perbaruiFlight(dt);
  else if (screen === "title" && input.action) mulaiGame();
  else if (screen === "win" && input.action) screen = "base";
  else if (screen === "result" && input.action) screen = "base";
  // Konsumsi tepi aksi (E / tap AKSI) supaya tidak terpicu dua kali.
  endFrame();
}

// ---------------------------------------------------------------------------
// Rakit view untuk render.js.
// ---------------------------------------------------------------------------
function rakitView() {
  return {
    state, screen, player: pemain, world, flight, miner, panel, result,
    particles, time: waktu, toast, toastT, input,
    shake, pintuDekat, hazard,
    muted: isMuted(),
    missions: missionProgress(state),
  };
}

// ---------------------------------------------------------------------------
// Mode screenshot (?shot=<nama>): bangun staging, bekukan layar itu.
// ---------------------------------------------------------------------------
function terapkanShot() {
  const cari = new URLSearchParams(window.location.search).get("shot");
  if (!cari) return false;
  try {
    const staged = stageShot(cari);
    if (!staged) return false;
    state = staged.state || state;
    screen = staged.screen || screen;
    // stagedPlayer memakai {facing, walkPhase}; pemain memakai {dir, phase}.
    if (staged.player) { pemain.x = staged.player.x; pemain.y = staged.player.y; pemain.dir = staged.player.facing !== undefined ? staged.player.facing : (staged.player.dir || 1); pemain.phase = staged.player.walkPhase !== undefined ? staged.player.walkPhase : (staged.player.phase || 0); pemain.moving = !!staged.player.moving; }
    if (staged.world !== undefined) world = staged.world;
    if (staged.flight !== undefined) flight = staged.flight;
    if (staged.miner) miner = staged.miner;
    if (staged.panel) panel = staged.panel;
    if (staged.result !== undefined) result = staged.result;
    if (staged.particles !== undefined) particles = staged.particles;
    if (staged.time !== undefined) waktu = staged.time;
    if (staged.toast !== undefined) toast = staged.toast;
    if (staged.toastT !== undefined) toastT = staged.toastT;
    beku = true;
    return true;
  } catch (e) {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Loop utama.
// ---------------------------------------------------------------------------
let frameTerakhir = performance.now();
function loop(now) {
  const dt = Math.min(0.05, Math.max(0, (now - frameTerakhir) / 1000));
  frameTerakhir = now;
  if (!beku) update(dt);
  render(ctx, rakitView());
  requestAnimationFrame(loop);
}

// Pasang listener input (keyboard + joystick + tombol AKSI + tap).
// TANPA ini game tidak bisa dimainkan sama sekali.
bindInput(canvas);
fitCanvas();
terapkanShot();
requestAnimationFrame(loop);

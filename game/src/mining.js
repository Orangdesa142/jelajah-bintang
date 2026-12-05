// Mekanik menambang + ayunan beliung.
// Pemain menahan tombol aksi (E) di dekat batu: beliung berayun dalam
// siklus, tiap ayunan memberi hitstop singkat, dan setelah 1400 ms
// batu berhasil ditambang.

// Fase ayunan beliung dalam milidetik (total satu siklus = 550 ms).
export const SWING_RAISE_MS = 180; // angkat beliung
export const SWING_SLASH_MS = 50;  // tebas ke bawah
export const SWING_HIT_MS = 120;   // kena batu
export const SWING_RECOVER_MS = 200; // pulih ke posisi awal
export const SWING_CYCLE_MS =
  SWING_RAISE_MS + SWING_SLASH_MS + SWING_HIT_MS + SWING_RECOVER_MS;

// Beku sesaat tiap pukulan kena (ms).
export const HITSTOP_MS = 70;
// Waktu menahan aksi untuk menambang satu batu (ms).
export const MINE_TIME_MS = 1400;

// Buat objek miner baru.
export function newMiner() {
  return {
    target: null,   // batu yang sedang ditambang / null
    progress: 0,    // 0..1
    swingT: 0,      // waktu dalam siklus ayunan (ms)
    hitstop: 0,     // ms hitstop tersisa
    swingCount: 0,  // jumlah ayunan yang sudah dilakukan
  };
}

// Alias nama spesifikasi (dipakai main.js).
export const createMiner = newMiner;

// Batu terdekat yang belum ditambang dalam jangkauan reach dari (x, y),
// atau null bila tidak ada.
export function nearestRock(rocks, x, y, reach) {
  let dekat = null;
  let jarakTerdekat = Infinity;
  for (const batu of rocks) {
    if (batu.mined) continue;
    const dx = batu.x - x;
    const dy = batu.y - y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d <= reach && d < jarakTerdekat) {
      jarakTerdekat = d;
      dekat = batu;
    }
  }
  return dekat;
}

// Majukan logika menambang satu frame.
// miner: objek miner; dt: detik; holding: apakah aksi ditahan;
// rock: batu target (atau null); onEvent: dipanggil dengan 'hit' tiap
// ayunan baru dan 'done' saat batu selesai ditambang.
// Kembalikan 'done' bila batu selesai, selain itu null.
export function updateMining(miner, dt, holding, rock, onEvent) {
  const dtMs = dt * 1000;

  // Hitstop: beku sesaat, kurangi dan jangan lakukan apa-apa.
  if (miner.hitstop > 0) {
    miner.hitstop -= dtMs;
    if (miner.hitstop < 0) miner.hitstop = 0;
    return null;
  }

  // Tidak menahan aksi, tidak ada batu, atau batu sudah ditambang:
  // reset semuanya.
  if (!holding || !rock || rock.mined) {
    miner.target = null;
    miner.progress = 0;
    miner.swingT = 0;
    return null;
  }

  // Ganti target bila batu yang ditambang berubah.
  if (miner.target !== rock) {
    miner.target = rock;
    miner.progress = 0;
    miner.swingT = 0;
  }

  const sebelum = miner.swingT;
  miner.swingT += dtMs;
  miner.progress += dtMs / MINE_TIME_MS;

  // Tiap awal siklus ayunan baru: hitstop + hitung ayunan + beri tahu.
  if (Math.floor(miner.swingT / SWING_CYCLE_MS) > Math.floor(sebelum / SWING_CYCLE_MS)) {
    miner.swingT %= SWING_CYCLE_MS;
    miner.hitstop = HITSTOP_MS;
    miner.swingCount += 1;
    if (onEvent) onEvent('hit');
  }

  // Batu selesai ditambang.
  if (miner.progress >= 1) {
    rock.mined = true;
    miner.target = null;
    miner.progress = 0;
    miner.swingT = 0;
    if (onEvent) onEvent('done');
    return 'done';
  }
  return null;
}

// Sudut lengan beliung dari waktu ayunan (radian).
// Fase angkat: -0,9 naik ke -0,4; fase tebas: -0,4 naik ke 0,9;
// fase kena: tahan 0,9; fase pulih: 0,9 turun ke -0,9.
export function swingAngle(miner) {
  const t = miner.swingT % SWING_CYCLE_MS;
  if (t < SWING_RAISE_MS) {
    // Angkat: -0,9 -> -0,4.
    return -0.9 + 0.5 * (t / SWING_RAISE_MS);
  }
  if (t < SWING_RAISE_MS + SWING_SLASH_MS) {
    // Tebas: -0,4 -> 0,9.
    const f = (t - SWING_RAISE_MS) / SWING_SLASH_MS;
    return -0.4 + 1.3 * f;
  }
  if (t < SWING_RAISE_MS + SWING_SLASH_MS + SWING_HIT_MS) {
    // Kena: tahan di 0,9.
    return 0.9;
  }
  // Pulih: 0,9 -> -0,9.
  const f = (t - SWING_RAISE_MS - SWING_SLASH_MS - SWING_HIT_MS) / SWING_RECOVER_MS;
  return 0.9 - 1.8 * Math.min(1, f);
}

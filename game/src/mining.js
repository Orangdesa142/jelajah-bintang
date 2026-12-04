// Jelajah Bintang — menambang batu.
// Tahan E di dekat batu: progres naik, beliung berayun berfase,
// tiap pukulan kena ada hitstop singkat, lalu batu pecah jadi
// 1 kristal BELUM DIAMANKAN.

// Fase ayunan beliung (ms): angkat, tebas, kena, pulih.
export const SWING_PHASES = [180, 50, 120, 200];
export const HITSTOP_MS = 70;
export const MINE_TIME_MS = 1400; // tahan E selama ini untuk 1 batu

export function createMiner() {
  return {
    target: null, // batu yang sedang ditambang
    progress: 0, // 0..1
    swingT: 0, // waktu dalam siklus ayunan
    hitstop: 0, // ms tersisa beku sesaat
    swingCount: 0,
  };
}

// Cari batu terdekat yang masih bisa ditambang dalam jangkauan.
export function nearestRock(rocks, x, y, reach) {
  let best = null;
  let bestD = reach;
  for (const r of rocks) {
    if (r.mined) continue;
    const dx = r.x - x;
    const dy = r.y - y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < bestD) { bestD = d; best = r; }
  }
  return best;
}

// Satu langkah update menambang. Kembalikan kejadian ('hit' | 'done' | null).
export function updateMining(miner, dt, holding, rock, onEvent) {
  if (miner.hitstop > 0) {
    miner.hitstop -= dt * 1000;
    return null;
  }
  if (!holding || !rock) {
    miner.target = null;
    miner.progress = 0;
    miner.swingT = 0;
    return null;
  }
  miner.target = rock;
  const cycle = SWING_PHASES[0] + SWING_PHASES[1] + SWING_PHASES[2] + SWING_PHASES[3];
  const before = Math.floor(miner.swingT / cycle);
  miner.swingT += dt * 1000;
  const after = Math.floor(miner.swingT / cycle);
  miner.progress += (dt * 1000) / MINE_TIME_MS;
  // Pukulan "kena" terjadi tiap awal siklus baru.
  if (after > before) {
    miner.hitstop = HITSTOP_MS;
    miner.swingCount += 1;
    if (onEvent) onEvent('hit');
  }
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

// Sudut lengan beliung dari waktu ayunan (untuk render bone rig).
export function swingAngle(miner) {
  const [lift, slash, hit, recover] = SWING_PHASES;
  const t = miner.swingT % (lift + slash + hit + recover);
  if (t < lift) return -0.9 + (t / lift) * 0.5; // angkat ke belakang
  if (t < lift + slash) return -0.4 + ((t - lift) / slash) * 1.3; // tebas ke bawah
  if (t < lift + slash + hit) return 0.9; // kena, tahan sebentar
  return 0.9 - ((t - lift - slash - hit) / recover) * 1.8; // pulih
}

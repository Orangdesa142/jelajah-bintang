// mining.js — Menambang batu di planet: tahan aksi di dekat batu sampai
// cincin progres penuh. Tiap pukulan ada hitstop singkat (beku 60ms) dan
// animasi beliung berfase. Batu yang selesai ditambang masuk kargo sebagai
// kristal BELUM DIAMANKAN. Semua komentar Bahasa Indonesia.

import { MINING_SECONDS, ROCK_TIERS } from './config.js';

// Jarak maksimal pemain ke batu supaya bisa menambang.
export const MINE_RANGE = 60;
// Beku singkat tiap pukulan (detik).
export const HITSTOP_SECONDS = 0.06;
// Interval antar pukulan beliung (detik).
export const SWING_SECONDS = 0.3;

// Mulai menambang satu batu. Mengembalikan objek miner:
// { rock, tier, duration, progress, swingT, hitstop, phase }.
// Mengembalikan null bila batu sudah habis atau bukan batu yang valid.
export function startMining(state, world, rock) {
  if (!rock || rock.mined) return null;
  const tier = rock.tier;
  return {
    rock,
    tier,
    duration: MINING_SECONDS[tier] ?? 1.2,
    progress: 0,
    swingT: 0, // pewaktu ayunan beliung
    hitstop: 0, // sisa waktu beku
    phase: 0, // fase animasi beliung (0..1 per ayunan)
    done: false,
  };
}

// Batu terdekat dari pemain dalam jangkauan menambang (atau null).
export function nearestRock(world, px, py) {
  let best = null;
  let bestD = MINE_RANGE;
  for (const rock of world.rocks) {
    if (rock.mined) continue;
    const dx = rock.x - px;
    const dy = rock.y - py;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < bestD) {
      bestD = d;
      best = rock;
    }
  }
  return best;
}

// Lanjutkan menambang satu frame. fx (opsional) = { sfx, toast } untuk
// bunyi pickup dan pesan saat batu selesai ditambang.
// Mengembalikan 'done' bila batu selesai, 'mining' bila masih berjalan,
// atau null bila miner tidak aktif.
export function updateMining(dt, miner, state, world, fx) {
  if (!miner || miner.done) return null;
  // Selama hitstop, progres dan animasi membeku sejenak.
  if (miner.hitstop > 0) {
    miner.hitstop -= dt;
    return 'mining';
  }
  miner.progress += dt / miner.duration;
  miner.swingT += dt;
  miner.phase = (miner.swingT % SWING_SECONDS) / SWING_SECONDS;
  // Tiap ayunan selesai = satu pukulan: hitstop singkat.
  if (miner.swingT >= SWING_SECONDS) {
    miner.swingT -= SWING_SECONDS;
    miner.hitstop = HITSTOP_SECONDS;
  }
  if (miner.progress >= 1) {
    miner.progress = 1;
    miner.done = true;
    miner.rock.mined = true;
    state.unsecured[miner.tier] = (state.unsecured[miner.tier] || 0) + 1;
    state.stats.mined += 1;
    if (fx && typeof fx.sfx === 'function') fx.sfx('pickup');
    if (fx && typeof fx.toast === 'function') {
      fx.toast('+1 ' + tierName(miner.tier));
    }
    return 'done';
  }
  return 'mining';
}

// Nama tier batu untuk toast ("+1 Kuarsa").
function tierName(tier) {
  return (ROCK_TIERS[tier] && ROCK_TIERS[tier].name) || 'Batu';
}

// Apakah miner sedang aktif menambang batu ini?
export function isMining(miner) {
  return !!miner && !miner.done;
}

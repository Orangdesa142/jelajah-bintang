// Jelajah Bintang — misi utama, misi sampingan, dan medali.
// Dipanggil tiap ada peristiwa penting; bila ada yang selesai,
// kembalikan daftar medali/misi baru untuk ditampilkan sebagai toast.

import { MEDALS, SIDE_MISSIONS } from './config.js';

export function medalById(id) {
  return MEDALS.find((m) => m.id === id);
}

function grantMedal(state, id, fresh) {
  if (state.medals[id]) return;
  state.medals[id] = true;
  fresh.medals.push(medalById(id));
}

function finishMission(state, id, fresh) {
  if (state.missionDone[id]) return;
  state.missionDone[id] = true;
  const m = SIDE_MISSIONS.find((x) => x.id === id);
  if (m) fresh.missions.push(m);
}

// Panggil setelah tiap peristiwa. fresh = { medals: [], missions: [] }.
export function evaluate(state, fresh) {
  const s = state.stats;
  if (s.mined >= 10) grantMedal(state, 'pemula', fresh);
  if (s.mined >= 100) grantMedal(state, 'kuarsa', fresh);
  if (new Set(state.visited).size >= 5) grantMedal(state, 'jelajah', fresh);
  if (state.discovered.length >= 10) grantMedal(state, 'kartografer', fresh);
  if (s.starCoreSecured) grantMedal(state, 'inti', fresh);
  if (s.totalEarned >= 5000) grantMedal(state, 'kaya', fresh);
  if (s.securedTotal >= 10 && s.lostTotal === 0) grantMedal(state, 'penyelamat', fresh);
  if (state.radarLevel >= 5) grantMedal(state, 'radar', fresh);
  if (state.shipLevel >= 5) grantMedal(state, 'kapten', fresh);
  if (s.hazardsSurvived >= 5) grantMedal(state, 'badai', fresh);
  // Legenda Zeta: semua medali lain sudah didapat.
  const others = MEDALS.filter((m) => m.id !== 'legenda');
  if (others.every((m) => state.medals[m.id])) grantMedal(state, 'legenda', fresh);

  // Misi sampingan.
  for (const m of SIDE_MISSIONS) {
    const prog = state.missions[m.id] || 0;
    if (prog >= m.target) finishMission(state, m.id, fresh);
  }
  return fresh;
}

// Catat progres satu jenis misi sampingan.
export function missionProgress(state, kind, amount) {
  for (const m of SIDE_MISSIONS) {
    if (m.kind !== kind) continue;
    state.missions[m.id] = Math.min(m.target, (state.missions[m.id] || 0) + amount);
  }
}

export function medalCount(state) {
  return Object.keys(state.medals).length;
}

export function missionProgressText(state, mission) {
  const prog = Math.min(mission.target, state.missions[mission.id] || 0);
  return `${prog}/${mission.target}`;
}

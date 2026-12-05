// missions.js — Medali + misi sampingan.
// evaluate() memeriksa semua syarat medali dan misi tiap kali ada
// perubahan penting; medali/misi yang BARU selesai dikumpulkan ke
// objek fresh supaya main.js bisa menampilkan toast + bunyi.

import { MEDALS, SIDE_MISSIONS } from './config.js';

// Cari objek medali berdasarkan id (atau undefined bila tidak ada).
export function medalById(id) {
  return MEDALS.find((m) => m.id === id);
}

// Beri medali bila belum dimiliki; catat ke fresh.medals bila baru.
function beriMedali(state, fresh, id) {
  if (!state.medals[id]) {
    state.medals[id] = true;
    const medal = medalById(id);
    if (medal) fresh.medals.push(medal);
  }
}

// Periksa semua syarat medali & misi sampingan. fresh = {medals: [],
// missions: []} yang diisi dengan yang BARU selesai. Kembalikan fresh.
export function evaluate(state, fresh) {
  const s = state.stats;

  // --- Medali ---
  if (s.mined >= 10) beriMedali(state, fresh, 'pemula');
  if (s.mined >= 100) beriMedali(state, fresh, 'kuarsa');
  if (state.visited.length >= 5) beriMedali(state, fresh, 'jelajah');
  if (state.discovered.length >= 10) beriMedali(state, fresh, 'kartografer');
  if (s.starCoreSecured) beriMedali(state, fresh, 'inti');
  if (s.totalEarned >= 5000) beriMedali(state, fresh, 'kaya');
  if (s.securedTotal >= 10 && s.lostTotal === 0) beriMedali(state, fresh, 'penyelamat');
  if (state.radarLevel >= 5) beriMedali(state, fresh, 'radar');
  if (state.shipLevel >= 5) beriMedali(state, fresh, 'kapten');
  if (s.hazardsSurvived >= 5) beriMedali(state, fresh, 'badai');
  // Legenda: semua medali lain sudah didapat.
  const lain = MEDALS.filter((m) => m.id !== 'legenda');
  if (lain.every((m) => state.medals[m.id])) beriMedali(state, fresh, 'legenda');

  // --- Misi sampingan ---
  for (const misi of SIDE_MISSIONS) {
    if (state.missionDone[misi.id]) continue;
    const progres = state.missions[misi.id] || 0;
    if (progres >= misi.target) {
      state.missionDone[misi.id] = true;
      fresh.missions.push(misi);
    }
  }
  return fresh;
}

// Tambah progres misi sampingan yang kind-nya cocok dengan yang
// diberikan. Progres dibatasi maksimal target misi. Jumlah nol atau
// negatif diabaikan supaya tidak ada progres yang berkurang.
export function missionProgress(state, kind, amount) {
  if (!amount || amount <= 0) return;
  for (const misi of SIDE_MISSIONS) {
    if (misi.kind !== kind) continue;
    if (state.missionDone[misi.id]) continue;
    const sekarang = state.missions[misi.id] || 0;
    state.missions[misi.id] = Math.min(misi.target, sekarang + amount);
  }
}

// Jumlah medali yang dimiliki.
export function medalCount(state) {
  return Object.keys(state.medals).length;
}

// Teks "progres/target" untuk satu misi (progres dibatasi maks target).
export function missionProgressText(state, mission) {
  const progres = Math.min(mission.target, state.missions[mission.id] || 0);
  return `${progres}/${mission.target}`;
}

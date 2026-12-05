// missions.js — Misi utama, 4 misi sampingan, dan 12 medali.
// checkMissions(state) dipanggil tiap perubahan penting; mengembalikan
// daftar hal yang BARU selesai supaya main.js bisa menampilkan toast +
// bunyi medal. missionProgress(state) dipakai panel MISI di HUD.
// Semua komentar Bahasa Indonesia.

import { MEDALS, SIDE_MISSIONS, ICE_PLANETS } from './config.js';
import { addMedal } from './state.js';

// --- Progres misi sampingan ---------------------------------------------------
// Mengembalikan array {id, name, desc, target, current, done} untuk panel MISI.
export function missionProgress(state) {
  const st = state.stats;
  const iceCount = new Set(state.visited.filter((id) => ICE_PLANETS.includes(id))).size;
  const current = {
    'jual-besi': st.ironSold,
    'planet-es': iceCount,
    'kuarsa-ungu': st.quartzSecured,
    'terbang-mulus': st.flightsNoDamage,
  };
  return SIDE_MISSIONS.map((m) => ({
    id: m.id,
    name: m.name,
    desc: m.desc,
    target: m.target,
    current: current[m.id] || 0,
    done: !!state.missions.sampingan[m.id],
  }));
}

// --- Cek misi & medali ----------------------------------------------------------

// Satu entri hasil: { kind: 'utama' | 'sampingan' | 'medal', id, name }.
function newlyDone(state, kind, id, name, list) {
  list.push({ kind, id, name });
}

// Cek misi utama + misi sampingan + semua medali dari statistik.
// Mengembalikan daftar yang baru selesai pada panggilan ini.
export function checkMissions(state) {
  const done = [];
  const st = state.stats;

  // Misi utama: Inti Bintang pertama berhasil DIAMANKAN (sampai markas).
  if (!state.missions.utama && st.starcoreSecured > 0) {
    state.missions.utama = true;
    newlyDone(state, 'utama', 'intibintang', 'Misi Utama: Inti Bintang Diamankan!', done);
  }

  // Misi sampingan.
  const progress = missionProgress(state);
  for (const m of progress) {
    if (!m.done && m.current >= m.target) {
      state.missions.sampingan[m.id] = true;
      newlyDone(state, 'sampingan', m.id, m.name, done);
    }
  }

  // Medali — kondisi dari statistik.
  const medalOk = {
    pemula: st.mined >= 10,
    kuarsa: st.mined >= 100,
    jelajah: st.planetsVisited >= 5,
    kartografer: state.discovered.length >= 10,
    intibintang: state.missions.utama,
    kaya: st.creditsEarned >= 5000,
    tangguh: st.damagedReturns > 0,
    penyelamat: st.securedTotal >= 10 && st.lostTotal === 0,
    ahli: state.radarLevel >= 5,
    kapten: state.shipLevel >= 5,
    badai: st.hazardsSurvived >= 5,
  };
  // Legenda Zeta: semua 11 medali lain sudah dibuka.
  medalOk.legenda = MEDALS.filter((m) => m.id !== 'legenda').every((m) => medalOk[m.id]);

  for (const medal of MEDALS) {
    if (medalOk[medal.id] && addMedal(state, medal.id)) {
      newlyDone(state, 'medal', medal.id, medal.name, done);
    }
  }
  return done;
}

// Nama misi utama untuk panel MISI.
export function mainMissionText(state) {
  if (state.missions.utama) return 'Misi utama SELESAI ✓ — jelajah bebas!';
  return 'Misi utama: amankan Inti Bintang pertama!';
}

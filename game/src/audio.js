// audio.js — Efek suara Jelajah Bintang v3.
// SFX dari game/assets/sfx/*.mp3 (pickup, hit, launch, medal).
// Bila file gagal dimuat, fallback ke synth WebAudio (oscillator sederhana).
// "click" hanya synth (tidak ada file-nya). Tanpa musik latar.
// Semua komentar Bahasa Indonesia.

// Nama bunyi yang punya file MP3.
const FILES = {
  pickup: 'assets/sfx/pickup.mp3',
  hit: 'assets/sfx/hit.mp3',
  launch: 'assets/sfx/launch.mp3',
  medal: 'assets/sfx/medal.mp3',
};

// Jalur relatif dihitung dari game/index.html (bukan dari src/audio.js).
const BASE = './';

let muted = false;
try {
  muted = typeof localStorage !== 'undefined' && localStorage.getItem('jelajah-bintang-muted') === '1';
} catch (_err) {
  muted = false;
}

let audioCtx = null;
const players = {};

// Ambil (atau buat) AudioContext untuk synth fallback — dibuat malas,
// hanya saat benar-benar dibutuhkan, supaya tidak diblokir autoplay.
function ctx() {
  if (audioCtx) return audioCtx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
    return audioCtx;
  } catch (_err) {
    return null;
  }
}

// Synth sederhana: satu nada oscillator dengan amplop naik-turun cepat.
// freq = frekuensi (Hz), dur = durasi (detik), type = bentuk gelombang.
function beep(freq, dur, type, when) {
  const ac = ctx();
  if (!ac) return;
  try {
    if (ac.state === 'suspended') ac.resume();
    const t0 = ac.currentTime + (when || 0);
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch (_err) {
    // Synth gagal: diam saja, jangan jatuhkan game.
  }
}

// Pola synth per bunyi (dipakai bila file MP3 tidak bisa diputar).
function synth(name) {
  if (name === 'pickup') {
    beep(880, 0.12, 'sine');
    beep(1318, 0.18, 'sine', 0.08);
  } else if (name === 'hit') {
    beep(140, 0.25, 'sawtooth');
    beep(90, 0.3, 'square', 0.05);
  } else if (name === 'launch') {
    beep(220, 0.4, 'sawtooth');
    beep(440, 0.4, 'sawtooth', 0.15);
    beep(660, 0.5, 'sawtooth', 0.3);
  } else if (name === 'medal') {
    beep(523, 0.18, 'triangle');
    beep(659, 0.18, 'triangle', 0.15);
    beep(784, 0.35, 'triangle', 0.3);
  } else {
    // click dan lainnya: ketukan pendek.
    beep(1200, 0.06, 'square');
  }
}

// Putar bunyi. Bila bisu, tidak ada suara sama sekali.
export function sfx(name) {
  if (muted) return;
  const file = FILES[name];
  if (!file) {
    synth(name);
    return;
  }
  try {
    let player = players[name];
    if (!player) {
      player = new Audio(BASE + file);
      player.preload = 'auto';
      // Bila file rusak/tidak ada, langsung fallback synth saat diminta.
      player.addEventListener('error', () => { players[name] = null; });
      players[name] = player;
    }
    player.currentTime = 0;
    const promise = player.play();
    if (promise && typeof promise.catch === 'function') {
      // File gagal / autoplay diblokir -> fallback synth.
      promise.catch(() => synth(name));
    }
  } catch (_err) {
    synth(name);
  }
}

// Atur bisu; pilihan disimpan supaya tetap bisu di sesi berikutnya.
export function setMuted(value) {
  muted = !!value;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('jelajah-bintang-muted', muted ? '1' : '0');
    }
  } catch (_err) {
    // Abaikan bila penyimpanan tidak tersedia.
  }
}

export function isMuted() {
  return muted;
}

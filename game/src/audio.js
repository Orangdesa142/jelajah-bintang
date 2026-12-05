// audio.js — SFX MP3 asli dengan fallback synth WebAudio.
// File MP3 dipakai sebagai suara utama; bila file gagal dimuat atau
// gagal diputar, metode itu memakai bunyi synth sebagai gantinya.
// Semua metode TIDAK BOLEH throw — bila audio gagal, game tetap jalan.

// Jalur file MP3 (relatif terhadap index.html di game/).
const SFX_FILES = {
  hit: 'assets/sfx/hit.mp3',
  pickup: 'assets/sfx/pickup.mp3',
  launch: 'assets/sfx/launch.mp3',
  medal: 'assets/sfx/medal.mp3',
};

// Metode mana memakai file MP3 mana (null = synth saja).
const SFX_MAP = {
  hit: 'hit',
  pickup: 'pickup',
  coin: 'pickup',
  launch: 'launch',
  medal: 'medal',
  secure: 'medal',
  alarm: null,
  click: null,
  crash: null,
  unlock: null,
};

let muted = false;
let audioCtx = null;      // AudioContext, dibuat saat interaksi pertama
const cacheAudio = {};    // nama file -> elemen Audio (sekali muat)
const gagalMuat = {};     // nama file -> true bila file gagal dimuat

// Atur apakah semua bunyi dibisukan.
export function setMuted(m) {
  muted = !!m;
}

// True bila bunyi sedang dibisukan.
export function isMuted() {
  return muted;
}

// Ambil (atau buat) AudioContext. Aman dipanggil sebelum interaksi.
function ambilContext() {
  if (audioCtx) return audioCtx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
    return audioCtx;
  } catch (err) {
    return null;
  }
}

// Putar satu nada synth: osilator + gain yang meluruh.
function nada(freq, durasi, tipe, volume, tunda) {
  if (muted) return;
  try {
    const ctx = ambilContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const t0 = ctx.currentTime + (tunda || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = tipe || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(volume || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + durasi);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + durasi + 0.05);
  } catch (err) {
    // Bunyi gagal — abaikan.
  }
}

// Bunyi noise: buffer acak + filter lowpass, untuk ledakan/gesekan.
function noise(durasi, volume, frekuensiFilter) {
  if (muted) return;
  try {
    const ctx = ambilContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const panjang = Math.floor(ctx.sampleRate * durasi);
    const buffer = ctx.createBuffer(1, panjang, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < panjang; i += 1) data[i] = Math.random() * 2 - 1;
    const sumber = ctx.createBufferSource();
    sumber.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = frekuensiFilter || 1200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume || 0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durasi);
    sumber.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    sumber.start();
  } catch (err) {
    // Bunyi gagal — abaikan.
  }
}

// Synth per metode (dipakai bila tidak ada MP3 atau MP3 gagal).
function mainSynth(nama) {
  switch (nama) {
    case 'hit':
      nada(180, 0.12, 'square', 0.10);
      noise(0.08, 0.08, 900);
      break;
    case 'pickup':
      nada(660, 0.12, 'sine', 0.12);
      nada(990, 0.18, 'sine', 0.12, 0.08);
      break;
    case 'coin':
      nada(880, 0.1, 'triangle', 0.12);
      nada(1320, 0.16, 'triangle', 0.12, 0.07);
      break;
    case 'launch':
      noise(0.5, 0.14, 700);
      nada(120, 0.5, 'sawtooth', 0.08);
      break;
    case 'alarm':
      nada(520, 0.16, 'square', 0.10);
      nada(520, 0.16, 'square', 0.10, 0.2);
      break;
    case 'medal':
      nada(523, 0.14, 'triangle', 0.12);
      nada(659, 0.14, 'triangle', 0.12, 0.12);
      nada(784, 0.24, 'triangle', 0.12, 0.24);
      break;
    case 'click':
      nada(440, 0.06, 'sine', 0.08);
      break;
    case 'crash':
      noise(0.4, 0.18, 500);
      nada(90, 0.35, 'sawtooth', 0.12);
      break;
    case 'secure':
      nada(392, 0.14, 'triangle', 0.12);
      nada(523, 0.14, 'triangle', 0.12, 0.1);
      nada(659, 0.22, 'triangle', 0.12, 0.2);
      break;
    case 'unlock':
      nada(330, 0.1, 'sine', 0.08);
      nada(495, 0.16, 'sine', 0.08, 0.08);
      break;
    default:
      break;
  }
}

// Putar file MP3 sekali muat (cache elemen Audio). Kembalikan true
// bila pemutaran dimulai, false bila file diketahui gagal / tidak ada.
function mainMp3(namaFile) {
  try {
    if (gagalMuat[namaFile]) return false;
    let audio = cacheAudio[namaFile];
    if (!audio) {
      audio = new Audio(SFX_FILES[namaFile]);
      audio.preload = 'auto';
      audio.addEventListener('error', () => { gagalMuat[namaFile] = true; });
      cacheAudio[namaFile] = audio;
    }
    audio.currentTime = 0;
    const janji = audio.play();
    if (janji && typeof janji.catch === 'function') {
      janji.catch(() => { gagalMuat[namaFile] = true; });
    }
    return true;
  } catch (err) {
    gagalMuat[namaFile] = true;
    return false;
  }
}

// Putar satu bunyi: MP3 dulu bila ada pemetaannya, synth bila gagal.
function mainBunyi(nama) {
  if (muted) return;
  try {
    const file = SFX_MAP[nama];
    if (file) {
      if (mainMp3(file)) return;
    }
    mainSynth(nama);
  } catch (err) {
    // Jangan pernah throw ke game.
  }
}

// Objek sfx dengan semua metode yang dipanggil main.js.
// unlock() juga mencoba melanjutkan AudioContext yang tertahan supaya
// bunyi pertama setelah ketukan tidak tertunda.
export const sfx = {
  unlock() {
    try {
      const ctx = ambilContext();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
      mainSynth('unlock');
    } catch (err) {}
  },
  hit() { mainBunyi('hit'); },
  pickup() { mainBunyi('pickup'); },
  coin() { mainBunyi('coin'); },
  launch() { mainBunyi('launch'); },
  alarm() { mainBunyi('alarm'); },
  medal() { mainBunyi('medal'); },
  click() { mainBunyi('click'); },
  crash() { mainBunyi('crash'); },
  secure() { mainBunyi('secure'); },
};

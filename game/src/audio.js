// Jelajah Bintang — semua bunyi dibuat dengan WebAudio, tanpa file.
// Satu AudioContext yang dibuat saat interaksi pertama (aturan browser).

let ctx = null;
let muted = false;

export function setMuted(m) {
  muted = m;
}

export function isMuted() {
  return muted;
}

function ensureCtx() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch (e) {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const c = ensureCtx();
  if (!c) return;
  try {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), c.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.15, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + dur + 0.02);
  } catch (e) { /* bunyi gagal: game tetap jalan */ }
}

function noiseBurst(dur, vol, lowpass) {
  if (muted) return;
  const c = ensureCtx();
  if (!c) return;
  try {
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 1200;
    const gain = c.createGain();
    gain.gain.value = vol || 0.2;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start();
  } catch (e) { /* abaikan */ }
}

export const sfx = {
  unlock() { ensureCtx(); },
  hit() { noiseBurst(0.08, 0.25, 900); tone(140, 0.08, 'square', 0.08, 70); },
  pickup() { tone(660, 0.12, 'sine', 0.16, 990); tone(990, 0.18, 'sine', 0.12, 1320); },
  coin() { tone(880, 0.1, 'triangle', 0.15, 880); tone(1174, 0.16, 'triangle', 0.15, 1174); },
  launch() { noiseBurst(0.7, 0.22, 700); tone(90, 0.7, 'sawtooth', 0.1, 320); },
  alarm() { tone(520, 0.16, 'square', 0.1, 520); tone(392, 0.16, 'square', 0.1, 392); },
  medal() { tone(523, 0.14, 'triangle', 0.16); tone(659, 0.14, 'triangle', 0.16); tone(784, 0.3, 'triangle', 0.18); },
  click() { tone(440, 0.05, 'square', 0.07); },
  crash() { noiseBurst(0.35, 0.35, 500); tone(80, 0.3, 'sawtooth', 0.15, 40); },
  secure() { tone(523, 0.12, 'sine', 0.15); tone(784, 0.12, 'sine', 0.15); tone(1046, 0.25, 'sine', 0.16); },
};

// random.js — RNG deterministik mulberry32 + fungsi bantu acak.
// Seed yang sama selalu menghasilkan urutan angka yang sama, jadi
// isi planet dan asteroid bisa dibuat ulang persis saat dibutuhkan
// (misalnya untuk staging screenshot).

// Pembuat RNG mulberry32: terima seed angka, kembalikan fungsi yang
// tiap dipanggil menghasilkan angka 0..1 yang bisa diulang.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Angka acak min..max (batas atas tidak termasuk).
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// Bilangan bulat acak min..max inklusif.
export function rangeInt(rng, min, max) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

// Satu elemen acak dari list (atau undefined bila list kosong).
export function pick(rng, list) {
  if (!list || list.length === 0) return undefined;
  return list[Math.floor(rng() * list.length)];
}

// Salinan list yang diacak urutannya (list asli tidak berubah).
export function shuffle(rng, list) {
  const hasil = list.slice();
  for (let i = hasil.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const temp = hasil[i];
    hasil[i] = hasil[j];
    hasil[j] = temp;
  }
  return hasil;
}

// Pilih indeks sesuai bobot: bobot besar = makin mungkin terpilih.
// Bila semua bobot nol atau negatif, kembalikan indeks terakhir.
export function weightedIndex(rng, bobot) {
  let total = 0;
  for (const b of bobot) total += Math.max(0, b);
  if (total <= 0) return bobot.length - 1;
  let lempar = rng() * total;
  for (let i = 0; i < bobot.length; i += 1) {
    lempar -= Math.max(0, bobot[i]);
    if (lempar <= 0) return i;
  }
  return bobot.length - 1;
}

// True dengan peluang p (0..1) — lempar koin berbobot.
export function chance(rng, p) {
  return rng() < p;
}

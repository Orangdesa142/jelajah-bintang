// main.ts — Entrypoint pengiriman Jelajah Bintang v3.
// Menyalin game/ dan screenshots/ dari repo ke direktori output, lalu
// menulis dossier.json dari buildDossier (vendor/makefun-game.ts).
// Node stdlib saja, tanpa dependensi. Dijalankan: node main.ts
// Direktori output: env MAKEFUN_OUTPUT_DIR, atau /output bila tidak diset.
// Direktori repo = folder tempat file main.ts ini berada.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// Batas dossier sesuai gate bounty (lihat Bagian 13 spec).
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function main(): void {
  const repoDir = dirname(fileURLToPath(import.meta.url));
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

  const gameSrc = join(repoDir, 'game');
  const shotsSrc = join(repoDir, 'screenshots');
  const gameDst = join(outDir, 'game');
  const shotsDst = join(outDir, 'screenshots');

  if (!existsSync(gameSrc)) {
    throw new Error(`main.ts: game/ tidak ditemukan di ${repoDir}`);
  }
  if (!existsSync(join(gameSrc, 'index.html'))) {
    throw new Error('main.ts: game/index.html tidak ditemukan — buildDossier butuh halaman utama game');
  }
  mkdirSync(outDir, { recursive: true });

  // Salin isi game/ dan screenshots/ (bila ada) ke direktori output.
  cpSync(gameSrc, gameDst, { recursive: true });
  if (existsSync(shotsSrc)) {
    cpSync(shotsSrc, shotsDst, { recursive: true });
  } else {
    mkdirSync(shotsDst, { recursive: true });
  }

  const dossier = buildDossier(outDir, CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`dossier.json ditulis ke ${outDir} (${dossier.length} byte)`);
}

main();

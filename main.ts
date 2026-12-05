// main.ts — Entrypoint penyiapan entri "Jelajah Bintang" untuk make.fun.
// Program Node (stdlib saja): salin isi game/ dan screenshots/ dari
// repo ke direktori output, lalu tulis dossier.json dari buildDossier
// (vendor/makefun-game.ts). Direktori repo = folder tempat main.ts ini
// berada. Jangan ubah vendor/makefun-game.ts.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

// Batas dossier sesuai aturan bounty (Bagian 14 spesifikasi).
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function main(): void {
  // Direktori repo = folder tempat file main.ts ini berada.
  const repoDir = dirname(fileURLToPath(import.meta.url));
  // Direktori output dari env, atau /output bila tidak disetel.
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

  // Siapkan direktori output.
  mkdirSync(outDir, { recursive: true });

  // Salin isi game/ dan screenshots/ dari repo ke output.
  for (const nama of ['game', 'screenshots']) {
    const sumber = join(repoDir, nama);
    const tujuan = join(outDir, nama);
    if (!existsSync(sumber)) {
      throw new Error(`Direktori sumber tidak ada: ${sumber}`);
    }
    cpSync(sumber, tujuan, { recursive: true });
  }

  // Bangun dossier dari direktori output, lalu tulis dossier.json.
  const dossier = buildDossier(outDir, CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);

  console.log(`Jelajah Bintang disiapkan di ${outDir}`);
}

try {
  main();
} catch (err) {
  console.error(err);
  process.exit(1);
}

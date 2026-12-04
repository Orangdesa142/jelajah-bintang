// Jelajah Bintang — program entry bounty make.fun.
// Menyalin game/ + screenshots/ ke direktori output, lalu menulis
// dossier.json dengan buildDossier dari vendor/makefun-game.ts.
// Node stdlib saja; tanpa jaringan; tanpa dependensi.

import { cp, mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// Direktori repo ini (tempat main.ts berada).
const repoRoot = resolve(fileURLToPath(new URL('.', import.meta.url)));

// Tujuan penulisan: MAKEFUN_OUTPUT_DIR di luar grader, /output di grader.
function outputDir(): string {
  const env = process.env.MAKEFUN_OUTPUT_DIR;
  return resolve(env && env.trim() !== '' ? env : '/output');
}

// Batas dossier sesuai kontrak bounty (lihat RULES.txt di kit).
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

async function main(): Promise<void> {
  const out = outputDir();
  await mkdir(out, { recursive: true });

  // 1) Salin isi game/ dan screenshots/ ke output.
  await cp(join(repoRoot, 'game'), join(out, 'game'), { recursive: true });
  await cp(join(repoRoot, 'screenshots'), join(out, 'screenshots'), { recursive: true });

  // 2) Tulis dossier.json persis seperti yang ditulis buildDossier.
  const dossier = buildDossier(out, dossierCaps);
  await writeFile(join(out, 'dossier.json'), dossier);

  console.log(`Jelajah Bintang disiapkan di ${out}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

// Jelajah Radar — entri game untuk bounty make.fun "Make the best space exploration game".
//
// Gamenya: terbangkan pesawat luar angkasa di Sektor Zeta-9. Pindai planet dengan radar
// (PING, 15 energi), kumpulkan kristal yang dilepas planet yang terpetakan, hindari asteroid,
// dan kembali ke Markas Zeta untuk mengamankan kristal — kristal yang BELUM DIAMANKAN hilang
// semua kalau lambung hancur atau energi habis di luar markas. 15 planet di 5 sektor, 5 tingkat
// kristal (Data-Shard sampai Inti Bintang), misi Project Horizon + 6 misi samping, 12 medali,
// peta STAR ATLAS, dan layar hasil misi. Semua file lokal, tanpa jaringan.
//
// Menjalankan:
//   node main.ts
//     Menyalin game/ dan screenshots/ ke direktori output, lalu menulis dossier.json di sana.
//     Direktori output diambil dari variabel lingkungan MAKEFUN_OUTPUT_DIR, atau '/output'
//     bila variabel itu tidak diset.
//   Untuk memainkan gamenya secara lokal, sajikan folder game/ dengan server statis apa pun,
//   misalnya dari dalam game/:  python3 -m http.server 8901
//   lalu buka http://localhost:8901/ di browser (putar HP ke landscape).

import {
  closeSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

/** A screenshot file's name: a letter, digit or underscore first, then letters, digits, dot, underscore or hyphen, at most 128 characters. */
const IMAGE_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

/** The first bytes of a PNG file. */
const PNG_HEAD = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
/** The first bytes of a JPEG file. */
const JPEG_HEAD = [0xff, 0xd8, 0xff];

/** lstatSync that answers null instead of throwing when the path cannot be read. */
function lstatOrNull(path: string): ReturnType<typeof lstatSync> | null {
  try {
    return lstatSync(path);
  } catch {
    return null;
  }
}

// The refusal check below is the same block in every make.fun game/app kit main.ts: it
// re-checks, from the directory listings and the first bytes of each screenshot alone,
// what buildDossier would refuse, so a refusal can be reported in plain words instead of
// only as the error buildDossier throws.
function dossierRefusals(dir: string, root: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');

  // The caps that actually bind: the caller's, tightened by the dossier's own limits.
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  const maxPath = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
  const maxFiles = caps.game_max_files ?? Number.POSITIVE_INFINITY;
  const maxGameBytes = caps.game_max_bytes ?? Number.POSITIVE_INFINITY;

  // ---- game/ ----
  const gameStat = lstatOrNull(gameDir);
  if (gameStat === null) {
    // root is the repository this entry was built from: say whether the game is
    // missing there too, or only from the copied output.
    const missingAtSource = !existsSync(join(root, 'game'));
    found.push(
      missingAtSource
        ? 'game/: no such directory: a game is a directory of static files, its index.html at its root'
        : 'game/: no such directory in the output (the repository holds one, so the copy did not happen)',
    );
  } else if (!gameStat.isDirectory()) {
    found.push('game/: not a directory (a game is a directory of static files)');
  } else {
    let entries = 0;
    let totalBytes = 0;
    let indexBytes: number | null = null;
    let indexIsDir = false;
    let filesRefused = false;
    let bytesRefused = false;
    const stack: string[] = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      const abs = rel === '' ? gameDir : join(gameDir, rel);
      let names: string[];
      try {
        names = readdirSync(abs);
      } catch (err) {
        found.push(`game/${rel === '' ? '' : `${rel}/`}: cannot be read (${(err as Error).message})`);
        continue;
      }
      for (const name of names) {
        const relPath = rel === '' ? name : `${rel}/${name}`;
        const pathBytes = Buffer.byteLength(relPath, 'utf8');
        if (pathBytes > maxPath) {
          found.push(`game/${relPath}: a path of ${pathBytes} bytes, over the ${maxPath} allowed (game_path_max_bytes)`);
        }
        const st = lstatOrNull(join(gameDir, relPath));
        if (st === null) {
          found.push(`game/${relPath}: cannot be read`);
          continue;
        }
        entries += 1;
        if (entries > maxFiles && !filesRefused) {
          filesRefused = true;
          found.push(`game/: holds more than the ${maxFiles} files and directories allowed (game_max_files)`);
        }
        if (st.isDirectory()) {
          if (relPath === 'index.html') indexIsDir = true;
          stack.push(relPath);
        } else if (st.isFile()) {
          totalBytes += st.size;
          if (totalBytes > maxGameBytes && !bytesRefused) {
            bytesRefused = true;
            found.push(`game/: its files come to more than the ${maxGameBytes} bytes allowed (game_max_bytes)`);
          }
          if (relPath === 'index.html') indexBytes = st.size;
        } else {
          found.push(`game/${relPath}: a symbolic link or special file (game/ holds plain files and directories only)`);
        }
      }
    }
    if (indexIsDir) {
      found.push('game/index.html: a directory, not the page');
    } else if (indexBytes === null) {
      found.push('game/index.html: no such file: a game is a directory of static files, its index.html at its root');
    } else if (indexBytes > INDEX_HTML_MAX_BYTES) {
      found.push(`game/index.html: ${indexBytes} bytes, over the ${INDEX_HTML_MAX_BYTES} a page may be`);
    }
  }

  // ---- screenshots/ ----
  const shotsStat = lstatOrNull(shotsDir);
  if (shotsStat === null) {
    found.push('screenshots/: no such directory: an entry holds 3 or 4 renders of the game');
  } else if (!shotsStat.isDirectory()) {
    found.push('screenshots/: not a directory');
  } else {
    let names: string[];
    try {
      names = readdirSync(shotsDir);
    } catch (err) {
      found.push(`screenshots/: cannot be read (${(err as Error).message})`);
      names = [];
    }
    // Names starting with '.' are not images of the entry.
    const images = names.filter((n) => !n.startsWith('.'));
    if (images.length === 0) {
      found.push('screenshots/: holds no image (an entry holds 3 or 4 renders of the game)');
    }
    if (images.length > maxShots) {
      found.push(`screenshots/: holds ${images.length} images, over the ${maxShots} allowed (screenshots.max)`);
    }
    for (const name of images) {
      const full = join(shotsDir, name);
      if (!IMAGE_NAME.test(name)) {
        found.push(`screenshots/${name}: an invalid image name (letters, digits, dot, underscore and hyphen only)`);
      }
      const st = lstatOrNull(full);
      if (st === null) {
        found.push(`screenshots/${name}: cannot be read`);
        continue;
      }
      if (!st.isFile()) {
        found.push(`screenshots/${name}: not a file`);
        continue;
      }
      if (st.size > maxShotBytes) {
        found.push(`screenshots/${name}: ${st.size} bytes, over the ${maxShotBytes} allowed (screenshots.max_bytes)`);
      }
      // Only the first 8 bytes are read: enough to tell PNG from JPEG.
      const head = Buffer.alloc(8);
      let fd: number | null = null;
      let got = 0;
      try {
        fd = openSync(full, 'r');
        got = readSync(fd, head, 0, 8, 0);
      } catch {
        found.push(`screenshots/${name}: cannot be read`);
        continue;
      } finally {
        if (fd !== null) closeSync(fd);
      }
      const isPng = got >= 8 && PNG_HEAD.every((b, i) => head[i] === b);
      const isJpeg = got >= 3 && JPEG_HEAD.every((b, i) => head[i] === b);
      if (!isPng && !isJpeg) {
        found.push(`screenshots/${name}: neither PNG nor JPEG (its first bytes match neither format)`);
      }
    }
  }
  return found;
}

/** The report for a DossierError: a plain message when nothing else was found, else a numbered list. */
function refusalReport(dir: string, root: string, caps: DossierCaps, err: DossierError): string {
  const found = dossierRefusals(dir, root, caps);
  const head = `buildDossier refused the entry in ${dir} (built from ${root}): ${err.message}`;
  if (found.length === 0) return head;
  const numbered = found.map((line, i) => `  ${i + 1}. ${line}`);
  return `${head}\n${numbered.join('\n')}`;
}

// The repository this file lives in, and the output directory the dossier goes to.
const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's limits for this bounty (from its gate.json): the dossier text cap,
// at most 4 screenshots of at most 256 KiB each, and the game tree caps.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, here, caps, err));
  process.exitCode = 1;
}

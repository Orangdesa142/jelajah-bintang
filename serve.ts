// Jelajah Bintang — server statis kecil untuk mencoba game di lokal.
// Node stdlib saja. Jalankan:  node serve.ts  (lalu buka http://localhost:8080/)
// Port lain:  node serve.ts --port 9000

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = resolve(join(fileURLToPath(import.meta.url), '..', 'game'));

const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
};

function pickPort(): number {
  const flag = process.argv.indexOf('--port');
  if (flag >= 0 && process.argv[flag + 1]) {
    const n = Number(process.argv[flag + 1]);
    if (Number.isInteger(n) && n > 0 && n < 65536) return n;
  }
  const env = Number(process.env.PORT);
  if (Number.isInteger(env) && env > 0 && env < 65536) return env;
  return 8080;
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    let rel = decodeURIComponent(url.pathname);
    if (rel === '/') rel = '/index.html';
    const target = resolve(join(here, normalize(rel)));
    if (!target.startsWith(here + '/') && target !== here) {
      res.writeHead(403);
      res.end('forbidden');
      return;
    }
    const data = await readFile(target);
    res.writeHead(200, { 'content-type': types[extname(target)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
});

const port = pickPort();
server.listen(port, () => {
  console.log(`Jelajah Bintang jalan di http://localhost:${port}/`);
});

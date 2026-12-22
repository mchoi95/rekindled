// node tools/shot.mjs <path?query> <out.png> [w] [h] [dpr] [waitMs]   (serves the project itself)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.jpg': 'image/jpeg' };
export const serve = (port = 0) => new Promise((res) => { const s = http.createServer(async (q, r) => { try { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const b = await readFile(join(ROOT, p)); r.writeHead(200, { 'content-type': T[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(b); } catch { r.writeHead(404); r.end(); } }); s.listen(port, '127.0.0.1', () => res({ s, port: s.address().port })); });
export const pw = createRequire('/opt/node22/lib/node_modules/playwright/')('playwright');
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , path, out, w = 390, h = 844, dpr = 1, wait = 800] = process.argv;
  const { s, port } = await serve(); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr });
  p.on('console', (m) => { if (m.type() !== 'log' || process.env.V) console.log(m.type(), m.text()); }); p.on('pageerror', (e) => console.log('PAGEERROR', e.stack));
  await p.goto(`http://127.0.0.1:${port}/${path}`); await p.waitForTimeout(+wait); await p.screenshot({ path: out }); await b.close(); s.close();
}

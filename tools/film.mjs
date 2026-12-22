// node tools/film.mjs log out.json           fast pass: every sound cue with its time
// node tools/film.mjs frames dir from to     renders frames as JPEG
// node tools/film.mjs stills out.png t1,t2…  quick look
import { serve, pw } from './shot.mjs'; import { writeFileSync, mkdirSync } from 'fs';
const [, , mode, out, a, b] = process.argv, { s, port } = await serve(), br = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), still = mode === 'stills', dpr = still ? 1 : 2;
const p = await br.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: dpr }); p.on('pageerror', (e) => console.log('PAGEERROR', e.stack)); p.on('console', (m) => { if (/error|atlas/.test(m.type() + m.text())) console.log(m.text()); });
await p.addInitScript(() => { let q = 20261225; window.rnd = () => { q = (Math.imul(q, 1664525) + 1013904223) >>> 0; return q / 4294967296; }; Math.random = () => window.rnd(); }); // the director reseeds window.rnd every frame, so split renders join up
await p.goto(`http://127.0.0.1:${port}/index.html?manual&dpr=${dpr}${mode === 'frames' ? '&hires' : ''}`); await p.waitForFunction('window.rk&&rk.ready', null, { timeout: 90000 }); await p.addScriptTag({ url: '/tools/director.js', type: 'module' }); await p.waitForFunction('window.filmReady'); await p.evaluate(() => document.getElementById('boot')?.remove());
const n = await p.evaluate('director.frames'), run = (x, y) => p.evaluate(async ([i, j]) => { for (let f = i; f < j; f++) await director.frame(f, false); }, [x, y]);
if (mode === 'log') { for (let i = 0; i < n; i += 150) await run(i, Math.min(n, i + 150)); const r = await p.evaluate('({log:director.log,len:director.LEN})'); r.log.sort((x, y) => x[0] - y[0]); writeFileSync(out, JSON.stringify(r)); console.log(n, 'frames', r.len.toFixed(1), 's', r.log.length, 'cues'); }
else if (still) { const ts = a.split(',').map((t) => Math.round(+t * 30)); let at = 0, k = 0; for (const f of ts) { await run(at, f); await p.evaluate((x) => director.frame(x, true), f); await p.screenshot({ path: out.replace('.png', k++ + '.png') }); at = f + 1; } }
else { mkdirSync(out, { recursive: true }); await run(0, +a); const t0 = Date.now(); for (let f = +a; f < Math.min(n, +b); f++) { await p.evaluate((x) => director.frame(x, true), f); await p.screenshot({ path: `${out}/${String(f).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 96 }); if ((f - a) % 60 === 0) console.log(f, ((Date.now() - t0) / 1000).toFixed(0) + 's'); } console.log('done', a, b); }
await br.close(); s.close();

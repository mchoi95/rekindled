// Scripted look at the game with a hand-stepped clock:  node tools/drive.mjs out.png "<query>" "<js run in page>" [w h dpr]
import { serve, pw } from './shot.mjs';
const [, , out, query, js, w = 390, h = 844, dpr = 2] = process.argv;
const { s, port } = await serve(); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr, hasTouch: true });
p.on('console', (m) => { const t = m.text(); if (!t.includes('GL Driver')) console.log(m.type(), t); }); p.on('pageerror', (e) => console.log('PAGEERROR', e.stack));
await p.goto(`http://127.0.0.1:${port}/index.html?${query}`); await p.waitForFunction('window.rk && rk.ready', null, { timeout: 60000 });
await p.evaluate(() => { window.step = async (sec, dt = 1 / 30) => { const n = Math.max(1, Math.round(sec / dt)); for (let i = 0; i < n; i++) { if (i === n - 1) rk.frame(dt); else { rk.gl.time += dt; rk.scene.update(dt); } if (i % 2 === 0) await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); } }; });
const shot = async (name) => p.screenshot({ path: name || out }); await p.exposeFunction('shot', shot);
const r = await p.evaluate(`(async()=>{${js}})()`); if (r !== undefined) console.log(JSON.stringify(r)); if (!js.includes('shot(')) await shot(); await b.close(); s.close();

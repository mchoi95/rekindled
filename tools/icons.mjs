// Paints the app icons and the link preview with the game's own renderer:  node tools/icons.mjs
import { serve, pw, ROOT } from './shot.mjs'; import { writeFileSync } from 'fs';
const { s, port } = await serve(), b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [n, w, h, k] of [['icon-512.png', 512, 512, 'k=icon'], ['icon-192.png', 192, 192, 'k=icon'], ['icon-180.png', 180, 180, 'k=icon'], ['icon-mask.png', 512, 512, 'k=icon&mask'], ['share.jpg', 1200, 630, 'k=share']]) { const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', (e) => console.log(e.stack)); await p.goto(`http://127.0.0.1:${port}/tools/icons.html?w=${w}&h=${h}&${k}`); await p.waitForFunction('window.ok', null, { timeout: 40000 }); await p.screenshot({ path: `${ROOT}/icons/${n}`, ...(n.endsWith('jpg') ? { quality: 88, type: 'jpeg' } : {}) }); await p.close(); }
await b.close(); s.close();

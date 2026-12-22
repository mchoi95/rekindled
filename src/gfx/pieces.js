// The things you swap, and the things in the way. All painted in a 100 x 100 box.
import { TAU, rnd, lin, rad, rr, fill, stroke, clip, glow, ell, solid, rgba, blend, mix } from './paint.js';

// Colour order used everywhere: 0 bauble, 1 bell, 2 star, 3 candle, 4 wreath, 5 heart.
export const HUES = [[1, 0.27, 0.30], [1, 0.74, 0.25], [0.42, 0.78, 1], [0.72, 0.45, 1], [0.38, 0.85, 0.42], [1, 0.50, 0.72]];
export const NAMES = ['baubles', 'bells', 'stars', 'candles', 'wreaths', 'hearts'];

const spec = (c, x, y, rx, ry, rot, a = 0.85) => { c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = rad(c, 0, 0, 1, [[0, `rgba(255,255,255,${a})`], [0.6, `rgba(255,255,255,${a * 0.55})`], [1, 'rgba(255,255,255,0)']]); c.scale(rx, ry); c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore(); };
const inner = (c, path, color, x, y, r, a) => clip(c, path, () => { c.globalCompositeOperation = 'lighter'; glow(c, x, y, r, color, a); });

function bauble(c) {
  const ball = ell(0, 5, 38);
  solid(c, ball, { light: '#ff6f5e', base: '#d91c33', dark: '#7c0726', edge: '#5a0520', r: 58, lx: -14, ly: -14 });
  clip(c, ball, () => {
    // painted band with little stitched stars
    c.save(); c.translate(0, 7); c.rotate(-0.16);
    const band = (g) => { g.moveTo(-46, -8); g.quadraticCurveTo(0, 8, 46, -8); g.lineTo(46, 9); g.quadraticCurveTo(0, 25, -46, 9); g.closePath(); };
    fill(c, band, lin(c, -40, 0, 40, 0, ['#d9a24a', '#ffeeb8', '#ffd36b', '#c27a28']));
    c.strokeStyle = 'rgba(120,20,30,.55)'; c.lineWidth = 2.6; c.beginPath();
    for (let i = 0; i <= 10; i++) { const x = -44 + i * 8.8, y = 8.2 * (1 - (x / 46) ** 2) + 0.5; c[i ? 'lineTo' : 'moveTo'](x, y + (i % 2 ? -3.6 : 3.8)); } c.stroke();
    c.restore();
    c.globalCompositeOperation = 'lighter'; glow(c, 6, 32, 42, '#ff7a3a', 0.6);
  });
  spec(c, -15, -13, 13, 8, -0.7, 0.95); spec(c, -24, 4, 3.2, 6, 0.3, 0.55);
  const cap = (g) => rr(g, -9.5, -42, 19, 12, 3);
  solid(c, cap, { light: '#fff3c0', base: '#eebb4c', dark: '#a2641c', edge: '#5b3410', r: 16, lx: -4, ly: -38, ew: 2.4 });
  c.strokeStyle = 'rgba(110,60,15,.5)'; c.lineWidth = 1.6; for (const x of [-5, 0, 5]) { c.beginPath(); c.moveTo(x, -40); c.lineTo(x, -32); c.stroke(); }
  stroke(c, (g) => g.arc(0, -44.5, 4.6, Math.PI * 0.86, Math.PI * 2.14), '#5b3410', 5.4); stroke(c, (g) => g.arc(0, -44.5, 4.6, Math.PI * 0.86, Math.PI * 2.14), '#f7cf6b', 2.6);
}

function bell(c) {
  solid(c, ell(0, 33, 10.5, 9.5), { light: '#fff0b0', base: '#d98c22', dark: '#7a3f0c', edge: '#5a2d08', r: 14, lx: -4, ly: 29, ew: 2.6 });
  const b = (g) => { g.moveTo(0, -37); g.bezierCurveTo(20, -37, 25, -20, 26, -2); g.bezierCurveTo(27, 12, 33, 17, 40, 23); g.bezierCurveTo(44, 28, 41, 34, 34, 34); g.lineTo(-34, 34); g.bezierCurveTo(-41, 34, -44, 28, -40, 23); g.bezierCurveTo(-33, 17, -27, 12, -26, -2); g.bezierCurveTo(-25, -20, -20, -37, 0, -37); g.closePath(); };
  solid(c, b, { light: '#ffe58a', base: '#f2a71f', dark: '#a34f08', edge: '#5c2d07', r: 60, lx: -13, ly: -16 });
  clip(c, b, () => {
    c.fillStyle = lin(c, -40, 0, 40, 0, [[0, 'rgba(150,70,10,.45)'], [0.22, 'rgba(255,255,240,.0)'], [0.62, 'rgba(255,240,170,.0)'], [1, 'rgba(140,60,5,.55)']]); c.fillRect(-50, -50, 100, 100);
    stroke(c, (g) => { g.moveTo(-42, 21); g.quadraticCurveTo(0, 32, 42, 21); }, 'rgba(120,60,10,.6)', 2.4); stroke(c, (g) => { g.moveTo(-42, 23.4); g.quadraticCurveTo(0, 34.4, 42, 23.4); }, 'rgba(255,248,205,.75)', 1.8);
    stroke(c, (g) => { g.moveTo(-27, 2); g.quadraticCurveTo(0, 10, 27, 2); }, 'rgba(120,60,10,.45)', 2);
    c.globalCompositeOperation = 'lighter'; glow(c, 4, 34, 40, '#ff9a2a', 0.55);
  });
  spec(c, -11, -14, 5.5, 16, 0.22, 0.95); spec(c, -18, 13, 2.6, 6, 0.4, 0.6);
  // ribbon bow at the crown
  const loopL = (g) => { g.moveTo(0, -36); g.bezierCurveTo(-10, -50, -27, -48, -22, -35); g.bezierCurveTo(-19, -28, -8, -30, 0, -36); };
  const loopR = (g) => { g.moveTo(0, -36); g.bezierCurveTo(10, -50, 27, -48, 22, -35); g.bezierCurveTo(19, -28, 8, -30, 0, -36); };
  for (const p of [loopL, loopR]) solid(c, p, { light: '#ff8f78', base: '#d9283c', dark: '#8a0c26', edge: '#58061b', r: 28, lx: -6, ly: -44, ew: 2.2 });
  solid(c, ell(0, -36, 5.4, 5), { light: '#ff9d86', base: '#d9283c', dark: '#8a0c26', edge: '#58061b', r: 8, lx: -2, ly: -38, ew: 2 });
}

function star(c) {
  const P = (r, a) => [Math.cos(a) * r, Math.sin(a) * r + 2], pts = [];
  for (let i = 0; i < 10; i++) pts.push(P(i % 2 ? 21 : 45, -Math.PI / 2 + (i * Math.PI) / 5));
  c.translate(0, 1); c.scale(1.13, 1.13);
  const s = (g) => { // softened tips
    for (let i = 0; i < 10; i += 2) { const a = pts[(i + 9) % 10], b = pts[i], d = pts[i + 1], k = 0.8; const p1 = [mix(a[0], b[0], k), mix(a[1], b[1], k)], p2 = [mix(d[0], b[0], k), mix(d[1], b[1], k)]; g[i ? 'lineTo' : 'moveTo'](p1[0], p1[1]); g.quadraticCurveTo(b[0], b[1], p2[0], p2[1]); g.lineTo(d[0], d[1]); } g.closePath(); };
  stroke(c, s, '#0b2a63', 7);
  fill(c, s, '#3f9fe6');
  clip(c, s, () => {
    for (let i = 0; i < 10; i++) { const a = pts[i], b = pts[(i + 1) % 10], up = i % 2 === 0; const m = Math.atan2(a[1] + b[1], a[0] + b[0]); const L = 0.5 - 0.5 * Math.cos(m - Math.PI * 0.27);
      const col = up ? blend('#5cc2ff', '#124a9e', L * 0.95) : blend('#b5e8ff', '#2b7fd2', L * 0.95);
      fill(c, (g) => { g.moveTo(0, 2); g.lineTo(a[0] * 1.02, a[1] * 1.02); g.lineTo(b[0] * 1.02, b[1] * 1.02); g.closePath(); }, col); }
    c.strokeStyle = 'rgba(240,252,255,.55)'; c.lineWidth = 1.2; for (let i = 0; i < 10; i += 2) { c.beginPath(); c.moveTo(0, 2); c.lineTo(pts[i][0], pts[i][1]); c.stroke(); }
    c.globalCompositeOperation = 'lighter'; glow(c, 0, 2, 24, '#ffe9b0', 0.6); glow(c, 0, 2, 9, '#ffffff', 0.7);
  });
  stroke(c, s, 'rgba(11,42,99,.9)', 1.3);
  spec(c, -13, -10, 4, 8, 0.7, 0.8);
}

function candle(c) {
  // brass dish
  solid(c, ell(0, 36, 34, 8.5), { light: '#fff0b8', base: '#d99a34', dark: '#7d4511', edge: '#4c2708', r: 36, lx: -10, ly: 31, ew: 2.8 });
  const body = (g) => { g.moveTo(-23, -10); g.bezierCurveTo(-23, -19, 23, -19, 23, -10); g.lineTo(23, 32); g.bezierCurveTo(23, 40, -23, 40, -23, 32); g.closePath(); };
  solid(c, body, { light: '#b987f5', base: '#8440d6', dark: '#431688', edge: '#2d0f62', r: 56, lx: -13, ly: 2 });
  clip(c, body, () => {
    c.fillStyle = lin(c, 0, -20, 0, 22, ['rgba(255,150,90,.5)', 'rgba(255,120,120,.0)']); c.globalCompositeOperation = 'lighter'; c.fillRect(-30, -22, 60, 34);
    c.globalCompositeOperation = 'source-over'; c.strokeStyle = 'rgba(255,220,130,.9)'; c.lineWidth = 3; for (const y of [19, 25]) { c.beginPath(); c.moveTo(-26, y); c.quadraticCurveTo(0, y + 7, 26, y); c.stroke(); }
  });
  const wax = (g) => { g.moveTo(-23, -11); g.bezierCurveTo(-22, -20, 22, -20, 23, -11); g.lineTo(23, 0); g.quadraticCurveTo(19.5, 7, 16, 0); g.quadraticCurveTo(13, -4, 10, 2); g.lineTo(10, 10); g.quadraticCurveTo(6.5, 17, 3, 10); g.lineTo(2, 0); g.quadraticCurveTo(-2, -5, -6, 0); g.quadraticCurveTo(-9.5, 7, -13, 0); g.quadraticCurveTo(-16, -4, -18, 3); g.quadraticCurveTo(-21, 7, -23, 2); g.closePath(); };
  solid(c, wax, { light: '#f6e2ff', base: '#c598f7', dark: '#8f52d8', edge: null, r: 36, lx: -6, ly: -14 });
  fill(c, ell(0, -12.6, 17, 3.6), 'rgba(255,214,150,.95)');
  spec(c, -15, 11, 2.8, 13, 0, 0.8);
  c.strokeStyle = '#3c1a2a'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(0, -12); c.lineTo(0, -20); c.stroke();
  const fl = (g) => { g.moveTo(0, -50); g.bezierCurveTo(6, -40, 12, -34, 11, -25); g.bezierCurveTo(10, -16, -10, -16, -11, -25); g.bezierCurveTo(-12, -33, -4, -39, 0, -50); };
  glow(c, 0, -29, 27, '#ffb347', 0.75); fill(c, fl, lin(c, 0, -50, 0, -16, ['#ff8a1f', '#ffc23d', '#fff3b8']));
  fill(c, (g) => { g.moveTo(0, -36); g.bezierCurveTo(4, -30, 5.5, -27, 5, -23.5); g.bezierCurveTo(4, -18, -4, -18, -5, -23.5); g.bezierCurveTo(-5.5, -28, -2, -31, 0, -36); }, '#fffdf0');
}

function wreath(c) {
  const R = rnd(7); const ring = (g) => { g.arc(0, 0, 40, 0, TAU); g.moveTo(17, 0); g.arc(0, 0, 17, 0, TAU, true); };
  c.save();
  // leaves, back to front
  const leaf = (x, y, a, l, w, col, hi) => { c.save(); c.translate(x, y); c.rotate(a); const p = (g) => { g.moveTo(-l, 0); g.quadraticCurveTo(-l * 0.2, -w, l, 0); g.quadraticCurveTo(-l * 0.2, w, -l, 0); }; stroke(c, p, '#07331f', 3); fill(c, p, col); c.strokeStyle = hi; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-l * 0.8, 0); c.lineTo(l * 0.75, 0); c.stroke(); c.restore(); };
  stroke(c, ell(0, 0, 28.5), '#07331f', 27); stroke(c, ell(0, 0, 28.5), '#1a7a45', 22);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 17; i++) {
    const a = (i / 17) * TAU + k * 0.12 + R() * 0.1, r = [36, 22.5, 29.5][k], x = Math.cos(a) * r, y = Math.sin(a) * r, l = -Math.cos(a - Math.PI * 1.25);
    const tone = 0.5 + 0.5 * -l; leaf(x, y, a + Math.PI * 0.5 + (k === 0 ? 0.62 : k === 1 ? -0.55 : 0.12), 10.5, 5.6, blend(blend('#c4ff8e', '#5fd45c', tone), '#1a8a48', k === 2 ? tone * 0.30 : 0.18 + tone * 0.42), 'rgba(225,255,190,.45)');
  }
  c.restore();
  void ring;
  for (let i = 0; i < 7; i++) { const a = -2.6 + i * 0.86, r = 28 + (i % 2 ? 5 : -4); if (Math.abs(a - Math.PI / 2) < 0.42) continue; const x = Math.cos(a) * r, y = Math.sin(a) * r; solid(c, ell(x, y, 4.6), { light: '#ffb09a', base: '#e42a35', dark: '#8f0a22', edge: '#560718', r: 7, lx: x - 1.6, ly: y - 1.8, ew: 1.6, sky: 0.2, rimA: 0.2 }); }
  // bow
  const bow = (p) => solid(c, p, { light: '#ffeab0', base: '#f3b334', dark: '#a9650f', edge: '#5e3207', r: 26, lx: -6, ly: 24, ew: 2.4 });
  bow((g) => { g.moveTo(-1, 31); g.lineTo(-13, 47); g.lineTo(-6, 46.5); g.lineTo(-3, 49); g.lineTo(4, 33); g.closePath(); }); bow((g) => { g.moveTo(1, 31); g.lineTo(13, 47); g.lineTo(6, 46.5); g.lineTo(3, 49); g.lineTo(-4, 33); g.closePath(); });
  bow((g) => { g.moveTo(0, 30); g.bezierCurveTo(-8, 17, -24, 19, -21, 30); g.bezierCurveTo(-19, 39, -8, 38, 0, 30); }); bow((g) => { g.moveTo(0, 30); g.bezierCurveTo(8, 17, 24, 19, 21, 30); g.bezierCurveTo(19, 39, 8, 38, 0, 30); });
  bow(ell(0, 30, 5, 5.4));
}

function heart(c) {
  const h = (g) => { g.moveTo(0, 42); g.bezierCurveTo(-18, 27, -42, 12, -42, -11); g.bezierCurveTo(-42, -31, -14, -40, 0, -19); g.bezierCurveTo(14, -40, 42, -31, 42, -11); g.bezierCurveTo(42, 12, 18, 27, 0, 42); g.closePath(); };
  stroke(c, (g) => g.arc(0, -29, 11, Math.PI * 1.02, Math.PI * 1.98), '#5e0a38', 6.4); stroke(c, (g) => g.arc(0, -29, 11, Math.PI * 1.02, Math.PI * 1.98), '#ffe9f1', 3);
  solid(c, h, { light: '#ff9cc0', base: '#f24d8a', dark: '#a81c58', edge: '#6b0d3d', r: 66, lx: -15, ly: -16 });
  clip(c, h, () => { // woven paper, folded the Nordic way
    c.save(); c.translate(0, 9); c.rotate(Math.PI / 4); const s = 11.5;
    for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) if ((i + j) & 1) { c.fillStyle = lin(c, i * s, j * s, (i + 1) * s, (j + 1) * s, ['#fffaf6', '#ffd9e4']); c.beginPath(); rr(c, i * s - s / 2 + 0.5, j * s - s / 2 + 0.5, s - 1, s - 1, 2); c.fill(); c.strokeStyle = 'rgba(160,30,90,.32)'; c.lineWidth = 1; c.stroke(); }
    c.restore(); c.globalCompositeOperation = 'lighter'; glow(c, 4, 36, 40, '#ff8a4a', 0.5);
  });
  spec(c, -23, -17, 9, 6, -0.6, 0.9); spec(c, 19, -21, 5, 3.2, 0.5, 0.45);
}

// ── specials ────────────────────────────────────────────────────────────────
export function plume(c, L, W, o = {}) { // a phoenix feather lying along x, root at -L/2
  const top = o.top || '#ffe9a3', mid = o.mid || '#ff9b2a', tip = o.tip || '#e2331f', edge = o.edge || '#7a1408';
  const p = (g) => { g.moveTo(-L * 0.5, 0); g.bezierCurveTo(-L * 0.3, -W * 0.9, L * 0.12, -W * 1.15, L * 0.34, -W * 0.72); g.bezierCurveTo(L * 0.42, -W * 0.55, L * 0.44, -W * 0.3, L * 0.5, -W * 0.12); g.bezierCurveTo(L * 0.42, W * 0.12, L * 0.36, W * 0.62, L * 0.22, W * 0.8); g.bezierCurveTo(-L * 0.02, W * 1.1, -L * 0.32, W * 0.7, -L * 0.5, 0); g.closePath(); };
  if (o.edge !== null) stroke(c, p, edge, o.ew ?? 4);
  fill(c, p, lin(c, -L / 2, 0, L / 2, 0, [[0, top], [0.42, mid], [0.86, tip], [1, blend(tip, '#5a0a18', 0.4)]]));
  clip(c, p, () => {
    c.lineWidth = 1.5; const R = rnd(o.seed || 5);
    for (let i = 0; i < 22; i++) { const x = -L * 0.46 + (i / 22) * L * 0.9; for (const s of [-1, 1]) { c.strokeStyle = i % 3 ? `rgba(255,236,170,${0.18 + R() * 0.2})` : 'rgba(120,20,10,.28)'; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + W * 0.7, s * W * 0.5, x + W * 1.5, s * W * 1.2); c.stroke(); } }
    // eye of the feather
    glow(c, L * 0.24, 0, W * 1.1, '#fff0b0', 0.9); fill(c, ell(L * 0.25, -W * 0.02, W * 0.5, W * 0.4), '#c81f2a'); fill(c, ell(L * 0.265, -W * 0.02, W * 0.28, W * 0.22), '#ffd865');
  });
  stroke(c, (g) => { g.moveTo(-L * 0.52, 0); g.quadraticCurveTo(0, -W * 0.1, L * 0.36, -W * 0.05); }, '#fff6d6', o.rib ?? 2.6);
}

function flameStar(c) { // phoenix flame: a little bird made of fire, wings up
  glow(c, 0, 4, 50, '#ff8a2a', 0.65);
  const wing = (s) => (g) => { g.moveTo(s * 4, 14); g.bezierCurveTo(s * 18, 14, s * 30, 4, s * 31, -8); g.bezierCurveTo(s * 37, -14, s * 40, -24, s * 42, -36); g.bezierCurveTo(s * 33, -31, s * 27, -27, s * 22, -20); g.bezierCurveTo(s * 20, -28, s * 21, -34, s * 24, -42); g.bezierCurveTo(s * 12, -34, s * 5, -20, s * 3, -4); g.closePath(); };
  for (const s of [-1, 1]) { stroke(c, wing(s), '#7a0f12', 6); fill(c, wing(s), lin(c, 0, 14, s * 40, -38, ['#fff0a8', '#ffab2e', '#f04a1e'])); c.strokeStyle = 'rgba(255,248,205,.75)'; c.lineWidth = 2; for (const k of [0, 1, 2]) { c.beginPath(); c.moveTo(s * 6, 8 - k * 3); c.quadraticCurveTo(s * (18 + k), -2 - k * 6, s * (33 - k * 7), -22 - k * 6); c.stroke(); } }
  const tail = (g) => { g.moveTo(-9, 12); g.bezierCurveTo(-16, 26, -10, 34, -17, 45); g.bezierCurveTo(-7, 43, -3, 38, 0, 47); g.bezierCurveTo(3, 38, 7, 43, 17, 45); g.bezierCurveTo(10, 34, 16, 26, 9, 12); g.closePath(); };
  stroke(c, tail, '#7a0f12', 6); fill(c, tail, lin(c, 0, 10, 0, 47, ['#ffe89a', '#ff9a26', '#e8361c']));
  const body = (g) => { g.moveTo(0, -32); g.bezierCurveTo(10, -30, 12, -20, 9, -12); g.bezierCurveTo(16, -2, 15, 16, 0, 22); g.bezierCurveTo(-15, 16, -16, -2, -9, -12); g.bezierCurveTo(-12, -20, -10, -30, 0, -32); g.closePath(); };
  stroke(c, body, '#7a0f12', 5.5); fill(c, body, rad(c, 0, 4, 34, ['#fffef0', '#ffe07a', '#ff9d28']));
  const crest = (g) => { g.moveTo(-6, -29); g.quadraticCurveTo(-10, -38, -5, -45); g.quadraticCurveTo(-3, -39, 0, -49); g.quadraticCurveTo(3, -39, 6, -44); g.quadraticCurveTo(10, -37, 6, -29); g.closePath(); };
  stroke(c, crest, '#7a0f12', 5); fill(c, crest, lin(c, 0, -49, 0, -28, ['#f2491f', '#ffc64a']));
  fill(c, ell(-3.8, -21, 2, 2.5), '#4a0d12'); fill(c, ell(3.8, -21, 2, 2.5), '#4a0d12'); fill(c, ell(-3.2, -22, 0.8), '#fff'); fill(c, ell(4.4, -22, 0.8), '#fff'); fill(c, (g) => { g.moveTo(-2.4, -17); g.lineTo(2.4, -17); g.lineTo(0, -12.6); g.closePath(); }, '#d9611a');
  glow(c, 0, 6, 15, '#ffffff', 0.9);
}

function burstRing(c) { // crown of embers around a burst piece
  for (let i = 0; i < 12; i++) { c.save(); c.rotate((i / 12) * TAU); c.translate(0, -42); const l = i % 2 ? 11 : 17; const p = (g) => { g.moveTo(-10, 4); g.bezierCurveTo(-11, -4, -3, -6, 1, -l); g.bezierCurveTo(5, -8, 11, -4, 10, 4); g.quadraticCurveTo(0, 10, -10, 4); }; stroke(c, p, 'rgba(130,20,8,.9)', 3); fill(c, p, lin(c, 0, 7, 0, -l, ['#fff0a6', '#ffae33', '#f4511e'])); c.restore(); }
  stroke(c, ell(0, 0, 41), '#ffb63e', 3); stroke(c, ell(0, 0, 40), '#fff3c0', 1.4);
}

// ── things in the way, and things to carry ──────────────────────────────────
const GIFTS = [
  { a: '#f4574f', b: '#c4202f', d: '#7d0b20', r: '#ffe9b5', rd: '#d99a35', edge: '#4a0616', pat: 'dot' },
  { a: '#57c6b0', b: '#1f8f86', d: '#0c5158', r: '#ffd76b', rd: '#c4811f', edge: '#06303a', pat: 'stripe' },
  { a: '#f3dcb8', b: '#d8b07a', d: '#94683a', r: '#e6313d', rd: '#96112a', edge: '#4b2e14', pat: 'twine' },
  { a: '#8fa0f2', b: '#5161cc', d: '#2a2f86', r: '#fff6e6', rd: '#c9b3a0', edge: '#171a55', pat: 'star' },
];
function gift(c, g) {
  const box = (q) => rr(q, -34, -14, 68, 54, 6), lid = (q) => rr(q, -39, -23, 78, 19, 5);
  glow(c, 0, 14, 50, '#ffd48a', 0.35);
  solid(c, box, { light: g.a, base: g.b, dark: g.d, edge: g.edge, r: 66, lx: -16, ly: -2 });
  clip(c, box, () => {
    c.fillStyle = 'rgba(255,255,255,.22)'; c.strokeStyle = 'rgba(255,255,255,.2)';
    if (g.pat === 'dot') for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) { c.beginPath(); c.arc(-34 + x * 14 + (y % 2) * 7, -4 + y * 11, 2.5, 0, TAU); c.fill(); }
    if (g.pat === 'stripe') { c.lineWidth = 5; for (let x = -80; x < 60; x += 14) { c.beginPath(); c.moveTo(x, 44); c.lineTo(x + 56, -14); c.stroke(); } }
    if (g.pat === 'star') for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) { c.save(); c.translate(-30 + x * 16 + (y % 2) * 8, 0 + y * 12); c.lineWidth = 1.8; c.strokeStyle = 'rgba(255,255,255,.5)'; for (let k = 0; k < 3; k++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(-3.4, 0); c.lineTo(3.4, 0); c.stroke(); } c.restore(); }
    c.fillStyle = 'rgba(20,5,20,.28)'; c.fillRect(-40, -14, 80, 13);
  });
  const rib = (p, x) => { fill(c, p, x); };
  rib((q) => q.rect(-8, -5, 16, 45), lin(c, -8, 0, 8, 0, [g.r, g.r, g.rd])); 
  solid(c, lid, { light: g.a, base: g.b, dark: g.d, edge: g.edge, r: 56, lx: -16, ly: -20 });
  rib((q) => q.rect(-8.5, -23, 17, 19), lin(c, -8, 0, 8, 0, [g.r, g.r, g.rd]));
  const loop = (s) => (q) => { q.moveTo(0, -24); q.bezierCurveTo(s * 8, -47, s * 33, -47, s * 28, -31); q.bezierCurveTo(s * 25, -22, s * 10, -21, 0, -24); q.closePath(); };
  for (const s of [-1, 1]) { solid(c, loop(s), { light: '#ffffff', base: g.r, dark: g.rd, edge: g.edge, r: 34, lx: s * 8 - 6, ly: -40, ew: 2.4 }); fill(c, (q) => { q.moveTo(s * 5, -27); q.quadraticCurveTo(s * 14, -38, s * 23, -33); q.quadraticCurveTo(s * 18, -26, s * 5, -27); }, rgba(g.rd, 0.65)); }
  solid(c, ell(0, -25, 6.4, 6), { light: '#ffffff', base: g.r, dark: g.rd, edge: g.edge, r: 9, lx: -2, ly: -27, ew: 2 });
}

function cracker(c) {
  c.save(); c.rotate(-0.42);
  const end = (s) => (g) => { g.moveTo(s * 20, -8); g.lineTo(s * 45, -17); g.lineTo(s * 40, -9.5); g.lineTo(s * 47, -4); g.lineTo(s * 41, 2.5); g.lineTo(s * 47, 9); g.lineTo(s * 40, 11); g.lineTo(s * 45, 18); g.lineTo(s * 20, 8); g.closePath(); };
  for (const s of [-1, 1]) solid(c, end(s), { light: '#ffeeb0', base: '#f0ae34', dark: '#a6600f', edge: '#55300a', r: 50, lx: s * 30 - 6, ly: -10 });
  const tube = (g) => rr(g, -23, -15.5, 46, 31, 7);
  solid(c, tube, { light: '#ff8b78', base: '#d8263a', dark: '#87102a', edge: '#4d0618', r: 40, lx: -8, ly: -10 });
  clip(c, tube, () => { c.fillStyle = '#1f7d54'; for (const x of [-15, 9]) { c.fillRect(x, -20, 6, 40); c.fillStyle = '#ffe9b0'; c.fillRect(x - 1.8, -20, 1.8, 40); c.fillRect(x + 6, -20, 1.8, 40); c.fillStyle = '#1f7d54'; } c.fillStyle = lin(c, 0, -16, 0, 16, ['rgba(255,255,255,.5)', 'rgba(255,255,255,0)', 'rgba(60,0,30,.35)']); c.fillRect(-24, -16, 48, 32); });
  for (const s of [-1, 1]) stroke(c, (g) => { g.moveTo(s * 22, -10); g.quadraticCurveTo(s * 19, 0, s * 22, 10); }, '#fff2c6', 3.6);
  // star seal
  c.translate(-0.3, 0); c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 3.6 : 8.4, a = -Math.PI / 2 + i * Math.PI / 5; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = '#ffe27a'; c.strokeStyle = '#7b3d0b'; c.lineWidth = 2.6; c.stroke(); c.fill();
  c.restore();
}

function drift(c, hp) {
  const R = rnd(hp * 13 + 3), top = [6, -14, -30][hp - 1];
  const p = (g) => { g.moveTo(-48, 46); g.bezierCurveTo(-52, 26, -47, top + 22, -30, top + 13); g.bezierCurveTo(-25, top - 3, -8, top - 7, 3, top + 3); g.bezierCurveTo(12, top - 4, 30, top + 2, 32, top + 17); g.bezierCurveTo(47, top + 24, 51, 28, 48, 46); g.quadraticCurveTo(0, 51, -48, 46); g.closePath(); };
  if (hp === 3) { c.save(); c.translate(16, top + 4); c.rotate(0.35); stroke(c, (g) => { g.moveTo(0, 6); g.lineTo(0, -17); }, '#4a2b16', 7); stroke(c, (g) => { g.moveTo(0, 6); g.lineTo(0, -17); }, '#a0693a', 4); fill(c, (g) => rr(g, -10, -21, 20, 6, 3), '#4a2b16'); fill(c, (g) => rr(g, -8.6, -19.8, 17.2, 3.6, 1.8), '#c98a4e'); c.restore(); }
  stroke(c, p, '#2f4d8c', 5); fill(c, p, lin(c, 0, top - 6, 0, 48, [[0, '#f3f8ff'], [0.35, '#cfe0fa'], [0.75, '#8aabdf'], [1, '#5f82c6']]));
  clip(c, p, () => {
    // soft folds: each is a lit crest over a blue hollow
    const folds = [[-22, top + 30, 34, 0.1], [20, top + 34, 38, -0.12], [-4, top + 54, 46, 0.05], [30, top + 66, 30, -0.2], [-34, top + 64, 26, 0.25]];
    for (const [x, y, w, a] of folds) { if (y > 44) continue; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = lin(c, 0, -4, 0, 17, ['rgba(74,108,186,.40)', 'rgba(74,108,186,0)']); c.beginPath(); c.moveTo(-w, 4); c.quadraticCurveTo(0, -13, w, 4); c.quadraticCurveTo(0, 34, -w, 4); c.fill(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3; c.beginPath(); c.moveTo(-w * 0.8, 1); c.quadraticCurveTo(0, -14, w * 0.8, 1); c.stroke(); c.restore(); }
    c.fillStyle = rad(c, -14, top + 8, 34, ['rgba(255,255,255,.95)', 'rgba(255,255,255,0)']); c.fillRect(-60, -60, 120, 120);
    c.fillStyle = '#ffffff'; for (let i = 0; i < 9; i++) { c.globalAlpha = 0.6 + R() * 0.4; c.beginPath(); c.arc(-40 + R() * 80, top + 12 + R() * (32 - top), 0.8 + R() * 1.2, 0, TAU); c.fill(); }
  });
  c.globalAlpha = 1;
}

function frost(c) {
  glow(c, 0, 0, 52, '#4fd8ff', 0.4);
  const R = rnd(21); const base = (g) => rr(g, -44, -44, 88, 88, 14);
  fill(c, base, rad(c, 0, 0, 62, ['#2f8fc4', '#1a4f94', '#132a63'])); stroke(c, base, '#0b1a45', 3);
  clip(c, base, () => {
    for (let k = 0; k < 9; k++) { c.save(); c.translate(-4 + R() * 8, 8 + R() * 8); const a = -Math.PI / 2 + (k - 4) * 0.42 + (R() - 0.5) * 0.15; c.rotate(a); const L = (k === 4 ? 56 : 34 + R() * 18), w = 8 + R() * 5;
      fill(c, (g) => { g.moveTo(-6, -w); g.lineTo(L * 0.72, -w * 0.8); g.lineTo(L, 0); g.lineTo(-6, 0); g.closePath(); }, lin(c, 0, 0, L, 0, ['#3aa5dc', '#c9f5ff'])); fill(c, (g) => { g.moveTo(-6, w); g.lineTo(L * 0.72, w * 0.8); g.lineTo(L, 0); g.lineTo(-6, 0); g.closePath(); }, lin(c, 0, 0, L, 0, ['#1f6cb4', '#6fcdf5']));
      c.strokeStyle = 'rgba(235,252,255,.75)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-4, 0); c.lineTo(L, 0); c.stroke(); c.restore(); }
    glow(c, 0, 14, 20, '#c9f4ff', 0.55);
  });
  stroke(c, (g) => rr(g, -42, -42, 84, 84, 13), 'rgba(190,240,255,.55)', 2);
}

function lampBody(c, lit) {
  glow(c, 0, 6, 50, lit ? '#ffb84a' : '#4e6ab0', lit ? 0.6 : 0.25);
  // cobbled footing
  solid(c, (g) => rr(g, -28, 34, 56, 12, 5), { light: '#8f9cc0', base: '#56628f', dark: '#2c3460', edge: '#161b3b', r: 40, lx: -10, ly: 34, ew: 2.4 });
  const glass = (g) => { g.moveTo(-26, -20); g.lineTo(26, -20); g.lineTo(19, 32); g.lineTo(-19, 32); g.closePath(); };
  fill(c, glass, lit ? rad(c, 0, 8, 38, ['#fffbe2', '#ffd873', '#ff9b2c']) : lin(c, 0, -20, 0, 32, ['#38508f', '#22305f', '#18224a']));
  if (!lit) { fill(c, (g) => { g.moveTo(-20, -18); g.lineTo(-8, -18); g.lineTo(-13, 30); g.lineTo(-16, 30); g.closePath(); }, 'rgba(190,215,255,.28)'); }
  const iron = '#1c2244', ih = '#5b689f';
  stroke(c, glass, iron, 6); stroke(c, glass, ih, 2); stroke(c, (g) => { g.moveTo(0, -20); g.lineTo(0, 32); }, iron, 4); stroke(c, (g) => { g.moveTo(0, -20); g.lineTo(0, 32); }, ih, 1.2);
  const roof = (g) => { g.moveTo(-33, -19); g.quadraticCurveTo(-12, -26, -7, -38); g.lineTo(7, -38); g.quadraticCurveTo(12, -26, 33, -19); g.closePath(); };
  solid(c, roof, { light: '#7886bd', base: '#3a4579', dark: '#1d244c', edge: '#11163a', r: 40, lx: -10, ly: -34 });
  const snow = (g) => { g.moveTo(-32, -20); g.bezierCurveTo(-34, -28, -16, -29, -11, -38); g.bezierCurveTo(-7, -47, 7, -47, 11, -38); g.bezierCurveTo(16, -29, 34, -28, 32, -20); g.quadraticCurveTo(26, -14, 20, -20); g.quadraticCurveTo(13, -26, 7, -20); g.quadraticCurveTo(0, -15, -7, -21); g.quadraticCurveTo(-14, -26, -20, -19); g.quadraticCurveTo(-27, -14, -32, -20); };
  if (!lit) { stroke(c, snow, '#3e5c9e', 2.6); fill(c, snow, lin(c, 0, -46, 0, -14, ['#ffffff', '#b9d0f5'])); }
  else { solid(c, ell(0, -42, 5), { light: '#fff3c0', base: '#e5a83c', dark: '#8f5413', edge: '#11163a', r: 8, lx: -2, ly: -44, ew: 2 }); }
}

function iceTile(c, n) {
  const p = (g) => rr(g, -49, -49, 98, 98, 12), R = rnd(n * 31);
  if (n === 1) {
    fill(c, p, lin(c, -49, -49, 49, 49, ['rgba(200,236,255,.80)', 'rgba(118,188,240,.62)', 'rgba(170,222,255,.74)'])); 
    clip(c, p, () => { c.fillStyle = 'rgba(255,255,255,.38)'; for (const [x, w] of [[-30, 14], [-8, 6]]) { c.beginPath(); c.moveTo(x + 40, -52); c.lineTo(x + 40 + w, -52); c.lineTo(x - 40 + w, 52); c.lineTo(x - 40, 52); c.fill(); }
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.4; for (let k = 0; k < 4; k++) { let x = -44 + R() * 88, y = R() < 0.5 ? -46 : 46; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (R() - 0.5) * 24; y += (y > 0 ? -1 : 1) * (6 + R() * 9); c.lineTo(x, y); } c.stroke(); } });
    stroke(c, (g) => rr(g, -47, -47, 94, 94, 11), 'rgba(240,251,255,.95)', 3); stroke(c, p, 'rgba(50,110,180,.6)', 1.4);
  } else {
    fill(c, p, lin(c, 0, -49, 0, 49, ['#bcd8f5', '#93bcea', '#6b9ad8'])); 
    clip(c, p, () => { // fern frost
      c.strokeStyle = 'rgba(240,249,255,.92)'; for (const [x, y, a, L] of [[-49, 49, -0.8, 62], [49, 49, -2.3, 58], [-49, -49, 0.75, 52], [49, -49, 2.4, 60], [0, 52, -1.57, 46]]) { c.save(); c.translate(x, y); c.rotate(a); c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(L, 0); c.stroke(); c.lineWidth = 1.5; for (let k = 6; k < L; k += 7) for (const s of [-1, 1]) { const l = (L - k) * 0.42; c.beginPath(); c.moveTo(k, 0); c.lineTo(k + l * 0.75, s * l * 0.75); c.stroke(); } c.restore(); }
      c.strokeStyle = 'rgba(90,140,210,.35)'; c.lineWidth = 6; c.beginPath(); rr(c, -46, -46, 92, 92, 10); c.stroke(); });
    stroke(c, (g) => rr(g, -46.5, -46.5, 93, 93, 11), '#ffffff', 4); stroke(c, p, 'rgba(50,95,165,.8)', 1.6);
  }
}

function shell(c, n) { // ice around a frostbound piece
  const p = (g) => rr(g, -46, -46, 92, 92, 16), R = rnd(n * 7 + 2);
  fill(c, p, n === 2 ? 'rgba(206,232,255,.62)' : 'rgba(176,220,255,.36)');
  clip(c, p, () => {
    c.fillStyle = lin(c, -46, -46, 46, 46, ['rgba(255,255,255,.65)', 'rgba(255,255,255,0)', 'rgba(255,255,255,0)', 'rgba(110,170,235,.55)']); c.fillRect(-50, -50, 100, 100);
    c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(-20, -48); c.lineTo(-4, -48); c.lineTo(-48, 6); c.lineTo(-48, -14); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.8; for (let k = 0; k < 3 + n * 2; k++) { let x = R() < 0.5 ? -46 : 46, y = -40 + R() * 80; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 3; j++) { x += (x > 0 ? -1 : 1) * (5 + R() * 8); y += (R() - 0.5) * 18; c.lineTo(x, y); } c.stroke(); }
    if (n === 2) for (const [x, y] of [[-46, 46], [46, 46], [46, -46], [-46, -46]]) { c.fillStyle = rad(c, x, y, 40, ['rgba(255,255,255,.95)', 'rgba(255,255,255,0)']); c.fillRect(-50, -50, 100, 100); }
  });
  stroke(c, p, 'rgba(38,84,150,.85)', 4.4); stroke(c, p, 'rgba(236,249,255,.98)', 2.6);
  stroke(c, (g) => { g.moveTo(-38, -30); g.quadraticCurveTo(-38, -38, -28, -38); }, '#fff', 4);
}

// ── effects ────────────────────────────────────────────────────────────────
export function paintFx(A) {
  A.add('glow', 128, 128, (c) => { c.fillStyle = rad(c, 0, 0, 64, [[0, 'rgba(255,255,255,1)'], [0.12, 'rgba(255,255,255,.72)'], [0.3, 'rgba(255,255,255,.34)'], [0.55, 'rgba(255,255,255,.11)'], [0.8, 'rgba(255,255,255,.025)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(-64, -64, 128, 128); });
  A.add('dot', 48, 48, (c) => { c.fillStyle = rad(c, 0, 0, 24, [[0, '#fff'], [0.35, 'rgba(255,255,255,.95)'], [0.6, 'rgba(255,255,255,.4)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(-24, -24, 48, 48); });
  A.add('spark', 96, 96, (c) => { for (const [L, w] of [[46, 5], [30, 4]]) { for (let k = 0; k < 2; k++) { c.save(); c.rotate(k * Math.PI / 2 + (L === 30 ? Math.PI / 4 : 0)); c.fillStyle = lin(c, -L, 0, L, 0, ['rgba(255,255,255,0)', L === 30 ? 'rgba(255,255,255,.5)' : '#fff', 'rgba(255,255,255,0)']); c.beginPath(); c.moveTo(-L, 0); c.quadraticCurveTo(0, -w * 0.4, 0, -w); c.quadraticCurveTo(0, -w * 0.4, L, 0); c.quadraticCurveTo(0, w * 0.4, 0, w); c.quadraticCurveTo(0, w * 0.4, -L, 0); c.fill(); c.restore(); } } glow(c, 0, 0, 16, '#ffffff', 1); });
  A.add('ring', 256, 256, (c) => { c.fillStyle = rad(c, 0, 0, 128, [[0, 'rgba(255,255,255,0)'], [0.6, 'rgba(255,255,255,0)'], [0.82, 'rgba(255,255,255,.35)'], [0.9, 'rgba(255,255,255,1)'], [0.94, 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(-128, -128, 256, 256); });
  A.add('beam', 256, 48, (c) => { c.save(); c.scale(1, 24 / 128); c.fillStyle = rad(c, 0, 0, 128, [[0, '#fff'], [0.25, 'rgba(255,255,255,.7)'], [0.6, 'rgba(255,255,255,.2)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(-128, -128, 256, 256); c.restore(); });
  A.add('puff', 128, 128, (c) => { const R = rnd(5); for (let i = 0; i < 16; i++) { const a = R() * TAU, r = R() * 28, x = Math.cos(a) * r, y = Math.sin(a) * r, s = 16 + R() * 18; c.fillStyle = rad(c, x, y, s, ['rgba(255,255,255,.22)', 'rgba(255,255,255,0)']); c.fillRect(-64, -64, 128, 128); } });
  for (let v = 0; v < 3; v++) A.add('flake' + v, 48, 48, (c) => { c.strokeStyle = '#fff'; for (let k = 0; k < 6; k++) { c.save(); c.rotate((k / 6) * TAU); c.lineWidth = 2.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -20); c.stroke(); c.lineWidth = 2; for (const [y, l] of [[[-8, 5], [-14, 5]], [[-11, 7]], [[-6, 4], [-11, 6], [-16, 3]]][v]) { c.beginPath(); c.moveTo(-l, y - l * 0.7); c.lineTo(0, y); c.lineTo(l, y - l * 0.7); c.stroke(); } c.restore(); } });
  A.add('shard', 32, 40, (c) => { fill(c, (g) => { g.moveTo(0, -19); g.lineTo(10, -2); g.lineTo(4, 18); g.lineTo(-9, 8); g.closePath(); }, lin(c, -10, -18, 10, 18, ['#ffffff', '#a9dcff', '#5aa8ea'])); fill(c, (g) => { g.moveTo(0, -19); g.lineTo(1, 4); g.lineTo(-9, 8); g.closePath(); }, 'rgba(255,255,255,.7)'); });
  A.add('clump', 40, 40, (c) => { fill(c, ell(0, 0, 17, 15), rad(c, 0, 0, 20, ['#ffffff', '#dfeeff', '#94b6ea'], -5, -6)); });
  A.add('paper', 20, 12, (c) => { fill(c, (g) => rr(g, -9, -5, 18, 10, 2), '#fff'); });
  A.add('leaf', 72, 26, (c) => plume(c, 68, 10, { edge: null, rib: 1.6 }));
  A.add('arrow', 40, 40, (c) => { stroke(c, (g) => { g.moveTo(-11, -7); g.lineTo(0, 6); g.lineTo(11, -7); }, '#fff', 6); });
}

function medal(c, lit) {
  const P = lit ? { edge: '#6b2a12', a: '#fff2c4', b: '#ffc04a', d: '#d97a1c', in1: '#fff8e2', in2: '#ffe0a0' } : { edge: '#1c2a5c', a: '#dff0ff', b: '#8fb4ea', d: '#4d6fb8', in1: '#b9d4f7', in2: '#7fa3de' };
  solid(c, ell(0, 4, 44, 42), { light: P.d, base: P.d, dark: blend(P.d, '#2a1030', 0.4), edge: P.edge, r: 50 });
  solid(c, ell(0, 0, 43, 40), { light: P.a, base: P.b, dark: P.d, edge: null, r: 60, lx: -12, ly: -14 });
  fill(c, ell(0, 0, 33, 30.5), P.d); fill(c, ell(0, 1.4, 32, 29.5), rad(c, 0, 0, 38, [P.in1, P.in2], -6, -8));
  if (!lit) { c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 1.6; for (let k = 0; k < 6; k++) { c.save(); c.rotate(k * TAU / 6 + 0.3); c.beginPath(); c.moveTo(14, 0); c.lineTo(27, 0); c.moveTo(19, 0); c.lineTo(23, -4); c.moveTo(19, 0); c.lineTo(23, 4); c.stroke(); c.restore(); } }
}
function starlet(c, on) { const p = (g) => { for (let i = 0; i < 10; i++) { const q = i % 2 ? 7 : 15, a = -Math.PI / 2 + i * Math.PI / 5; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); }; stroke(c, p, on ? '#6b2a12' : '#1c2a5c', 5); fill(c, p, on ? lin(c, 0, -15, 0, 13, ['#fff3b8', '#ffc02e', '#ef8a1a']) : '#5a78bd'); }

export function paintPieces(A) {
  A.add('medal0', 100, 100, (c) => medal(c, false)); A.add('medal1', 100, 100, (c) => medal(c, true)); A.add('st1', 38, 38, (c) => starlet(c, true)); A.add('st0', 38, 38, (c) => starlet(c, false));
  [bauble, bell, star, candle, wreath, heart].forEach((f, i) => A.add('g' + i, 108, 108, f));
  A.add('shadow', 100, 60, (c) => { c.save(); c.scale(1, 0.5); c.fillStyle = rad(c, 0, 0, 50, ['rgba(6,8,30,.75)', 'rgba(6,8,30,.4)', 'rgba(6,8,30,0)']); c.fillRect(-50, -50, 100, 100); c.restore(); });
  A.add('feather', 128, 44, (c) => plume(c, 116, 15, {}));
  A.add('burst', 124, 124, burstRing);
  A.add('flame', 110, 110, flameStar);
  GIFTS.forEach((g, i) => A.add('gift' + i, 108, 108, (c) => { c.translate(0, 2); gift(c, g); }));
  A.add('cracker', 112, 108, cracker);
  for (const n of [1, 2, 3]) A.add('drift' + n, 108, 116, (c) => { c.translate(0, 2); drift(c, n); });
  A.add('frost', 110, 110, frost);
  A.add('lamp0', 108, 108, (c) => lampBody(c, false)); A.add('lamp1', 108, 108, (c) => lampBody(c, true));
  A.add('ice1', 104, 104, (c) => iceTile(c, 1)); A.add('ice2', 104, 104, (c) => iceTile(c, 2));
  A.add('shell1', 104, 104, (c) => shell(c, 1)); A.add('shell2', 104, 104, (c) => shell(c, 2));
}

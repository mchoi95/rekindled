// Paints one level's board: frosted tray, snow on its shoulders, icicles, railway and doorsteps.
import { rnd, lin, rr, TAU } from './paint.js';

export function paintBoard(board, cell, dpr) {
  const { W, H } = board, pad = 26, cv = document.createElement('canvas'), s = cell;
  cv.width = Math.ceil((W * s + pad * 2) * dpr); cv.height = Math.ceil((H * s + pad * 2) * dpr);
  const c = cv.getContext('2d'); c.scale(dpr, dpr); c.translate(pad, pad); c.lineCap = c.lineJoin = 'round';
  const open = (r, q) => r >= 0 && q >= 0 && r < H && q < W && board.open[r * W + q];
  const all = (e, rad, style, dy = 0) => { c.fillStyle = style; c.beginPath(); for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) if (open(r, q)) { rr(c, q * s - e, r * s - e + dy, s + 2 * e, s + 2 * e, rad + e); const X = q * s, Y = r * s + dy; if (open(r, q + 1)) c.rect(X + s / 2, Y - e, s, s + 2 * e); if (open(r + 1, q)) c.rect(X - e, Y + s / 2, s + 2 * e, s); } c.fill('nonzero'); };
  const R = rnd(board.level.id * 17 + 5), cr = s * 0.22;
  all(13, cr, 'rgba(8,10,34,.16)', 7); all(9, cr, 'rgba(8,10,34,.22)', 5);
  all(8, cr, '#1d2552'); all(6.6, cr, lin(c, 0, -8, 0, H * s, ['#dfeafc', '#9fb6e4', '#7389c6'])); all(3.4, cr, '#334585'); all(1.2, cr, lin(c, 0, 0, 0, H * s, ['#1b2454', '#141b42']));
  for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) if (open(r, q)) {
    const x = q * s, y = r * s, alt = (r + q) % 2;
    c.fillStyle = lin(c, x, y, x, y + s, alt ? ['rgba(94,120,200,.30)', 'rgba(76,98,176,.22)'] : ['rgba(70,92,168,.22)', 'rgba(56,74,146,.16)']); c.beginPath(); rr(c, x + 1.2, y + 1.2, s - 2.4, s - 2.4, s * 0.17); c.fill();
    c.strokeStyle = 'rgba(190,212,255,.10)'; c.lineWidth = 1; c.beginPath(); rr(c, x + 1.7, y + 1.7, s - 3.4, s - 3.4, s * 0.16); c.stroke();
  }
  // railway
  if (board.train.length) {
    const T = board.train.map((i) => [i % W, (i / W) | 0]), n = T.length, loop = board.adjacent(board.train[0], board.train[n - 1]);
    const P = (k) => T[(k + n) % n], mid = ([x, y]) => [(x + 0.5) * s, (y + 0.5) * s];
    const seg = (off, style, w) => { c.strokeStyle = style; c.lineWidth = w; c.beginPath(); for (let k = 0; k < n; k++) { const m = mid(T[k]), a = k > 0 || loop ? mid(P(k - 1)) : [m[0] - (mid(P(1))[0] - m[0]), m[1] - (mid(P(1))[1] - m[1])], b = k < n - 1 || loop ? mid(P(k + 1)) : [m[0] * 2 - mid(P(k - 1))[0], m[1] * 2 - mid(P(k - 1))[1]]; const e0 = [(m[0] + a[0]) / 2, (m[1] + a[1]) / 2], e1 = [(m[0] + b[0]) / 2, (m[1] + b[1]) / 2]; const nrm = (p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return [-dy / l * off, dx / l * off]; }; const n0 = nrm(a, m), n1 = nrm(m, b); c.moveTo(e0[0] + n0[0], e0[1] + n0[1]); if (n0[0] === n1[0] && n0[1] === n1[1]) c.lineTo(e1[0] + n1[0], e1[1] + n1[1]); else c.quadraticCurveTo(m[0] + n0[0] + n1[0], m[1] + n0[1] + n1[1], e1[0] + n1[0], e1[1] + n1[1]); } c.stroke(); };
    c.save(); seg(0, 'rgba(18,14,40,.55)', s * 0.80);
    c.setLineDash([s * 0.10, s * 0.15]); c.lineCap = 'butt'; seg(0, '#8a5b38', s * 0.70); c.setLineDash([]); c.lineCap = 'round';
    for (const o of [-1, 1]) { seg(o * s * 0.25, '#20264f', s * 0.10); seg(o * s * 0.25, '#c3cdee', s * 0.055); } c.restore();
    if (!loop) for (const [k, d] of [[0, 1], [n - 1, -1]]) { const m = mid(T[k]), o = mid(P(k + d)), dx = Math.sign(m[0] - o[0]), dy = Math.sign(m[1] - o[1]), x = m[0] + dx * s * 0.56, y = m[1] + dy * s * 0.56; c.save(); c.translate(x, y); c.rotate(Math.atan2(dy, dx)); c.fillStyle = '#241a3a'; c.beginPath(); rr(c, -s * 0.16, -s * 0.5, s * 0.32, s, s * 0.12); c.fill(); c.fillStyle = lin(c, 0, -s * 0.5, 0, s * 0.5, ['#c3667a', '#7c2f42']); c.beginPath(); rr(c, -s * 0.12, -s * 0.46, s * 0.24, s * 0.92, s * 0.1); c.fill(); c.fillStyle = '#ffd36b'; c.beginPath(); c.moveTo(-dx * 0 + s * (k ? -0.02 : 0.05) - s * 0.05, -s * 0.12); c.lineTo(s * (k ? 0.08 : -0.07), 0); c.lineTo(s * (k ? -0.07 : 0.0) , s * 0.12); c.fill(); c.restore(); }
  }
  // doorsteps for presents
  for (let i = 0; i < board.n; i++) if (board.exit[i]) { const x = (i % W) * s, y = ((i / W) | 0) * s + s; c.fillStyle = '#5a2b16'; c.beginPath(); rr(c, x + s * 0.06, y - 2, s * 0.88, 13, 5); c.fill(); c.fillStyle = lin(c, 0, y - 1, 0, y + 10, ['#ffe6a0', '#ffad42', '#d9702a']); c.beginPath(); rr(c, x + s * 0.09, y - 0.5, s * 0.82, 9.5, 4); c.fill(); c.strokeStyle = '#8a3f16'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + s * 0.4, y + 2.2); c.lineTo(x + s * 0.5, y + 6.4); c.lineTo(x + s * 0.6, y + 2.2); c.stroke(); }
  // snow along every top edge, icicles under the bottom ones
  for (let r = 0; r <= H; r++) { let q = 0; while (q < W) { if (open(r, q) && !open(r - 1, q)) { let e = q; while (e < W && open(r, e) && !open(r - 1, e)) e++; const x0 = q * s - 7, x1 = e * s + 7, y = r * s - 5, n = Math.max(2, Math.round((x1 - x0) / 26)), st = (x1 - x0) / n; const P = new Path2D(); P.moveTo(x0, y + 1); P.quadraticCurveTo(x0 - 3, y - 8, x0 + 9, y - 9); for (let k = 0; k < n; k++) P.quadraticCurveTo(x0 + (k + 0.5) * st, y - 11 - R() * 8, k === n - 1 ? x1 - 9 : x0 + (k + 1) * st, y - 9 - (k === n - 1 ? 0 : R() * 3)); P.quadraticCurveTo(x1 + 3, y - 8, x1, y + 1); for (let k = n - 1; k >= 0; k--) P.quadraticCurveTo(x0 + (k + 0.5) * st, y + 3 + R() * 7, x0 + k * st, y + (k ? R() * 3 : 1)); P.closePath(); c.strokeStyle = 'rgba(38,52,108,.75)'; c.lineWidth = 2.4; c.stroke(P); c.fillStyle = lin(c, 0, y - 18, 0, y + 9, ['#ffffff', '#e4eefe', '#a9c1ec']); c.fill(P); q = e; } else q++; } }
  for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) if (open(r, q) && !open(r + 1, q) && !board.exit[r * W + q]) for (let k = 0; k < 3; k++) if (R() < 0.75) { const x = (q + 0.15 + (k + R() * 0.6) * 0.27) * s, l = 5 + R() * 11, y = (r + 1) * s + 5.5; c.fillStyle = lin(c, 0, y, 0, y + l, ['rgba(232,244,255,.95)', 'rgba(150,195,245,.75)']); c.beginPath(); c.moveTo(x - 2.6, y); c.lineTo(x + 2.6, y); c.quadraticCurveTo(x + 0.8, y + l * 0.6, x, y + l); c.quadraticCurveTo(x - 0.8, y + l * 0.6, x - 2.6, y); c.fill(); }
  void TAU;
  return { cv, pad };
}

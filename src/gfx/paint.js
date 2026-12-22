// Brushes shared by everything that is painted at start-up.
export const TAU = Math.PI * 2;
export function rnd(seed) { let s = (seed * 16807 + 11) % 2147483647; if (s <= 0) s += 2147483646; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
export const mix = (a, b, t) => a + (b - a) * t;
export const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const rgba = (h, a) => { const c = hex(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
export const blend = (h1, h2, t) => { const a = hex(h1), b = hex(h2); return '#' + a.map((v, i) => Math.round(mix(v, b[i], t)).toString(16).padStart(2, '0')).join(''); };
export function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => (Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (stops.length - 1), s))); return g; }
export function rad(c, x, y, r, stops, fx = x, fy = y, r0 = 0) { const g = c.createRadialGradient(fx, fy, r0, x, y, r); stops.forEach((s, i) => (Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (stops.length - 1), s))); return g; }
export function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
export function shape(c, fn) { c.beginPath(); fn(c); }
export function fill(c, fn, style) { c.beginPath(); fn(c); c.fillStyle = style; c.fill(); }
export function stroke(c, fn, style, w) { c.beginPath(); fn(c); c.strokeStyle = style; c.lineWidth = w; c.stroke(); }
export function clip(c, fn, inner) { c.save(); c.beginPath(); fn(c); c.clip(); inner(c); c.restore(); }
export function glow(c, x, y, r, color, a = 1) { c.fillStyle = rad(c, x, y, r, [[0, rgba(color, a)], [0.35, rgba(color, a * 0.45)], [1, rgba(color, 0)]]); c.fillRect(x - r, y - r, r * 2, r * 2); }
export const ell = (x, y, rx, ry = rx, rot = 0) => (c) => c.ellipse(x, y, rx, ry, rot, 0, TAU);

// Fill a silhouette with soft form: body gradient, cool light from top left, warm bounce below, dark edge.
export function solid(c, path, { light, base, dark, edge, lx = -14, ly = -18, r = 62, rim = '#ffd9a0', rimA = 0.38, sky = 0.26, ew = 3 }) {
  const q = Math.min(1, Math.max(0.16, r / 52));
  if (edge) stroke(c, path, edge, ew * 2);
  fill(c, path, rad(c, 0, 0, r, [[0, light], [0.45, base], [1, dark]], lx, ly));
  clip(c, path, () => {
    c.lineWidth = 9 * q; c.strokeStyle = rgba(edge || dark, 0.35); c.save(); c.translate(-3 * q, -4 * q); c.beginPath(); path(c); c.stroke(); c.restore();
    c.lineWidth = 4 * q; c.strokeStyle = rgba(rim, rimA); c.save(); c.translate(-2.4 * q, -2.8 * q); c.globalCompositeOperation = 'lighter'; c.beginPath(); path(c); c.stroke(); c.restore();
    c.lineWidth = 4 * q; c.strokeStyle = `rgba(235,245,255,${sky})`; c.save(); c.translate(2.4 * q, 2.8 * q); c.beginPath(); path(c); c.stroke(); c.restore();
  });
  if (edge) stroke(c, path, rgba(edge, 0.9), 1.4);
}
// Rounded snow cap that sits along a list of points, with drips.
export function snowCap(c, pts, th, seed = 1, drip = 1) {
  const R = rnd(seed); c.beginPath(); const n = pts.length;
  c.moveTo(pts[0][0] - th * 0.3, pts[0][1] + th * 0.35);
  c.quadraticCurveTo(pts[0][0] - th * 0.5, pts[0][1] - th * 0.7, pts[0][0] + th * 0.5, pts[0][1] - th * 0.9);
  for (let i = 1; i < n; i++) { const [x, y] = pts[i], [px, py] = pts[i - 1]; const mx = (x + px) / 2, my = (y + py) / 2; c.quadraticCurveTo(mx, my - th * (0.85 + R() * 0.5), x - (i === n - 1 ? th * 0.4 : 0), y - th * 0.8); }
  const e = pts[n - 1]; c.quadraticCurveTo(e[0] + th * 0.6, e[1] - th * 0.6, e[0] + th * 0.3, e[1] + th * 0.35);
  for (let i = n - 1; i > 0; i--) {
    const [x, y] = pts[i], [px, py] = pts[i - 1], L = Math.hypot(x - px, y - py), k = Math.max(1, Math.round(L / (th * 1.5)));
    for (let j = 0; j < k; j++) { const t1 = 1 - (j + 1) / k, tm = 1 - (j + 0.5) / k, d = th * (0.25 + R() * 0.75 * drip); c.quadraticCurveTo(mix(px, x, tm), mix(py, y, tm) + d, mix(px, x, t1), mix(py, y, t1) + th * 0.12); }
  }
  c.closePath();
}

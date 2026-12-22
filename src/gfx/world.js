// Draws the village: buildings that wake one window at a time, trees, lamps, hills and light on snow.
import { GL } from './gl.js';
import { rnd } from './paint.js';
const col = GL.col, mix = (a, b, t) => a + (b - a) * t, cl = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const BULB = [[1, 0.28, 0.25], [1, 0.8, 0.35], [0.4, 0.75, 1], [0.8, 0.5, 1], [0.4, 0.95, 0.5]];
export const HEROES = [null, 'gate', 'cabin', 'candle', 'well', 'bakery', 'post', 'nook', 'sweep', 'inn', 'toys', 'sleigh', 'depot', 'school', 'chapel', 'clock', 'glass', 'forge', 'station', 'signal', 'books', 'lampl', 'boat', 'pavilion', 'works', 'mill', 'arch', 'hall', 'play', 'observ', 'great'];
const NAT = { sq: [34, 42], arch: [34, 48], round: [38, 38], lancet: [26, 58], shop: [88, 50] };

export class World {
  constructor(S, meta) { this.S = S; this.M = meta; }
  // how many separate lights a building has
  lights(name) { return name === 'great' ? 14 : Math.max(1, this.M[name].win.length + (this.M[name].bulb.length ? 1 : 0)); }

  // lit: 0..1 overall warmth. on: optional per-window brightness function.
  building(gl, name, x, y, s, lit, t, on, o = {}) {
    if (name === 'great') return this.great(gl, x, y, s * 0.95, lit, t, on, o);
    const S = this.S, m = this.M[name], a = o.a ?? 1, dir = o.flip ? -1 : 1, haze = o.haze || 0;
    const c = col(mix(mix(0.46, 1, lit), 0.42, haze), mix(mix(0.57, 0.93, lit), 0.47, haze), mix(mix(0.92, 0.88, lit), 0.78, haze), a), fx = GL.fx(0, 0.5 * (1 - lit) + haze * 0.3);
    if (m.wheel) { gl.spr(S.wheel, x + m.wheel[0] * s * dir, y + m.wheel[1] * s, s * 0.95, s * 0.95, lit > 0.3 ? t * 0.55 * lit : 0, c, fx); }
    gl.spr(S[name], x, y, s * dir, s, 0, c, fx);
    const cold = 1 - lit;
    if (cold > 0.02) for (const e of m.eave) { const L = Math.hypot(e[2] - e[0], e[3] - e[1]), n = Math.max(1, Math.round(L / 54)), an = Math.atan2(e[3] - e[1], (e[2] - e[0]) * dir) ; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, w = L / n / 64; if (Math.abs(an) < 0.3 || Math.abs(an) > 2.84) gl.spr(S.icicles, x + mix(e[0], e[2], u) * s * dir, y + mix(e[1], e[3], u) * s - 2 * s + cold * 0 + (1 - cold) * 6 * s, s * w, s * 0.95, 0, col(0.85, 0.95, 1, cold * a)); } }
    const W = m.win; let any = 0;
    for (let i = 0; i < W.length; i++) {
      const w = W[i], v = on ? on(i) : lit; if (v <= 0.01) continue; any = Math.max(any, v);
      const fl = 0.93 + 0.07 * Math.sin(t * (2.1 + (i % 3) * 0.7) + i * 2.3), N = NAT[w.t], wx = x + w.x * s * dir, wy = y + w.y * s, k = Math.min(1, v), pop = v > 1 ? v - 1 : 0;
      gl.spr(S['w:' + w.t + w.v], wx, wy, (w.w / (N[0] - 4)) * s * dir, (w.h / (N[1] - 4)) * s, 0, col(fl, fl, fl, k * a * (w.k === 2 ? 0.62 : 1) * (1 - haze * 0.35)));
      const g = (Math.max(w.w, w.h) / 42) * s * (1 + pop * 1.6); gl.spr(S.glow, wx, wy, g * (w.t === 'shop' ? 1.5 : 1.05), g, 0, col(1, 0.62, 0.24, (0.36 * k * fl + pop * 0.42) * a * (1 - haze * 0.5), 1));
    }
    const warm = on ? any * mix(0.3, 1, lit) : lit;
    if (warm > 0.02) {
      for (const p of m.pool) gl.spr(S.ground, x + p[0] * s * dir, y + 5 * s, (p[2] / 105) * s, (p[2] / 150) * s, 0, col(1, 0.60, 0.24, 0.42 * warm * a * (1 - haze * 0.6), 0.9));
      if (m.hearth) { const [hx, hy, hw, hh] = m.hearth; gl.spr(S.glow, x + hx * s * dir, y + (hy - hh * 0.45) * s, s * 0.9, s * 0.9, 0, col(1, 0.5, 0.15, 0.8 * warm * a, 1)); gl.flame(x + (hx - 8) * s * dir, y + hy * s, hw * 0.8 * s, hh * 1.05 * s, 0.17, warm * a, 0.3); gl.flame(x + (hx + 9) * s * dir, y + hy * s, hw * 0.6 * s, hh * 0.8 * s, 0.53, warm * a, 0.3); }
      if (m.clock) { const [cx, cy, r] = m.clock, X = x + cx * s * dir, Y = y + cy * s, q = (r / 33) * s; gl.spr(S.clocklit, X, Y, q, q, 0, col(1, 1, 1, warm * a)); gl.spr(S.glow, X, Y, q * 1.2, q * 1.2, 0, col(1, 0.66, 0.28, 0.35 * warm * a, 1)); const d = col(0.32, 0.12, 0.08, warm * a); gl.spr(S.hand, X, Y, q * 1.3, q * 0.62, t * 0.021 + 5.7, d); gl.spr(S.hand, X, Y, q, q * 0.92, t * 0.25, d); }
      for (let i = 0; i < m.bulb.length; i++) { const b = m.bulb[i], B = BULB[b[2]], tw = 0.72 + 0.28 * Math.sin(t * 2.4 + i * 1.7), X = x + b[0] * s * dir, Y = y + b[1] * s; gl.spr(S.dot, X, Y, 0.17 * s, 0.17 * s, 0, col(B[0], B[1], B[2], warm * a, 0.4)); gl.spr(S.glow, X, Y, 0.27 * s, 0.27 * s, 0, col(B[0], B[1], B[2], 0.62 * tw * warm * a, 1)); }
      if (!o.noSmoke) for (let j = 0; j < m.smoke.length; j++) for (let i = 0; i < 4; i++) { const [sx, sy] = m.smoke[j], u = (t * 0.16 + i / 4 + j * 0.13) % 1; gl.spr(S.puff, x + (sx * dir + Math.sin(u * 4 + i) * 7 + u * 20) * s, y + (sy - u * 74) * s, s * (0.12 + u * 0.4), s * (0.12 + u * 0.4), u * 2 + i, col(0.80, 0.78, 0.92, 0.42 * Math.sin(u * 3.14) * warm * a * (1 - haze))); }
    }
  }

  // the great tree: garlands, baubles and a star; lit 0..1 fills from the bottom up
  great(gl, x, y, s, lit, t, on, o = {}) {
    const S = this.S, a = o.a ?? 1, amb = o.amb ?? lit;
    gl.spr(S.ground, x, y + 4 * s, 2.1 * s, 1.5 * s, 0, col(0.1, 0.12, 0.3, 0.55 * a));
    gl.spr(S.great, x, y, s, s, 0, col(mix(0.45, 1, amb), mix(0.58, 0.97, amb), mix(0.9, 0.86, amb), a), GL.fx(0, 0.4 * (1 - amb)));
    if (lit > 0.01) { gl.spr(S.ground, x, y + 8 * s, 2.6 * s, 1.9 * s, 0, col(1, 0.58, 0.22, 0.5 * lit * a, 0.9)); gl.spr(S.glow, x, y - 190 * s, 5 * s, 6.4 * s, 0, col(1, 0.55, 0.2, 0.20 * lit * a, 1)); }
    if (!this.treeLights) { const L = []; const R = rnd(5); for (let r = 0; r < 11; r++) { const v = 0.12 + r * 0.076, w = 168 * (1 - v) * 0.86, n = Math.max(2, Math.round(w / 12)); for (let i = 0; i <= n; i++) { const u = (i / n) * 2 - 1; L.push({ x: u * w, y: -400 * v + (1 - u * u) * 13 + u * 11, v, c: (i + r) % 5, big: (i * 7 + r * 3) % 5 === 0, p: R() * 6 }); } } L.sort((p, q) => p.v - q.v); this.treeLights = L; }
    const L = this.treeLights, n = L.length;
    for (let i = 0; i < n; i++) { const b = L[i], v = on ? on(Math.floor((i / n) * 14)) : cl(lit * 1.25 * n - i) ; if (v < 0.02) continue; const B = BULB[b.c], tw = 0.7 + 0.3 * Math.sin(t * 2.2 + b.p), X = x + b.x * s, Y = y + b.y * s, k = Math.min(1, v); if (b.big) gl.spr(S['g' + [0, 1, 2, 0, 1][b.c]], X, Y + 5 * s, 0.19 * s, 0.19 * s, 0, col(1, 1, 1, k * a)); else gl.spr(S.dot, X, Y, 0.16 * s, 0.16 * s, 0, col(1, 0.95, 0.8, k * a, 0.5)); gl.spr(S.glow, X, Y, (b.big ? 0.46 : 0.34) * s, (b.big ? 0.46 : 0.34) * s, 0, col(B[0], B[1], B[2], 0.62 * tw * k * a, 1)); }
    const st = o.star ?? (lit > 0.96 ? 1 : 0), sy = y - 412 * s; gl.spr(S.treestar, x, sy, s * 0.62, s * 0.62, Math.sin(t * 0.8) * 0.04, col(mix(0.5, 1, st), mix(0.6, 1, st), mix(0.9, 1, st), a), GL.fx(0, 0.6 * (1 - st)));
    if (st > 0.01) { gl.spr(S.glow, x, sy, 2.1 * s, 2.1 * s, 0, col(1, 0.68, 0.28, 0.5 * st * a, 1)); gl.spr(S.spark, x, sy, 2.0 * s * (0.9 + 0.1 * Math.sin(t * 3)), 2.0 * s, t * 0.1, col(1, 0.88, 0.6, 0.6 * st * a, 1)); }
  }

  fir(gl, i, x, y, s, lit = 0, a = 1, haze = 0) { gl.spr(this.S['fir' + i], x, y, s, s, 0, col(mix(mix(0.46, 0.94, lit), 0.4, haze), mix(mix(0.6, 0.95, lit), 0.46, haze), mix(mix(0.95, 0.9, lit), 0.76, haze), a), GL.fx(0, 0.35 * (1 - lit) + haze * 0.3)); }
  lamp(gl, x, y, s, lit, t) { const S = this.S; gl.spr(S.lamppost, x, y, s, s, 0, col(mix(0.6, 1, lit), mix(0.7, 0.95, lit), 1, 1)); if (lit > 0.01) { const f = 0.94 + 0.06 * Math.sin(t * 7 + x); gl.spr(S.ground, x, y + 3 * s, 1.0 * s, 0.75 * s, 0, col(1, 0.62, 0.26, 0.5 * lit, 0.9)); gl.spr(S.postlit, x, y - 111 * s, s, s, 0, col(1, 1, 1, lit)); gl.spr(S.glow, x, y - 111 * s, 1.35 * s * f, 1.35 * s * f, 0, col(1, 0.62, 0.24, 0.75 * lit, 1)); } }

  // snow ground between x0 and x1 with crest height fn(x). warm lifts it from blue to rose-gold.
  hill(gl, fn, x0, x1, y1, warm, depth = 0, n = 26, hl = 1) {
    const W = this.S.white, dk = depth, c = (r, g, b) => col(mix(r, 0.22, dk), mix(g, 0.28, dk), mix(b, 0.52, dk), 1);
    const top = c(mix(0.66, 0.98, warm), mix(0.78, 0.90, warm), mix(0.98, 0.94, warm)), mid = c(mix(0.42, 0.70, warm), mix(0.54, 0.62, warm), mix(0.86, 0.86, warm)), low = c(mix(0.24, 0.40, warm), mix(0.33, 0.36, warm), mix(0.66, 0.66, warm)), bot = c(mix(0.15, 0.24, warm), mix(0.21, 0.22, warm), mix(0.48, 0.50, warm));
    let px = x0, py = fn(x0);
    for (let i = 1; i <= n; i++) { const x = mix(x0, x1, i / n), y = fn(x), rows = [[0, 9 * hl, top, top], [9 * hl, 48 * hl, top, mid], [48 * hl, 150 * hl, mid, low]]; for (const [a, b, ca, cb] of rows) gl.quad(W, [px, py + a, x, y + a, px, py + b, x, y + b], ca, ca, cb, cb); if (y1 > Math.min(py, y) + 150 * hl) gl.quad(W, [px, py + 150 * hl, x, y + 150 * hl, px, y1, x, y1], low, low, bot, bot); px = x; py = y; }
  }
  glints(gl, pts, t, warm, s = 1) { if (warm < 0.05) return; for (let i = 0; i < pts.length; i++) { const p = pts[i], g = Math.pow(Math.max(0, Math.sin(t * (0.8 + (i % 7) * 0.17) + i * 2.399)), 26) * warm; if (g > 0.04) gl.spr(this.S.spark, p[0], p[1], 0.42 * g * s, 0.42 * g * s, 0.4, col(1, 0.9, 0.66, g, 1)); } }
}

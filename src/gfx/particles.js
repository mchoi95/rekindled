// Sparks, embers, shards, snow clumps, rings, fireworks and floating words.
import { GL } from './gl.js';
const col = GL.col, R = Math.random;
export const ease = {
  out: (t) => 1 - (1 - t) ** 3, in: (t) => t * t * t, io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  back: (t) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2, elastic: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 2 ** (-9 * t) * Math.sin((t * 10 - 0.75) * 2.0944) + 1),
};

export class Fx {
  constructor(S) { this.S = S; this.p = []; this.fly = []; this.rings = []; this.texts = []; this.streaks = []; this.max = 1500; this.k = 1; }
  clear() { this.p.length = this.fly.length = this.rings.length = this.texts.length = this.streaks.length = 0; }
  add(o) { if (this.p.length >= this.max) return; o.t = 0; o.rot = o.rot || 0; o.vr = o.vr || 0; o.drag = o.drag ?? 1.5; o.ay = o.ay || 0; o.a = o.a ?? 1; o.add = o.add ?? 1; this.p.push(o); return o; }

  ember(x, y, s = 1, hot = 0) { this.add({ s: 'dot', x, y, vx: (R() - 0.5) * 40 * s, vy: -(18 + R() * 50) * s, ay: -16 * s, life: 0.7 + R() * 1.1, size: (0.10 + R() * 0.13) * s, end: 0, c: hot > 0.5 && R() < 0.4 ? [1, 0.9, 0.6] : R() < 0.5 ? [1, 0.55, 0.16] : [1, 0.36, 0.1], drag: 0.8, wob: 26 * s }); }
  // a matched piece coming apart into light
  pop(x, y, u, hue, n = 8) {
    for (let i = 0; i < n; i++) { const a = R() * 6.283, v = (1.6 + R() * 4.4) * u; this.add({ s: i % 3 ? 'dot' : 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - u, ay: 5.5 * u, life: 0.32 + R() * 0.4, size: ((i % 3 ? 0.17 : 0.34) + R() * 0.14) * (u / 50), end: 0, c: i % 4 ? hue : [1, 0.94, 0.8], drag: 3.4, rot: R() * 3, vr: (R() - 0.5) * 8 }); }
    this.add({ s: 'glow', x, y, vx: 0, vy: 0, life: 0.26, size: u / 60, end: u / 34, c: hue, a: this.p.length > 260 ? 0.14 : this.p.length > 120 ? 0.32 : 0.7 });
  }
  shards(x, y, u, n = 7) { for (let i = 0; i < n; i++) { const a = R() * 6.283, v = (1.5 + R() * 4) * u; this.add({ s: 'shard', x: x + (R() - 0.5) * u * 0.6, y: y + (R() - 0.5) * u * 0.6, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2.4 * u, ay: 17 * u, life: 0.5 + R() * 0.35, size: (0.32 + R() * 0.42) * (u / 50), end: 0.1, c: [1, 1, 1], add: 0.15, a: 0.95, rot: R() * 6, vr: (R() - 0.5) * 14, drag: 0.8 }); } for (let i = 0; i < 4; i++) this.add({ s: 'spark', x: x + (R() - 0.5) * u, y: y + (R() - 0.5) * u, vx: 0, vy: 0, life: 0.3 + R() * 0.3, size: 0.4 * (u / 50), end: 0, c: [0.75, 0.92, 1], rot: R() }); }
  clumps(x, y, u, n = 9) { for (let i = 0; i < n; i++) { const a = -Math.PI * R(), v = (1.5 + R() * 4.6) * u; this.add({ s: 'clump', x: x + (R() - 0.5) * u * 0.7, y: y + (R() - 0.2) * u * 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ay: 16 * u, life: 0.45 + R() * 0.35, size: (0.2 + R() * 0.36) * (u / 50), end: 0.05, c: [1, 1, 1], add: 0, drag: 1.2, rot: R() * 6 }); } this.puff(x, y, u, [0.85, 0.92, 1], 3, 0.5); }
  puff(x, y, u, c = [1, 1, 1], n = 4, a = 0.35) { for (let i = 0; i < n; i++) this.add({ s: 'puff', x: x + (R() - 0.5) * u * 0.5, y: y + (R() - 0.5) * u * 0.4, vx: (R() - 0.5) * u * 1.6, vy: (R() - 0.7) * u * 1.2, life: 0.45 + R() * 0.4, size: u / 130, end: u / 62, c, a, add: 0.1, rot: R() * 6, vr: (R() - 0.5) * 2, fade: 1 }); }
  ring(x, y, r0, r1, life, c, a = 0.8) { this.rings.push({ x, y, r0, r1, life, t: 0, c, a }); }
  confetti(x, y, u, n = 14) { const C = [[1, 0.3, 0.32], [1, 0.8, 0.3], [0.35, 0.8, 0.5], [0.5, 0.75, 1], [1, 0.95, 0.85]]; for (let i = 0; i < n; i++) { const a = -Math.PI * R(), v = (3 + R() * 7) * u; this.add({ s: 'paper', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ay: 9 * u, life: 0.8 + R() * 0.8, size: (0.5 + R() * 0.6) * (u / 50), end: 0.3, c: C[(R() * 5) | 0], add: 0, drag: 2.2, rot: R() * 6, vr: (R() - 0.5) * 18, flip: 6 + R() * 9 }); } }
  // light that travels along an arc and does something when it lands
  send(x0, y0, x1, y1, o = {}) { const d = Math.hypot(x1 - x0, y1 - y0), b = o.bend ?? (R() - 0.5) * 0.9; this.fly.push({ x0, y0, x1, y1, cx: (x0 + x1) / 2 + (y1 - y0) * b * 0.5 + (R() - 0.5) * d * 0.2, cy: (y0 + y1) / 2 - Math.abs(b) * d * 0.25 + (o.dip || 0), t: -(o.delay || 0), life: o.life || 0.55 + d / 1700, c: o.c || [1, 0.6, 0.2], size: o.size || 1, done: o.done, px: x0, py: y0, trail: o.trail ?? 1, spr: o.spr, sprS: o.sprS }); }
  streak(x0, y0, x1, y1, w, life, seed) { this.streaks.push({ x0, y0, x1, y1, w, life, t: 0, seed: seed ?? R() }); }
  firework(x, y, u, c, big = 1) {
    const n = Math.round(64 * big), c2 = R() < 0.5 ? [1, 0.94, 0.75] : c, kind = R();
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + R() * 0.12, v = (kind < 0.35 ? [1, 0.72, 0.4][i % 3] * (0.94 + R() * 0.1) : 0.25 + Math.sqrt(R()) * 0.85) * u * big * 1.5; this.add({ s: i % 5 ? 'dot' : 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ay: u * 0.26, life: 0.9 + R() * 0.95, size: (i % 5 ? 0.19 : 0.34) * (u / 150) * (0.8 + big * 0.3), end: 0.02, c: i % 3 ? c : c2, drag: 1.9, tw: R() < 0.4 ? 26 : 0, trail: 1 }); }
    this.add({ s: 'glow', x, y, vx: 0, vy: 0, life: 0.5, size: (u / 60) * big, end: (u / 26) * big, c, a: 0.4 });
  }
  word(sprite, x, y, s, life = 1.1, o = {}) { this.texts.push({ sprite, x, y, s, life, t: 0, vy: o.vy ?? -26, pop: o.pop ?? 1, rot: o.rot || 0 }); }
  number(n, x, y, s, c) { this.texts.push({ num: String(n), x, y, s, life: 0.95, t: 0, vy: -46, pop: 0.6, c, rot: 0 }); }

  update(dt) {
    let j = 0; const P = this.p;
    for (let i = 0; i < P.length; i++) { const p = P[i]; p.t += dt; if (p.t >= p.life) continue; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy = p.vy * d + p.ay * dt; p.x += p.vx * dt + (p.wob ? Math.sin(p.t * 7 + p.life * 30) * p.wob * dt : 0); p.y += p.vy * dt; p.rot += p.vr * dt; P[j++] = p; } P.length = j;
    this.fly = this.fly.filter((f) => { f.t += dt; if (f.t < 0) return true; const u = Math.min(1, f.t / f.life), e = u * u * (3 - 2 * u) * 0.65 + u * u * 0.35, q = 1 - e; const x = q * q * f.x0 + 2 * q * e * f.cx + e * e * f.x1, y = q * q * f.y0 + 2 * q * e * f.cy + e * e * f.y1; if (f.trail && R() < dt * 75) this.add({ s: 'dot', x: x + (R() - 0.5) * 5 * f.size, y: y + (R() - 0.5) * 5 * f.size, vx: (R() - 0.5) * 24, vy: 8 + R() * 20, life: 0.3 + R() * 0.35, size: 0.12 * f.size, end: 0, c: f.c, drag: 1 }); f.px = f.x ?? x; f.py = f.y ?? y; f.x = x; f.y = y; if (u >= 1) { f.done && f.done(x, y); return false; } return true; });
    for (const L of ['rings', 'texts', 'streaks']) this[L] = this[L].filter((r) => (r.t += dt) < r.life);
  }
  draw(gl) {
    const S = this.S;
    for (const r of this.streaks) { const u = r.t / r.life, dx = r.x1 - r.x0, dy = r.y1 - r.y0, pts = []; for (let i = 0; i < 9; i++) { const v = i / 8; pts.push({ x: r.x1 - dx * v, y: r.y1 - dy * v, w: r.w * (1 - u * 0.75) * (0.55 + 0.6 * Math.sin(v * 3)) }); } gl.strip(null, pts, col(1, 1, 1, (1 - u) ** 1.4, 0.8), GL.fx(r.seed, 0.35, 0.5), true); }
    for (const p of this.p) { const u = p.t / p.life, s = p.size + ((p.end ?? p.size) - p.size) * u, a = p.a * (p.fade ? (1 - u) * Math.min(1, u * 8) : u < 0.7 ? 1 : (1 - u) / 0.3) * (p.tw ? 0.55 + 0.45 * Math.sin(p.t * p.tw) : 1); if (p.trail) { const l = 0.045; gl.strip(S.beam, [{ x: p.x - p.vx * l, y: p.y - p.vy * l, w: s * 7 }, { x: p.x + p.vx * 0.012, y: p.y + p.vy * 0.012, w: s * 9 }], col(p.c[0], p.c[1], p.c[2], a * 0.7, 1)); } gl.spr(S[p.s], p.x, p.y, s * (p.flip ? Math.cos(p.t * p.flip) : 1), s, p.rot, col(p.c[0], p.c[1], p.c[2], a, p.add)); }
    for (const f of this.fly) { if (f.t < 0) continue; const z = f.size, a = Math.min(1, f.t * 12); gl.strip(S.beam, [{ x: f.px - (f.x - f.px) * 2.4, y: f.py - (f.y - f.py) * 2.4, w: 1 * z }, { x: f.x, y: f.y, w: 5 * z }], col(f.c[0], f.c[1], f.c[2], a * 0.8, 1)); if (f.spr) gl.spr(f.spr, f.x, f.y, f.sprS, f.sprS, 0, col(1, 1, 1, a)); gl.spr(S.glow, f.x, f.y, 0.34 * z, 0.34 * z, 0, col(f.c[0], f.c[1], f.c[2], a * 0.9, 1)); gl.spr(S.dot, f.x, f.y, 0.2 * z, 0.2 * z, 0, col(1, 0.95, 0.8, a, 1)); }
    for (const r of this.rings) { const u = r.t / r.life, e = 1 - (1 - u) ** 2.6, d = (r.r0 + (r.r1 - r.r0) * e) / 115; gl.spr(S.ring, r.x, r.y, d, d, 0, col(r.c[0], r.c[1], r.c[2], r.a * (1 - u) ** 1.2, 1)); }
  }
  drawText(gl, T) {
    for (const t of this.texts) {
      const u = t.t / t.life, sc = t.s * (t.pop ? 1 + (ease.elastic(Math.min(1, t.t / 0.42)) - 1) * t.pop : 1) * (u > 0.8 ? 1 + (u - 0.8) * 0.6 : 1), a = Math.min(1, t.t * 14) * (u > 0.72 ? (1 - u) / 0.28 : 1), y = t.y + t.vy * t.t * (1 - u * 0.4);
      if (t.num) { let w = 0; for (const ch of t.num) w += T['d' + ch].adv; let x = t.x - (w * sc) / 2; for (const ch of t.num) { const d = T['d' + ch]; gl.spr(d, x + (d.adv * sc) / 2, y, sc, sc, 0, t.c ? col(t.c[0], t.c[1], t.c[2], a) : col(1, 1, 1, a)); x += d.adv * sc; } }
      else gl.spr(t.sprite, t.x, y, sc, sc, t.rot, col(1, 1, 1, a));
    }
  }
}

// Snowfall in screen space. Cold: fine, fast, slanting. Warm: large, slow and glittering.
export class Snow {
  constructor(n = 120) { this.f = Array.from({ length: n }, (_, i) => ({ x: R(), y: R(), z: 0.35 + R() * 0.65, s: R(), v: i % 3, r: R() * 6 })); }
  update(dt, w, h, warm) { for (const f of this.f) { const cold = 1 - warm; f.x += ((-190 * cold - 6) * f.z + Math.sin(f.r + f.s * 9) * 16) * dt / w; f.y += ((150 * cold + 34) * (0.4 + f.z)) * dt / h; f.r += dt * (0.4 + f.s); if (f.y > 1.03) { f.y = -0.03; f.x = R(); } if (f.x < -0.05) f.x += 1.1; if (f.x > 1.05) f.x -= 1.1; } }
  draw(gl, S, w, h, warm, a = 1, u = 1) {
    for (const f of this.f) {
      const x = f.x * w, y = f.y * h, sz = (0.09 + f.z * f.z * 0.20) * u;
      if (warm < 0.5) gl.strip(S.beam, [{ x: x + 9 * f.z * u * (1 - warm), y: y - 7 * f.z * u * (1 - warm), w: 0.8 * u }, { x, y, w: 1.8 * f.z * u }], col(0.8, 0.9, 1, 0.45 * a * (1 - warm * 2) * f.z, 0.3));
      const g = Math.pow(Math.max(0, Math.sin(f.r * 2.3 + f.s * 40)), 18) * warm;
      if (f.z > 0.72 && f.s > 0.35) gl.spr(S['flake' + f.v], x, y, sz * 1.25, sz * 1.25, f.r * 0.6, col(1, 1, 1, (0.35 + warm * 0.4) * a)); else gl.spr(S.dot, x, y, sz * 0.9, sz * 0.9, 0, col(0.93, 0.96, 1, (0.30 + f.z * 0.35) * a, 0.2));
      if (g > 0.05) gl.spr(S.spark, x, y, (0.16 + 0.26 * f.z) * u * g, (0.16 + 0.26 * f.z) * u * g, 0.3, col(1, 0.86, 0.56, g * a, 1));
    }
  }
}

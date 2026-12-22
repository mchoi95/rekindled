// Christmas night. The phoenix gives its last warmth away, the village gives it back, and it rises.
import { GL } from '../gfx/gl.js';
import { rnd } from '../gfx/paint.js';
import { h } from '../ui/ui.js';
import { FRIENDS } from '../gfx/text.js';
import { DEDICATION } from '../dedication.js';
import { ease } from '../gfx/particles.js';
import { Timeline } from './timeline.js';
import { Phoenix } from '../gfx/phoenix.js';
const col = GL.col, mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), R = Math.random, ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// Every street in the village, back row first: name, x, y, scale. All thirty are here.
const ROWS = [
  { y: -262, par: 0.30, haze: 0.52, b: [['h1', -640, 0.5], ['h3', -470, 0.5], ['sweep', -330, 0.5], ['h5', -215, 0.5], ['h2', 205, 0.5], ['lampl', 330, 0.52], ['h4', 455, 0.5], ['h1', 590, 0.5], ['h3', -820, 0.5], ['h2', 780, 0.5], ['h5', -980, 0.5], ['h4', 940, 0.5]] },
  { y: -188, par: 0.22, haze: 0.34, b: [['mill', -900, 0.66], ['observ', -690, 0.66], ['arch', -505, 0.62], ['chapel', -300, 0.68], ['h3', -178, 0.6], ['h5', 172, 0.62], ['school', 296, 0.68], ['works', 490, 0.68], ['hall', 700, 0.66], ['h1', 900, 0.64], ['h2', 1060, 0.64], ['h4', -1080, 0.64]] },
  { y: -92, par: 0.10, haze: 0.12, b: [['inn', -960, 0.86], ['candle', -700, 0.86], ['station', -480, 0.84], ['clock', -196, 0.92], ['toys', 208, 0.88], ['glass', 470, 0.86], ['play', 710, 0.86], ['forge', 960, 0.86]] },
  { y: 14, par: 0, haze: 0, b: [['sleigh', -1010, 1], ['depot', -770, 1], ['post', -545, 1], ['great', 0, 1.18], ['bakery', -314, 1], ['books', 306, 1], ['gate', 560, 1], ['boat', 820, 1], ['nook', 1060, 1]] },
  { y: 178, par: -0.08, haze: 0, b: [['signal', -900, 1.1], ['pavilion', -560, 1.1], ['well', -196, 1.0], ['cabin', 214, 1.0], ['h2', 560, 1.1], ['h4', 880, 1.1], ['h5', -1130, 1.1]] },
];
const HOMES = [['bakery', -314, 14 - 90], ['toys', 208, -92 - 80], ['clock', -196, -92 - 190], ['books', 306, 14 - 100], ['cabin', 214, 178 - 70]];
const TOP = [0, 14 - 412 * 1.18 * 0.95];

export class Finale extends Timeline {
  constructor(app, { first = false, again = false, film = false } = {}) {
    super(); this.app = app; this.S = app.S; Object.assign(this, { first, again, film, speed: 1, shake: 0, frost: 0, white: 0, aur: 0.5, snowW: 1, tree: 1, star: 1, ash: 0, core: 0, heart: 0, gather: 0, beat: 0, wave: null, balls: [], names: [], embers: [], words: false, moonGlow: 1, dark: 0, hold: 0, moonUp: 0 });
    this.cam = { x: 0, y: -330, z: 0.95 }; this.look = { x: 0, y: 0 }; const q = rnd(12);
    this.b = []; ROWS.forEach((row, d) => row.b.forEach(([n, x, s]) => this.b.push({ n, x, y: row.y + (n === 'great' ? 0 : (q() - 0.5) * 14), s, d, lit: 1, flip: n[0] === 'h' && n.length === 2 && q() < 0.5, ph: q() })));
    this.firs = []; ROWS.forEach((row, d) => { for (let i = 0; i < 26; i++) { const x = (i - 12.5) * 92 + (q() - 0.5) * 70; if (d === 3 && Math.abs(x) < 230) continue; if (d === 4 && Math.abs(x) < 250) continue; if (q() < 0.72) this.firs.push({ d, x, y: row.y - 16 - q() * 26, i: (q() * 3) | 0, s: (0.55 + q() * 0.4) * mix(0.55, 1.05, d / 4) }); } });
    this.lamps = [[-150, 60], [150, 60], [-84, 196], [84, 196], [-480, 90], [480, 90], [-760, 200], [760, 200]].map(([x, y]) => ({ x, y, lit: 1 })); this.glint = Array.from({ length: 90 }, () => [(q() - 0.5) * 2200, 60 + q() * 420]);
    const b = (this.bird = new Phoenix(this.S, app.fx)); b.g = 1; b.s = 0.62; b.pose = 'fly'; b.x = -520; b.y = -60; b.rot = 1.0; b.burn = 0.15; b.flapRate = 6; b.ground = 1e9; this.path = null;
    if (!film) { this.skipB = h('button', { class: 'skip', type: 'button', onclick: () => this.skip() }, 'Skip'); app.ui.layer.append(this.skipB); } app.ui.say('The phoenix settles on the great tree.');
    app.audio.scene('finale'); this.run().catch((e) => { if (e !== 'gone') throw e; });
  }
  leave() { this.jobs = []; this.gone = true; }
  layout() { const { W, H } = this.app; this.k0 = W < H ? Math.max(H / 1180, W / 760) : H / 1000; }
  skip() { if (this.ended) return; this.jobs = []; this.tw = []; this.skipped = true; for (const b of this.b) b.lit = 1; for (const l of this.lamps) l.lit = 1; Object.assign(this, { frost: 0, dark: 0, snowW: 1, ash: 0, core: 0, heart: 0, gather: 0, tree: 1, star: 1, aur: 1, speed: 1, white: 0, wave: null, names: [] }); this.app.fx.clear(); this.app.audio.sfx('fin', { cue: 'skip' }); Object.assign(this.bird, { pose: 'fly', dim: 0, alpha: 1, burn: 0.6, s: 0.6 }); this.cam = { x: 0, y: -300, z: 0.82 }; this.circle(); this.finish(); }

  async run() {
    const { fx, audio } = this.app, b = this.bird, F = this.film, T = (game, film) => (F ? film : game), cue = (c, o = {}) => audio.sfx('fin', { cue: c, ...o });
    // one: the old bird comes home
    cue('home'); this.fly([[-520, -60], [-330, -470], [120, -640], [190, -520], [0, TOP[1] - 6]], 4.6, 'io'); this.tween(this.cam, { y: -350, z: 1.12 }, 6, 'io'); await this.wait(4.6);
    b.pose = 'perch'; b.rot = 0; b.dir = 1; b.burn = 0; b.x = 0; b.y = TOP[1] + 8; this.path = null; b.resetTail(); await this.wait(1.1);
    // two: it gives the last of its warmth away
    cue('fade'); this.tween(this.cam, { y: TOP[1] + 40, z: 1.5 }, 5.4, 'io'); this.tween(b, { dim: 1 }, 3.6, 'io', 0.5); this.tween(this, { frost: 0.8, snowW: 0.05, aur: 0.06, dark: 1, star: 0 }, 3.8, 'io', 0.3); this.dimAll(3.4); await this.wait(4.3);
    cue('ash'); this.crumble(b); this.tween(b, { alpha: 0 }, 1.5, 'io'); this.ash = 0.001; this.tween(this, { ash: 1, core: 0.35 }, 1.6, 'io'); await this.wait(T(2.9, 2.2));
    // three: five embers, each from someone's window
    this.tween(this.cam, { y: -232, z: 0.8 }, 2.4, 'io'); await this.wait(T(1.7, 1.2));
    for (let i = 0; i < 5; i++) { this.sendEmber(i); cue('ember', { i }); await this.wait(i === 4 ? 1.7 : T(1.38, 1.02)); }
    // four: a heartbeat
    this.tween(this.cam, { x: 0, y: TOP[1] + 30, z: 1.62 }, 4.4, 'io'); for (let i = 0; i < 4; i++) { cue('beat', { i }); this.pulse(0.5 + i * 0.22); await this.wait([0.95, 0.82, 0.68, 0.5][i] * T(1, 0.86)); }
    cue('gather'); this.tween(this, { gather: 1 }, 1.5, 'in'); this.tween(this, { core: 1.6 }, 1.5, 'in'); await this.wait(1.5);
    this.gather = 0; this.tween(this, { core: 0.02, dark: 1.12 }, 0.16, 'in'); cue('hush'); await this.wait(0.52);
    // five: it rises
    cue('burst'); this.ignite(); await this.wait(3.5);
    // six: over the rooftops
    if (F) this.tween(this, { moonUp: 0.3 }, 3.4, 'io'); await this.soar(); this.circle(); this.finish();
  }
  dimAll(d) { for (const o of [...this.b, ...this.lamps]) { const far = Math.hypot(o.x, (o.y || 0) + 100) / 1250; this.tween(o, { lit: 0 }, 0.8 + R() * 0.7, 'io', Math.max(0, (1 - far) * (d - 1.4) * 0.9 + (o.n === 'great' ? 0.7 : 0))); } }
  crumble(b) { const fx = this.app.fx; for (let i = 0; i < 90; i++) this.at(R() * 1.5, () => { const a = R() * 6.28, r = Math.sqrt(R()); fx.add({ s: i % 4 ? 'dot' : 'clump', x: b.x + Math.cos(a) * 34 * r + 2, y: b.y - 46 + Math.sin(a) * 46 * r, vx: 14 + R() * 34, vy: -8 + R() * 14, ay: 30 + R() * 40, life: 1.2 + R() * 1.2, size: 0.07 + R() * 0.1, end: 0.02, c: [0.42, 0.40, 0.52], add: 0, drag: 1.2, wob: 16 }); if (i % 3 === 0) fx.ember(b.x + Math.cos(a) * 30 * r, b.y - 40 + Math.sin(a) * 40 * r, 0.5, 0); }); }
  sendEmber(i) {
    const [n, x, y] = HOMES[i], fx = this.app.fx, home = this.b.find((o) => o.n === n), t = [0, TOP[1] + 2]; this.tween(home, { lit: 1.6 }, 0.35, 'out').then(() => this.tween(home, { lit: 0.72 }, 0.8, 'io'));
    for (let k = 0; k < 14; k++) fx.ember(x + (R() - 0.5) * 60, y + (R() - 0.5) * 50, 0.9, 1); this.names.push({ i, x: x * (i === 4 ? 0.8 : 0.9), y: y - (i === 2 ? 96 : 112), t: 0, life: 2.7 }); this.app.ui.say(FRIENDS[i]);
    fx.send(x, y, t[0], t[1], { life: 1.45, size: 1.5, bend: x > 0 ? 0.5 : -0.5, delay: 0.25, trail: 1, c: [1, 0.66, 0.26], done: () => { this.app.audio.sfx('fin', { cue: 'land', i }); this.pulse(0.3 + i * 0.09); this.tween(this, { core: 0.45 + i * 0.13 }, 0.4, 'out'); for (let k = 0; k < 18; k++) fx.ember(t[0] + (R() - 0.5) * 20, t[1] + (R() - 0.5) * 12, 0.9, 1); fx.ring(t[0], t[1], 4, 60 + i * 14, 0.7, [1, 0.62, 0.26], 0.5); } });
  }
  pulse(a) { this.heart = Math.max(this.heart, a); this.app.fx.ring(0, TOP[1], 10, 110 + a * 130, 0.9, [1, 0.6, 0.24], 0.4 * a); }

  ignite() {
    const { fx, calm } = this.app, b = this.bird, [x, y] = TOP; this.dark = 0; this.core = 0; this.ash = 0; this.white = calm ? 0.3 : 1; this.tween(this, { white: 0 }, 0.95, 'out'); this.speed = 0.34; this.at(0.42, () => this.tween(this, { speed: 1 }, 0.55, 'io')); this.shake = calm ? 0 : 1.5; this.star = 0; this.tween(this, { star: 1, aur: 1.25, frost: 0, snowW: 1 }, 1.4, 'out', 0.15);
    for (let i = 0; i < 4; i++) this.balls.push({ x: x + (R() - 0.5) * 40, y: y + (R() - 0.5) * 36, r: 190 + i * 62, life: 0.75 + i * 0.2, t: -i * 0.04, seed: R() }); for (let i = 0; i < 260; i++) { const a = R() * 6.283, v = 160 + R() * 900; fx.add({ s: i % 6 ? 'dot' : 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, ay: 70, life: 0.9 + R() * 1.7, size: (i % 6 ? 0.18 : 0.4) + R() * 0.2, end: 0, c: i % 3 ? [1, 0.58, 0.18] : [1, 0.9, 0.62], drag: 1.7, trail: i % 2, rot: R() * 3 }); }
    fx.ring(x, y, 20, 420, 0.7, [1, 0.66, 0.3], 0.35);
    this.wave = { r: 0, t: 0 }; Object.assign(b, { pose: 'fly', x, y: y + 6, rot: 0, dim: 0, alpha: 1, burn: 1, s: 0.3, flapRate: 2.4, spread: 1, glow: 0.75 }); b.resetTail(); this.tween(b, { s: 1.02 }, 1.1, 'back'); this.rise = { t: 0, y0: y + 6 }; this.tween(this.cam, { y: TOP[1] - 100, z: 1.02 }, 2.6, 'out', 0.15); this.app.ui.say('The phoenix bursts into flame and the whole village lights.');
  }
  // fly along a smooth curve through points
  fly(p, d, e = 'lin') { const a = [p[0], ...p, p[p.length - 1]]; this.path = { a, d, t: 0, e, n: p.length - 1 }; return this.wait(d); }
  at2(P, u) { const f = cl(u, 0, 0.99999) * P.n, i = Math.floor(f), t = f - i, [p0, p1, p2, p3] = P.a.slice(i, i + 4), c = (k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t); return [c(0), c(1), p1[2] !== undefined ? c(2) : null]; }
  moonAt() { const k = this.k0 * 0.74, A = this.app; return [(A.W * 0.74 - A.W / 2) / k, -330 + (A.H * 0.17 - A.H * 0.5) / k]; }
  async soar() {
    const b = this.bird, C = this.cam, wide = this.app.W > this.app.H, e = wide ? 1.7 : 1, cue = (c) => this.app.audio.sfx('fin', { cue: c }); this.rise = null; b.flapRate = 5; const m = this.moonAt();
    cue('soar'); this.tween(C, { x: 0, y: -330, z: 0.74 }, 2.4, 'io'); this.tween(b, { burn: 0.5 }, 2, 'io'); this.follow = 0.16; this.fireworks(9);
    // up and round, then low across the whole village, then past the moon
    this.fly([[b.x, b.y, 0.98], [-190 * e, b.y - 120, 0.8], [-420 * e, -520, 0.72], [-470 * e, -240, 0.9], [-160 * e, -30, 1.25], [250 * e, 10, 1.4], [520 * e, -170, 1.05], [400 * e, -520, 0.7], [m[0] + 10, m[1], 0.5], [m[0] - 170, m[1] + 20, 0.52], [-250 * e, -640, 0.62], [-120, -660, 0.74]], 10.2); await this.wait(3.6); if (!this.app.calm) this.tween(C, { z: 0.82, y: -270 }, 1.6, 'io'); await this.wait(2.0); this.tween(C, { z: 0.74, y: -340 }, 2.2, 'io'); await this.wait(4.6);
  }
  circle() { this.follow = 0.05; const b = this.bird, a = 215, c = -650; this.loop = { t: 0, a, c, x: b.x, y: b.y }; this.path = null; this.tween(b, { burn: 0.42 }, 2, 'io'); this.fireworks(40, 1.25); }
  fireworks(d, gap = 0.62) { const C = [[1, 0.42, 0.25], [1, 0.78, 0.3], [0.45, 0.8, 1], [0.75, 0.5, 1], [0.45, 1, 0.6], [1, 0.5, 0.7]], fx = this.app.fx; for (let t = 0.6; t < d; t += gap * (0.7 + R() * 0.6)) this.at(t, () => { const sd = R() < 0.5 ? -1 : 1, w = this.app.W / this.k0 / this.cam.z / 2, x = this.cam.x + sd * w * (0.25 + R() * 0.68), y1 = -480 - R() * 300, c = C[(R() * 6) | 0]; this.app.audio.sfx('rocket', { n: 1 }); fx.send(x * 0.7, -120, x, y1, { life: 0.85, size: 0.8, bend: 0.06, c: [1, 0.8, 0.5], done: () => { this.app.audio.sfx('firework'); fx.firework(x, y1, 150 + R() * 90, c, 1.1); } }); }); }
  finish() {
    if (this.ended) return; this.ended = true; const { ui, save, audio } = this.app; if (this.film) return; this.skipB?.remove(); save.set('finale', true); this.tween(this.cam, { x: 0, y: this.app.W < this.app.H ? -128 : -250, z: this.app.W < this.app.H ? 0.7 : 0.8 }, 3, 'io'); audio.sfx('fin', { cue: 'end' });
    ui.layer.append(h('div', { class: 'end' }, h('p', {}, DEDICATION.endTo, h('small', {}, DEDICATION.end)), ui.btn('Back to the village', () => this.app.go('map', this.first ? { from: 30 } : {}), 'main'))); ui.say(`${DEDICATION.endTo}. ${DEDICATION.end}`);
  }
  key(e) { if (e.key === 'Escape') { this.skip(); return true; } return false; }

  update(dt0) {
    const dt = dt0 * this.speed; super.update(dt0); const { app } = this, b = this.bird, fx = app.fx; this.heart = Math.max(0, this.heart - dt0 * 1.25); this.shake = Math.max(0, this.shake - dt0 * 1.1);
    if (this.wave) { const w = this.wave, r0 = w.r; w.t += dt0; w.r += dt0 * mix(260, 980, ss(0, 1.1, w.t)); for (const o of [...this.b, ...this.lamps]) { const d = Math.hypot(o.x * 0.9, (o.y - TOP[1] - (o.n === 'great' ? 200 : 60)) * 0.9); if (d > r0 && d <= w.r) { this.tween(o, { lit: 1.7 }, 0.16, 'out').then(() => this.tween(o, { lit: 1 }, 0.9, 'io')); if (o.n && o.n !== 'great') for (let i = 0; i < 5; i++) fx.ember(o.x + (R() - 0.5) * 90 * o.s, o.y - R() * 100 * o.s, 1.2, 1); } } if (w.r > 1900) this.wave = null; }
    if (this.gather > 0) for (let i = 0; i < 4; i++) if (R() < this.gather + 0.25) { const a = R() * 6.283, r = 90 + R() * 190, x = Math.cos(a) * r, y = TOP[1] + Math.sin(a) * r; fx.add({ s: 'dot', x, y, vx: -x * 2.5 - Math.sin(a) * 90, vy: -(y - TOP[1]) * 2.5 + Math.cos(a) * 90, life: 0.42 + R() * 0.1, size: 0.05, end: 0.24, c: [1, 0.62, 0.24], drag: 0, trail: 1 }); }
    if (this.core > 0.2 && this.dark > 0.5 && R() < dt0 * 26 * this.core) fx.ember((R() - 0.5) * 16, TOP[1], 0.55 + this.core * 0.4, 1);
    let px = b.x, py = b.y; if (this.path) { const P = this.path; P.t += dt0; let u = cl(P.t / P.d); if (P.e === 'io') u = u < 0.8 ? u * 1.08 : mix(0.864, 1, ease.out((u - 0.8) / 0.2)); const [x, y, s] = this.at2(P, u); b.x = x; b.y = y; if (s) b.s = s; } else if (this.rise) { this.rise.t += dt; b.y = this.rise.y0 - 175 * (1 - Math.exp(-this.rise.t * 0.85)); b.x = Math.sin(this.rise.t * 1.3) * 7; } else if (this.loop) { const L = this.loop; L.t += dt0; const u = L.t * 0.62, x = Math.sin(u) * L.a, y = L.c + Math.sin(u * 2) * 62, m = ss(0, 2.2, L.t); b.x = mix(L.x + (x - L.x) * m, x, m); b.y = mix(L.y + (y - L.y) * m, y, m); b.s += (0.74 - b.s) * dt0; }
    if (b.pose === 'fly' && !this.rise) { const vx = b.x - px, vy = b.y - py; if (Math.hypot(vx, vy) > 0.2) { let d = Math.atan2(vy, vx) + Math.PI / 2; const lvl = this.loop ? 0.55 : 0.12; d = Math.atan2(Math.sin(d), Math.cos(d)); d = d * (1 - lvl); let e = d - b.rot; e = Math.atan2(Math.sin(e), Math.cos(e)); b.rot += e * Math.min(1, dt0 * 5); } b.flapRate = 5.2 - cl((b.y - py) / dt0 / 260) * 2.6; } else if (this.rise) b.rot *= Math.exp(-dt0 * 3);
    b.update(dt); fx.update(dt); for (const o of this.balls) o.t += dt; this.balls = this.balls.filter((o) => o.t < o.life); for (const n of this.names) n.t += dt0; this.names = this.names.filter((n) => n.t < n.life); const f = this.follow || 0; this.look.x += (b.x * f - this.look.x) * Math.min(1, dt0 * 1.8); this.look.y += (((b.y + 330) * f) - this.look.y) * Math.min(1, dt0 * 1.8); app.snow.update(dt, app.W, app.H, this.snowW);
  }
  draw(gl) {
    const { app, S } = this, W = app.world, t = this.t, A = app.W, H = app.H, c = this.cam, k = this.k0 * c.z, sh = this.shake * this.shake * 5, cx = c.x + this.look.x, cy = c.y + this.look.y, ox = A / 2 + (R() - 0.5) * sh, oy = H * 0.5 + (R() - 0.5) * sh, dp = app.dpr; const live = 1 - Math.min(1, this.dark), warm = mix(0.05, 1, live) * (this.wave ? ss(0, 900, this.wave.r) : 1), bg = this.b.find((o) => o.n === 'great');
    gl.sky.warmth = warm; gl.sky.aurora = this.aur; gl.sky.stars = 1.15; gl.sky.moon = [0.74 + (-cx) * 0.00003, 0.17 + (-330 - cy) * 0.00012 * c.z - this.moonUp, A < H ? 0.045 : 0.055, 1]; gl.sky.pan = [cx * 0.00008, cy * 0.00008]; gl.post.frost = this.frost; gl.post.white = this.white; gl.post.vignette = 0.45 + 0.35 * Math.min(1, this.dark); gl.post.bloom = this.wave || this.rise ? 0.62 : 0.95; gl.drawSky();
    const L = (o) => (this.wave ? o.lit : o.lit), half = A / 2 / k;
    ROWS.forEach((row, d) => {
      const pcx = cx * (1 - row.par), pcy = cy + (-330 - cy) * row.par * 0.5; gl.camera(dp * k, dp * (ox - pcx * k), dp * (oy - pcy * k)); const x0 = pcx - half - 30, x1 = pcx + half + 30, yb = pcy + H / 2 / k + 60, hw = warm * mix(0.6, 1, d / 4); W.hill(gl, (x) => row.y - 26 + Math.sin(x * 0.0051 + d * 2.3) * 13 + Math.sin(x * 0.013 + d) * 4 - (d === 3 ? 12 * Math.exp(-((x / 160) ** 2)) : 0), x0, x1, d < 4 ? Math.min(yb, ROWS[d + 1].y + 120) : yb, hw, mix(0.5, 0, Math.min(1, d / 2.5)), 26, 1.2);
      for (const f of this.firs) if (f.d === d && Math.abs(f.x - pcx) < half + 60) W.fir(gl, f.i, f.x, f.y, f.s, warm, 1, row.haze);
      for (const o of this.b) if (o.d === d && Math.abs(o.x - pcx) < half + 200) { const l = L(o), v = Math.min(1, l); W.building(gl, o.n, o.x, o.y, o.s, v, t + o.ph * 9, l > 1 ? () => l : null, { flip: o.flip, haze: row.haze * (1 - 0.35 * v), star: this.star, amb: mix(0.06, 1, v), noSmoke: v < 0.5 }); }
      if (d === 3) for (const l of this.lamps) if (l.y < 150) W.lamp(gl, l.x, l.y, 0.95, Math.min(1, l.lit), t); if (d === 4) { for (const l of this.lamps) if (l.y >= 150) W.lamp(gl, l.x, l.y, 1.1, Math.min(1, l.lit), t); W.hill(gl, (x) => 268 + Math.sin(x * 0.004 + 1) * 20, x0, x1, yb + 40, warm, 0, 22, 1.4); for (const [i, x, y, s] of [[1, -112, 330, 1.05], [2, -58, 342, 1.15], [0, 0, 336, 1.25], [3, 60, 344, 1.12], [4, 116, 332, 1.0]]) gl.spr(S['snowman' + (i || '')], x, y, s, s, 0, col(mix(0.5, 1, warm), mix(0.62, 0.95, warm), mix(0.95, 0.92, warm), 1), GL.fx(0, 0.4 * (1 - warm))); for (const [x, y, s, i] of [[-300, 356, 1.25, 0], [-388, 400, 1.6, 2], [312, 362, 1.3, 1], [402, 408, 1.6, 0], [-640, 380, 1.5, 1], [660, 390, 1.5, 2]]) if (Math.abs(x - pcx) < half + 120) W.fir(gl, i, x, y, s, warm); W.glints(gl, this.glint, t, warm, 1); }
    });
    gl.camera(dp * k, dp * (ox - cx * k), dp * (oy - cy * k)); const [tx, ty] = TOP;
    if (this.ash > 0) { gl.spr(S.clump, tx, ty + 9, 0.9 * this.ash, 0.5 * this.ash, 0.2, col(0.34, 0.32, 0.42, this.ash)); gl.spr(S.clump, tx - 9, ty + 11, 0.6 * this.ash, 0.36 * this.ash, 1, col(0.27, 0.26, 0.36, this.ash)); gl.spr(S.clump, tx + 10, ty + 11, 0.6 * this.ash, 0.36 * this.ash, 2, col(0.40, 0.38, 0.48, this.ash)); }
    if (this.core > 0.01) { const q = this.core * (0.9 + 0.1 * Math.sin(t * 6)) + this.heart * 0.9; gl.spr(S.glow, tx, ty, 2.6 * q + 0.3, 2.6 * q + 0.3, 0, col(1, 0.48, 0.12, cl(0.5 * q + 0.1), 0.75)); gl.spr(S.glow, tx, ty, 6 * q, 6 * q, 0, col(1, 0.40, 0.08, cl(0.2 * q), 0.8)); gl.spr(S.dot, tx, ty + 3, 0.22 + q * 0.18, 0.2 + q * 0.16, 0, col(1, 0.86, 0.55, cl(0.5 + q), 0.8)); if (this.core > 0.4) gl.flame(tx, ty + 12, 24 + q * 30, 26 + q * 52, 0.31, cl(q), 0.5); }
    if (this.wave) { const w = this.wave, a = cl(1 - w.r / 1500), n = 56; gl.spr(S.glow, tx, ty, w.r / 34, w.r / 34, 0, col(1, 0.42, 0.12, 0.2 * a, 1)); for (const [rr, ww, aa] of [[1, 34, 0.5], [0.985, 9, 0.9], [0.9, 60, 0.16]]) { const pts = []; for (let i = 0; i <= n; i++) { const an = (i / n) * 6.2832; pts.push({ x: tx + Math.cos(an) * w.r * rr, y: ty + Math.sin(an) * w.r * rr, w: ww * (0.7 + w.r / 900) }); } gl.strip(S.beam, pts, col(1, 0.64, 0.28, aa * a, 1)); } }
    if (this.rise) { const u = this.rise.t, a = cl(1.25 - u * 0.33) * cl(u * 5); for (let i = 0; i < 12; i++) { const an = i * 0.5236 + t * 0.07 + Math.sin(i * 7) * 0.12, l = (330 + 130 * Math.sin(i * 3.7 + t)) * cl(u * 2.4); gl.strip(S.beam, [{ x: this.bird.x, y: this.bird.y, w: 5 }, { x: this.bird.x + Math.cos(an) * l, y: this.bird.y + Math.sin(an) * l, w: 56 }], (v) => col(1, 0.66, 0.28, 0.15 * a * (1 - v), 1)); } for (let i = 0; i < 5; i++) gl.flame(tx + (i - 2) * 34, ty + 70, 120, (390 - Math.abs(i - 2) * 84) * cl(1.3 - u * 0.42), 0.2 + i * 0.17, cl(1.25 - u * 0.42) * 0.55, 0, 0, [1, 0.78, 0.6]); }
    for (const o of this.balls) { if (o.t < 0) continue; const u = o.t / o.life; gl.fireball(o.x, o.y, o.r * (0.35 + 0.95 * ease.out(u)), o.seed, (1 - u) ** 0.8 * 0.8, 0, [1, 0.74, 0.55]); } this.bird.draw(gl); app.fx.draw(gl);
    for (const n of this.names) { const a = Math.min(1, n.t * 2.6) * Math.min(1, (n.life - n.t) * 1.5), s = 0.9 / (c.z > 1 ? c.z : 1), lim = half - 80; gl.spr(S['fr' + n.i], cl(n.x, cx - lim, cx + lim), n.y - n.t * 12, s, s, 0, col(1, 1, 1, a)); }
    gl.camera(dp, 0, 0); app.snow.draw(gl, S, A, H, this.snowW, 0.95, 1);
  }
}

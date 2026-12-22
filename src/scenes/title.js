// The title: the square at night, the four friends' shops, and one small warm thing in the snow.
import { GL } from '../gfx/gl.js';
import { rnd } from '../gfx/paint.js';
import { h, ICON } from '../ui/ui.js';
import { settings } from '../ui/settings.js';
import { DEDICATION } from '../dedication.js';
import { Timeline } from './timeline.js';
import { growth } from './play.js';
import { Phoenix } from '../gfx/phoenix.js';
const col = GL.col, mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), R = Math.random;

// name, x, y, scale, level that lights it, haze
const TOWN = [
  ['h3', -560, -92, 0.7, 7, 0.3], ['chapel', -430, -84, 0.74, 14, 0.26], ['mill', 440, -88, 0.76, 25, 0.26], ['h1', 590, -90, 0.7, 16, 0.3], ['h1', -285, -100, 0.6, 8, 0.3], ['h5', 285, -96, 0.66, 9, 0.3],
  ['great', 0, -40, 0.8, 30, 0], ['toys', -148, -88, 0.8, 10, 0], ['clock', 136, -34, 0.82, 15, 0], ['inn', -520, 6, 0.95, 9, 0], ['post', 505, 4, 0.98, 6, 0], ['h2', -760, 2, 0.95, 4, 0], ['station', 770, 6, 0.95, 18, 0],
  ['bakery', -238, 62, 0.94, 5, 0], ['books', 240, 58, 0.92, 20, 0],
];

export class Title extends Timeline {
  constructor(app) {
    super(); this.app = app; const { ui, save, S } = app; this.S = S; this.cleared = save.cleared; const f = this.cleared / 30; this.lit = (lv) => (save.done(lv) ? 1 : 0); this.warm = 0.12 + f * 0.88; if (this.cleared >= 30) this.warm = 1;
    const b = (this.bird = new Phoenix(S, app.fx)); b.g = growth(this.cleared); this.wake = 0; this.tween(this, { wake: 1 }, 2.4, 'io', 0.4); this.at(1.9, () => { b.cheer(1); app.audio.sfx('cheer', { n: 1 }); });
    const q = rnd(4); this.firs = Array.from({ length: 22 }, (_, i) => { const sd = i % 2 ? 1 : -1, n = i >> 1; return { i: (q() * 3) | 0, x: sd * (95 + n * 88 + q() * 50), y: -112 + q() * 26 + (n % 3) * 60, s: 0.55 + q() * 0.35 }; }); this.glint = Array.from({ length: 40 }, () => [q(), q()]);
    const first = this.cleared === 0, all = this.cleared >= 30, letters = [...'Rekindled'];
    ui.layer.append(h('div', { class: 'title' },
      h('div', { class: 'gear' }, ui.round(ICON.gear(), 'Settings', () => this.menu())),
      h('div', { class: 'top' }, h('h1', { class: 'logo', 'aria-label': 'Rekindled' }, letters.map((c, i) => h('span', { 'aria-hidden': 'true', style: `animation-delay:${0.15 + i * 0.075}s` }, c))), h('p', { class: 'dedic' }, h('b', {}, DEDICATION.to), DEDICATION.lines.map((s) => h('span', {}, s)), h('i', {}, DEDICATION.when))),
      h('div', { class: 'foot' }, ui.btn(first ? 'Light the first lamp' : all ? 'Visit the village' : 'Keep the fire going', () => app.go(first ? 'play' : 'map', first ? { level: 1 } : {}), 'main big'), ui.btn('Free play', () => app.go('free'), 'soft'))));
    app.audio.scene('title');
  }
  menu() { const { ui } = this.app; const c = ui.card([h('h2', {}, 'Settings'), settings(this.app), h('div', { class: 'col' }, ui.btn('Done', () => c.close(), 'main'))], { label: 'Settings', onclose: () => c.close() }); }
  layout() { const { W, H, app } = { W: this.app.W, H: this.app.H, app: this.app }; this.wide = W > H; this.k = this.wide ? cl(H / 760, 0.42, 1.4) : cl(W / 640, 0.5, 1.15); this.gy = H - app.safeB - (this.wide ? 0.33 : 0.32) * H; this.bird.s = 1.02 * this.k * mix(1.18, 0.84, this.bird.g); this.cx = this.wide ? W * 0.67 : W / 2; this.bird.x = this.cx + (this.bird.g > 0.35 ? 30 * this.k : 0); this.bird.y = this.gy + 104 * this.k; this.bird.ground = this.bird.y + 5 * this.k; this.bird.resetTail(); }
  down(p) { const b = this.bird, fx = this.app.fx; if (Math.hypot(p.x - b.x, p.y - b.y + 40 * b.s) < 90 * b.s) { b.cheer(1.3); this.app.audio.sfx('cheer', { n: 1 + ((R() * 4) | 0) }); for (let i = 0; i < 16; i++) fx.ember(b.x + (R() - 0.5) * 60 * b.s, b.y - R() * 70 * b.s, 1.1, 1); } else { for (let i = 0; i < 7; i++) fx.add({ s: 'spark', x: p.x + (R() - 0.5) * 44, y: p.y + (R() - 0.5) * 44, vx: (R() - 0.5) * 60, vy: -20 - R() * 40, life: 0.5 + R() * 0.5, size: 0.4, end: 0, c: [1, 0.86, 0.6], rot: R() * 3 }); this.app.audio.sfx('tap'); } }
  update(dt) { super.update(dt); const { app } = this; this.bird.update(dt); app.fx.update(dt); app.snow.update(dt, app.W, app.H, this.warm * 0.85); app.audio.warmth?.(this.cleared / 30); }
  draw(gl) {
    const { app, S, k, gy } = this, W = app.world, t = this.t, A = app.W, H = app.H, cx = this.cx, w = this.warm, wk = this.wake; gl.sky.warmth = w * 0.9; gl.sky.aurora = 0.75; gl.sky.stars = 1.1; gl.sky.moon = this.wide ? [0.9, 0.17, 0.05, 1] : this.moonAt || [0.9, 0.41, 0.036, 1]; gl.sky.pan = [t * 0.0006, 0]; gl.post.frost = (1 - w) * 0.35; gl.post.vignette = 0.62; gl.drawSky();
    const X = (x) => cx + x * k, Y = (y) => gy + y * k; W.hill(gl, (x) => Y(-150 + Math.sin((x - cx) / k * 0.007 + 1) * 24), -10, A + 10, H, w * 0.7, 0.45, 18, k); for (const f of this.firs) if (f.y < -80) W.fir(gl, f.i, X(f.x), Y(f.y), f.s * k, w, 1, 0.35);
    W.hill(gl, (x) => Y(-118 + Math.sin((x - cx) / k * 0.0062 + 4) * 16), -10, A + 10, H, w * 0.85, 0.2, 18, k); let row = 0;
    for (const [n, x, y, s, lv, hz] of TOWN) {
      if (!row && y > -70) { row = 1; W.hill(gl, (q) => Y(-94 + Math.sin((q - cx) / k * 0.006 + 2.4) * 10), -10, A + 10, H, w * 0.9, 0.06, 18, k); for (const f of this.firs) if (f.y >= -80 && f.y < -20) W.fir(gl, f.i, X(f.x), Y(f.y), f.s * k, w, 1, 0.1); }
      if (row === 1 && y > 50) { row = 2; W.hill(gl, (q) => Y(38 + Math.sin((q - cx) / k * 0.0056 + 0.6) * 12), -10, A + 10, H, w, 0, 20, k); }
      const L = this.lit(lv) * wk; if (X(x) < -170 * k || X(x) > A + 170 * k) continue;
      W.building(gl, n, X(x), Y(y), s * k, L, t, null, { haze: hz * (1 - L * 0.6), star: n === 'great' ? L : 0, amb: mix(0.12 + 0.25 * (this.cleared / 30), 1, L) }); if (n === 'great' && L < 0.5) { const c = Math.round((app.save.total / 90) * 14); if (c) W.great(gl, X(x), Y(y), s * 0.95 * k, 0.001, t, (i) => (i < c ? 0.9 * wk : 0), { amb: 0.12 + 0.25 * (this.cleared / 30), star: 0 }); }
    }
    for (const [x, y] of [[-112, 70], [116, 70], [-470, 60], [470, 60]]) W.lamp(gl, X(x), Y(y), 0.8 * k, this.cleared || x === -96 ? wk : 0, t);
    // the warm place in the snow
    const b = this.bird, r = mix(150, 300, b.g) * k, f = 0.94 + 0.06 * Math.sin(t * 5.3); W.hill(gl, (q) => Y(94 + Math.sin((q - cx) / k * 0.005 + 1.9) * 11 - 13 * Math.exp(-(((q - cx) / k / 85) ** 2))), -10, A + 10, H, w, 0, 24, k); gl.spr(S.ground, b.x, b.y + 6 * k, (r / 62) * f, (r / 105) * f, 0, col(1, 0.52, 0.18, (0.6 - 0.22 * w) * wk, 0.9)); W.glints(gl, this.glint.map(([u, v]) => [u * A, Y(110) + v * (H - Y(110))]), t, 0.35 + w * 0.65, k);
    b.dim = (1 - wk) * 0.75; b.draw(gl); app.fx.draw(gl); app.snow.draw(gl, S, A, H, w * 0.85, 0.85, 1);
  }
}

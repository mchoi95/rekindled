// The winding map: one long climb through the village, lit from the bottom up.
import { LEVELS, STREETS } from '../core/levels.js';
import { GL } from '../gfx/gl.js';
import { HEROES } from '../gfx/world.js';
import { rnd } from '../gfx/paint.js';
import { h, ICON } from '../ui/ui.js';
import { settings } from '../ui/settings.js';
import { Timeline } from './timeline.js';
import { growth } from './play.js';
import { Phoenix } from '../gfx/phoenix.js';

const col = GL.col, mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), STEP = 236, GAP = 104, R = Math.random;
const nx = (i) => (i >= 30 ? 0 : Math.sin(i * 1.13 + 0.4) * 96 + Math.sin(i * 0.47) * 30), ny = (i) => -i * STEP - Math.max(0, Math.floor((i - 1) / 5)) * GAP - (i >= 30 ? 60 : 0);

export class MapScene extends Timeline {
  constructor(app, { from = 0, at } = {}) {
    super(); this.app = app; this.S = app.S; const { save } = app; this.cleared = save.cleared; this.cur = Math.min(30, save.level); this.from = from; this.v = 0; this.lit = Array.from({ length: 32 }, (_, i) => (i > 0 && save.done(i) && i !== from ? 1 : 0)); this.lit[0] = this.lit[1] ? 1 : 0.12; this.pop = {};
    this.items = []; const q = rnd(99), hs = ['h1', 'h2', 'h3', 'h4', 'h5'];
    for (let i = 1; i <= 30; i++) {
      const x = nx(i), y = ny(i), side = i >= 30 ? 0 : x > 0 ? -1 : 1, hero = HEROES[i];
      if (i < 30) this.items.push({ n: hero, x: x + side * (W2(hero) / 2 + 62), y: y - 8, s: 0.98, lv: i }); else this.items.push({ n: 'great', x: 0, y: y - 74, s: 1.35, lv: 30 });
      if (i < 30) { const o = -side; this.items.push({ n: hs[(q() * 5) | 0], x: x + o * (172 + q() * 60), y: y - 62 - q() * 30, s: 0.74 + q() * 0.12, lv: i, flip: q() < 0.5 }); this.items.push({ f: (q() * 3) | 0, x: x + o * (92 + q() * 26), y: y + 34 + q() * 34, s: 0.62 + q() * 0.3, lv: i }); }
      for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { const X = sd * (356 + k * 150 + q() * 90), Y = y + (q() - 0.5) * 190; if (q() < 0.36) this.items.push({ n: hs[(q() * 5) | 0], x: X, y: Y, s: 0.8 + q() * 0.2, lv: i, flip: q() < 0.5 }); else { this.items.push({ f: (q() * 3) | 0, x: X, y: Y, s: 0.8 + q() * 0.55, lv: i }); if (q() < 0.6) this.items.push({ f: (q() * 3) | 0, x: X + 58, y: Y + 26, s: 0.7 + q() * 0.4, lv: i }); } }
      this.items.push({ l: 1, x: mix(nx(i), nx(i + 1), 0.45) + (i % 2 ? 70 : -70), y: mix(ny(i), ny(i + 1), 0.36), s: 0.8, lv: i });
      if (i % 7 === 3) this.items.push({ m: 1, x: x - side * 60, y: y + 66, s: 0.72, lv: i });
    }
    for (let i = 0; i > -3; i--) for (const sd of [-1, 1]) { this.items.push({ f: (q() * 3) | 0, x: sd * (150 + q() * 130), y: ny(i) + 20 - q() * 70, s: 0.8 + q() * 0.4, lv: 1 }); this.items.push({ f: (q() * 3) | 0, x: sd * (300 + q() * 160), y: ny(i) + 90 - q() * 60, s: 0.9 + q() * 0.5, lv: 1 }); if (i < 0) this.items.push({ l: 1, x: sd * 74 + nx(i) * 0.6, y: ny(i) + 60, s: 0.85, lv: 0 }); }
    this.items.push({ n: 'h2', x: -205, y: ny(0) + 66, s: 0.82, lv: 1 }, { m: 1, x: 178, y: ny(0) + 78, s: 0.9, lv: 1 }, { n: 'h4', x: 250, y: ny(-1) + 40, s: 0.86, lv: 1, flip: true });
    function W2(n) { return app.world.M[n].w * 0.8; }
    this.items.sort((a, b) => a.y - b.y); this.path = []; for (let i = -3; i <= 30; i += 0.1) this.path.push([nx2(i), ny2(i), i]);
    function nx2(i) { const a = Math.floor(i), u = i - a, e = u * u * (3 - 2 * u); return mix(nx(a), nx(Math.min(30, a + 1)), e); } function ny2(i) { const a = Math.floor(i), u = i - a; return mix(ny(a), ny(Math.min(30, a + 1)), u); }
    this.nx2 = nx2; this.ny2 = ny2; this.signs = STREETS.map((s, k) => ({ k, x: nx2(s.from - 0.62) * 0.8, y: ny2(s.from - 0.62) + (k ? 26 : 70), lv: s.from })); this.rows = []; for (let i = -3; i <= 31; i++) this.rows.push(i > 30 ? ny(30) - 266 : i === 30 ? ny(30) - 150 : ny(i) - 118);
    const b = (this.bird = new Phoenix(this.S, app.fx)); b.g = growth(from ? this.cleared - 1 : this.cleared); b.s = 0.6; this.at = from || Math.min(30, at && at <= this.cur ? at : this.cur); this.camY = ny(this.at); this.focus = null;
    this.hud(); app.audio.scene('map'); if (from) this.arrive(from); this.sel = this.at;
  }
  hud() {
    const { ui, save } = this.app; this.starN = h('b', {}, String(save.total)); this.layerEls = [
      h('div', { class: 'mapbar' }, h('div', { class: 'pill', 'aria-label': `${save.total} of 90 stars` }, ICON.star(true), this.starN), ui.round(ICON.gear(), 'Settings', () => this.menu())),
      h('div', { class: 'mapfoot' }, (this.go = ui.btn(this.cleared >= 30 ? 'See the phoenix rise again' : `Light street ${this.cur}`, () => (this.cleared >= 30 ? this.app.go('finale', { again: true }) : this.open(this.cur)), 'main big')))];
    if (this.cleared >= 30) this.go.classList.remove('big'); ui.layer.append(...this.layerEls);
  }
  menu() { const { ui, save } = this.app; const c = ui.card([h('h2', {}, 'Settings'), settings(this.app), h('div', { class: 'col' }, ui.btn('Done', () => c.close(), 'main'), ui.btn('Free play', () => this.app.go('free'), 'soft'), ui.btn('Title screen', () => this.app.go('title'), 'soft')), h('button', { class: 'link', type: 'button', onclick: () => { c.close(); const d = ui.card([h('h2', {}, 'Let the village go dark?'), h('p', {}, 'This clears every star and street on this device. It cannot be undone.'), h('div', { class: 'col' }, ui.btn('Keep my progress', () => d.close(), 'main'), ui.btn('Start over', () => { save.reset(); this.app.go('title'); }, 'soft'))], { label: 'Start over', onclose: () => d.close() }); } }, 'Start over')], { label: 'Settings', onclose: () => c.close() }); }
  open(i) { if (this.moving) return; if (i > this.cur) { this.app.audio.sfx('no'); this.pop[i] = 1; return; } this.app.audio.sfx('tap'); this.app.go('play', { level: i }); }

  async arrive(n) { // a street just came back to life
    this.moving = true; this.go.style.visibility = 'hidden'; const { fx, audio } = this.app; await this.wait(0.75); audio.sfx('relight'); this.waveOn = { n, t: 0 }; const it = this.items.find((o) => o.lv === n && o.n); const p = this.scr(it.x, it.y - 90); for (let i = 0; i < 26; i++) fx.ember(p[0] + (R() - 0.5) * 150 * this.k, p[1] + (R() - 0.5) * 150 * this.k, 1.3, 1); this.pop[n] = 1;
    await this.wait(1.15); const b = this.bird, g1 = growth(this.cleared); this.tween(b, { g: g1 }, 1.2, 'io'); if (n >= 30) { this.moving = false; this.go.style.visibility = ''; return; } b.pose = 'fly'; b.flapRate = 9; b.resetTail(); audio.sfx('fly'); this.hop = { a: n, b: n + 1, t: 0, d: 1.5 }; this.focus = n + 1; await this.wait(1.55); this.hop = null; this.at = n + 1; b.pose = 'perch'; b.rot = 0; b.cheer(1.2); this.pop[n + 1] = 1; audio.sfx('make', { s: 1 }); this.focus = null; this.moving = false; this.go.style.visibility = '';
  }
  layout() { const { W, H } = this.app; this.k = cl(W / 610, 0.52, 1.02); if (W > H) this.k = cl(H / 900, 0.6, 1.1); this.oy = H * 0.60; this.lo = ny(30) - 40; this.hi = ny(1) + 60; this.camY = cl(this.camY, this.lo, this.hi); this.bird.resetTail(); }
  scr(x, y) { return [this.app.W / 2 + x * this.k, this.oy + (y - this.camY) * this.k]; }
  down(p) { this.g = { x: p.x, y: p.y, y0: p.y, c: this.camY, t: this.t, moved: false }; this.v = 0; this.focus = null; }
  move(p) { const g = this.g; if (!g) return; if (Math.abs(p.y - g.y0) > 7) g.moved = true; if (g.moved) { const d = (p.y - g.y) / this.k; this.camY = cl(this.camY - d, this.lo, this.hi); this.v = mix(this.v, -d * 60, 0.35); g.last = this.t; } g.y = p.y; }
  up(p, cancel) { const g = this.g; this.g = null; if (!g || cancel) return; if (g.moved) { if (this.t - (g.last || 0) > 0.09) this.v = 0; return; } for (let i = 1; i <= 30; i++) { const [x, y] = this.scr(nx(i), ny(i)); if (Math.hypot(p.x - x, (p.y - y)) < Math.max(27, 46 * this.k)) return this.open(i); } for (const it of this.items) if (it.n && it.lv <= this.cur && !it.flip) { const [x, y] = this.scr(it.x, it.y); if (Math.abs(p.x - x) < 80 * this.k && p.y < y && p.y > y - 170 * this.k && HEROES[it.lv] === it.n) return this.open(it.lv); } }
  wheel(d) { this.camY = cl(this.camY + d / this.k * 0.9, this.lo, this.hi); this.v = 0; this.focus = null; }
  key(e) { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { this.sel = cl(this.sel + d, 1, 30); this.focus = this.sel; this.keyed = true; this.app.ui.say(`Street ${this.sel}, ${LEVELS[this.sel - 1].name}${this.sel > this.cur ? ', still frozen' : ''}`); return true; } if ((e.key === 'Enter' || e.key === ' ') && document.activeElement?.tagName !== 'BUTTON') { this.open(this.sel); return true; } return false; }

  update(dt) {
    super.update(dt); const { app } = this; app.fx.update(dt); if (!this.g && Math.abs(this.v) > 1) { this.camY = cl(this.camY + this.v * dt, this.lo, this.hi); this.v *= Math.exp(-dt * 3.2); }
    if (this.focus) { const t = cl(ny(this.focus), this.lo, this.hi); this.camY += (t - this.camY) * Math.min(1, dt * 2.6); }
    if (this.waveOn) { this.waveOn.t += dt; this.lit[this.waveOn.n] = cl(this.waveOn.t / 1.1); if (this.waveOn.n === 1) this.lit[0] = Math.max(this.lit[0], this.lit[1]); if (this.waveOn.t > 1.2) this.waveOn = null; }
    for (const k in this.pop) { this.pop[k] -= dt * 1.7; if (this.pop[k] <= 0) delete this.pop[k]; }
    const b = this.bird; b.s = 0.62 * this.k * (b.g > 0.6 ? 0.92 : 1) * (this.closeUp || 1); let x, y; if (this.hop) { const o = this.hop; o.t += dt; const u = cl(o.t / o.d), e = u * u * (3 - 2 * u), i = o.a + e * (o.b - o.a); [x, y] = this.scr(this.nx2(i), this.ny2(i) - 40 - Math.sin(u * 3.14) * 90); const dx = x - b.x, dy = y - b.y; if (Math.hypot(dx, dy) > 0.5) { let d = Math.atan2(dy, dx) + Math.PI / 2 - b.rot; d = Math.atan2(Math.sin(d), Math.cos(d)); b.rot += d * Math.min(1, dt * 6); } b.burn = 0.5 * Math.sin(u * 3.14); if (R() < dt * 60) app.fx.ember(x, y, 1, 1); } else { b.burn = 0; const i = this.at, sd = nx(i) > 0 ? 1 : -1; [x, y] = this.scr(nx(i) + sd * (i >= 30 ? 92 : 68), ny(i) + 10); b.dir = -sd; }
    b.x = x; b.y = y; b.ground = 1e9; b.update(dt); const w = this.warmAt(this.camY); this.warm = mix(this.warm ?? w, w, Math.min(1, dt * 2)); app.snow.update(dt, app.W, app.H, this.warm); app.audio.warmth?.(0.35 + this.cleared / 46);
  }
  warmAt(y) { let a = 0; while (a < 30 && ny(a + 1) > y) a++; const u = cl((y - ny(a)) / (ny(a + 1) - ny(a) || -1)); return mix(this.lit[a] || 0, this.lit[Math.min(30, a + 1)] || 0, u); }

  draw(gl) {
    const { app, S, k } = this, W = app.world, t = this.t, A = app.W, H = app.H, inv = (y) => (y - this.oy) / k + this.camY, y0 = inv(-60), y1 = inv(H + 60); gl.sky.warmth = this.warm; gl.sky.aurora = 0.35 + this.warm * 0.35; gl.sky.stars = 1; gl.sky.moon = [0.78, 0.13, 0.035, 1]; gl.sky.pan = [0, 0]; gl.post.frost = (1 - this.warm) * 0.55; gl.post.vignette = 0.5; gl.drawSky();
    for (let i = 31; i >= -3; i--) { const cy = this.rows[i + 3]; if (cy > y1 + 40 || cy < y0 - STEP * 2.6) continue; const li = this.lit[Math.min(30, Math.max(i, 0))], warm = li * 0.94, sc = (x) => (x - A / 2) / k; W.hill(gl, (x) => this.scr(0, cy + Math.sin(sc(x) * 0.0062 + i * 2.1) * 30 + Math.sin(sc(x) * 0.015 + i) * 9)[1], -10, A + 10, this.scr(0, cy + STEP * 2.2)[1], warm, i > 30 ? 0.35 : 0.06, 16, k * 1.1); }
    // path: trodden snow with a string of lights
    const P = this.path.filter((p) => p[1] > y0 - 60 && p[1] < y1 + 60).map((p) => { const [x, y] = this.scr(p[0], p[1]); return { x, y, w: 0, wy: p[1] }; });
    if (P.length > 1) { const run = (w, f) => gl.strip(S.white, P.map((p) => ({ ...p, w: w * k })), f); const lit = (u) => this.warmAt(P[Math.round(u * (P.length - 1))].wy); run(29, (u) => { const w = lit(u); return col(mix(0.30, 0.62, w), mix(0.40, 0.46, w), mix(0.74, 0.62, w), 0.55); }); run(24, (u) => { const w = lit(u); return col(mix(0.60, 1, w), mix(0.72, 0.86, w), mix(0.97, 0.76, w), 0.95); }); }
    for (let i = 0.2; i < 30; i += 0.2) { if (Math.abs(i - Math.round(i)) < 0.05) continue; const y = this.ny2(i); if (y < y0 || y > y1) continue; const [X, Y] = this.scr(this.nx2(i), y), on = i < this.cleared + (this.from ? -1 : 0) + 1 && i < this.cur ? 1 : 0, hop = this.hop && i < this.hop.a + this.hop.t / this.hop.d ? 1 : on; const f = this.from && i > this.from && !this.hop && this.at === this.from ? 0 : hop; gl.spr(S.dot, X, Y, 0.24 * k, 0.2 * k, 0, f ? col(1, 0.78, 0.36, 1, 0.3) : col(0.36, 0.48, 0.82, 0.9)); if (f) gl.spr(S.glow, X, Y, 0.42 * k, 0.36 * k, 0, col(1, 0.6, 0.2, 0.6 + 0.25 * Math.sin(t * 2.4 - i * 3), 1)); }
    let drawn = 0; const nodes = () => { for (let i = 1; i <= 30; i++) if (ny(i) > y0 - 80 && ny(i) < y1 + 80 && !this.done.has(i)) this.node(gl, i); };
    this.done = new Set();
    for (const it of this.items) { if (it.y < y0 - 20 || it.y > y1 + 420) continue; const [x, y] = this.scr(it.x, it.y); if (x < -170 * k || x > A + 170 * k) continue; for (let i = 30; i >= 1; i--) if (!this.done.has(i) && ny(i) + 24 < it.y && ny(i) > y0 - 80 && ny(i) < y1 + 80) { this.done.add(i); this.node(gl, i); } const L = this.lit[it.lv], s = it.s * k; drawn++;
      if (it.f != null) W.fir(gl, it.f, x, y, s, L); else if (it.l) W.lamp(gl, x, y, s, L, t); else if (it.m) gl.spr(S.snowman, x, y, s, s, 0, col(mix(0.55, 1, L), mix(0.66, 0.94, L), 1, 1)); else { const wv = this.waveOn && this.waveOn.n === it.lv ? this.waveOn.t : 9; W.building(gl, it.n, x, y, s, L, t, L > 0 ? (i) => cl((wv - i * 0.09) * 5) * L + (wv < 9 ? Math.max(0, 1 - Math.abs(wv - i * 0.09 - 0.2) * 3) * 0.8 : 0) : () => 0, { flip: it.flip, star: this.app.save.done(30) && L > 0.9 ? 1 : 0, amb: mix(0.1, 1, L) }); if (it.n === 'great' && L < 0.5) this.treeStars(gl, x, y, s, t); } }
    nodes(); void drawn; for (const g of this.signs) { if (g.y < y0 - 90 || g.y > y1 + 90) continue; const [x, y] = this.scr(g.x, g.y), li = Math.max(this.lit[g.lv], g.lv <= this.cur ? 0.75 : 0); gl.spr(S['sg' + g.k], x, y - 40 * k, k * 0.9, k * 0.9, 0, col(mix(0.5, 1, li), mix(0.62, 1, li), mix(0.94, 1, li), 1), GL.fx(0, 0.4 * (1 - li))); if (li > 0.7) for (const d of [-1, 1]) gl.spr(S.glow, x + d * 70 * k, y - 100 * k, 0.5 * k, 0.5 * k, 0, col(1, 0.65, 0.25, 0.28, 1)); } app.fx.draw(gl); this.bird.draw(gl); app.snow.draw(gl, S, A, H, this.warm, 0.8, 1);
  }
  // before the end, every star you earn hangs on the great tree
  treeStars(gl, x, y, s, t) { const n = Math.round((this.app.save.total / 90) * 14); this.app.world.great(gl, x, y, s * 0.95, 0.001, t, (i) => (i < n ? 0.9 : 0), { amb: 0.1 + 0.4 * (n / 14), star: 0 }); }
  node(gl, i) {
    const S = this.S, k = this.k, [x, y] = this.scr(nx(i), ny(i)), done = this.app.save.done(i) && this.lit[i] > 0.3, cur = i === this.cur && !this.moving && !done, open = i <= this.cur, p = this.pop[i] || 0, z = k * (0.86 + (cur ? 0.05 * Math.sin(this.t * 3.4) + 0.08 : 0)) * (1 + Math.sin(p * 3.14) * 0.28), dx = !open && p ? Math.sin(p * 40) * 5 * p : 0; const lit = done || (open && !this.moving) || (this.moving && this.at >= i);
    gl.spr(S.shadow, x, y + 26 * z, z * 1.1, z * 0.7, 0, col(1, 1, 1, 0.45)); if (cur) { gl.spr(S.glow, x, y, z * 2.5, z * 2.3, 0, col(1, 0.6, 0.2, 0.75, 1)); const q = (this.t * 0.7) % 1; gl.spr(S.ring, x, y, (0.42 + q * 0.5) * z, (0.4 + q * 0.46) * z, 0, col(1, 0.78, 0.4, (1 - q) * 0.9, 1)); }
    gl.spr(S[lit ? 'medal1' : 'medal0'], x + dx, y, z, z); const s = String(i), sc = z * 0.88; let w = 0; for (const c of s) w += S['d' + c].adv; let X = x + dx - (w * sc) / 2; for (const c of s) { const d = S['d' + c]; gl.spr(d, X + (d.adv * sc) / 2, y - 1 * z, sc, sc, 0, lit ? 0xffffffff : col(0.8, 0.9, 1, 0.75), GL.fx(0, lit ? 0 : 1)); X += d.adv * sc; }
    if (done) { const n = this.app.save.d.stars[i]; for (let j = 0; j < 3; j++) { const a = (j - 1) * 0.62; gl.spr(S[j < n ? 'st1' : 'st0'], x + Math.sin(a) * 44 * z, y + Math.cos(a) * 41 * z, z * 0.72, z * 0.72, -a * 0.5); } }
    if (this.keyed && this.sel === i) gl.spr(S.ring, x, y, z * 0.52, z * 0.5, 0, col(1, 1, 1, 0.9, 0.5));
  }
}

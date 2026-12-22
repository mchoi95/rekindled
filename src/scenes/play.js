// A level: the street above, the board below, and light passing between them.
import { Board, GEM, PRESENT, CRACKER, ROW, COL, BURST, FLAME } from '../core/engine.js';
import { LEVELS, STREETS } from '../core/levels.js';
import { RULES } from '../core/balance.js';
import { best } from '../core/bots.js';
import { GL } from '../gfx/gl.js';
import { HUES, NAMES } from '../gfx/pieces.js';
import { HEROES } from '../gfx/world.js';
import { Phoenix } from '../gfx/phoenix.js';
import { paintBoard } from '../gfx/boardart.js';
import { rnd } from '../gfx/paint.js';
import { h, ICON } from '../ui/ui.js';
import { settings } from '../ui/settings.js';
import { Timeline } from './timeline.js';

const col = GL.col, mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), R = Math.random;
const GRAV = 74, VMAX = 17.5, TV = VMAX / GRAV, CV = 0.5 * GRAV * TV * TV; // falling, in cells and seconds
const ticksAt = (t) => (t < TV ? 0.5 * GRAV * t * t : CV + (t - TV) * VMAX);
const timeFor = (k) => (k < CV ? Math.sqrt((2 * k) / GRAV) : TV + (k - CV) / VMAX);
export const growth = (cleared) => Math.pow(Math.min(1, cleared / 29), 0.92) * 0.98;
const ONE = { ice: ['layer of ice', 'layers of ice'], drift: ['layer of snow', 'layers of snow'], present: ['present', 'presents'], lock: ['frostbound piece', 'frostbound pieces'], frost: ['patch of frost', 'patches of frost'] };
const GOAL = { score: ['flame', 'points'], ice: ['ice1', 'Melt all the ice'], drift: ['drift2', 'Dig out the snow'], present: ['gift0', 'presents'], lock: ['shell1', 'Free the frostbound'], frost: ['frost', 'Thaw the frost'] };
const LESSON_ART = { 1: 'g0', 2: 'feather', 3: 'burst', 4: 'ice1', 5: 'flame', 6: 'drift2', 8: 'ice2', 10: 'flame', 11: 'gift0', 16: 'shell1', 18: 'g1', 21: 'lamp1', 24: 'cracker', 26: 'frost' };

export class Play extends Timeline {
  constructor(app, { level = 1, seed, quiet, L } = {}) {
    super(); this.app = app; this.S = app.S; this.fx = app.fx; this.id = level; this.L = L || LEVELS[level - 1]; this.seed = seed ?? ((Math.random() * 1e9) | 0); this.quiet = quiet; this.tries = 0;
    this.warm = 0; this.shake = 0; this.rate = 1; this.dimBoard = 0; this.lampLit = 0;
    this.buildStreet(); this.start(this.seed);
    app.audio.scene('play', LEVELS[level - 1].street, level);
    if (!quiet) this.intro();
  }
  start(seed) {
    this.board = new Board(this.L, seed); this.goals0 = this.board.goalsLeft(); this.shown = { ...this.goals0 }; this.score = 0; this.scoreShown = 0;
    this.v = new Map(); this.busy = false; this.over = false; this.sel = -1; this.drag = null; this.queued = null; this.idle = 0; this.hint = null; this.darts = []; this.balls = []; this.tips = []; this.sweep = null; this.falling = null; this.embers = 0;
    this.lights.forEach((l) => { l.v = 0; l.asked = false; }); this.warmT = 0; this.cursor = -1;
    this.sync(); this.boardTex = null; if (this.app.W) this.layout();
    for (const p of this.v.values()) { p.a = 0; p.sc = 0.4; this.tween(p, { a: 1, sc: 1 }, 0.4, 'back', 0.12 + (p.x + (this.board.H - p.y)) * 0.022); }
    this.teach = this.L.teach?.move && !this.app.save.done(this.id) && this.tries === 0 ? this.L.teach.move.map(([r, c]) => r * this.board.W + c) : null;
    if (this.hudEl) this.hud();
  }
  sync() { // make the picture match the rules exactly
    const b = this.board, keep = new Map();
    for (let i = 0; i < b.n; i++) { const p = b.piece[i]; if (!p) continue; const v = this.v.get(p.id) || this.mk(p); Object.assign(v, { x: i % b.W, y: (i / b.W) | 0, k: p.k, c: p.c, s: p.s, lk: p.lk, var: p.v, i }); keep.set(p.id, v); }
    this.v = keep; this.ice = b.ice.slice(); this.blk = b.block.map((x) => x && { ...x, sc: 1, sh: 0 });
  }
  mk(p, o = {}) { return { id: p.id, k: p.k, c: p.c, s: p.s, lk: p.lk, var: p.v, x: 0, y: 0, ox: 0, oy: 0, sc: 1, rot: 0, a: 1, fl: 0, sq: 0, ph: R() * 6, ...o }; }

  // ── the street ────────────────────────────────────────────────────────────
  buildStreet() {
    const id = this.id, W = this.app.world, q = rnd(id * 31 + 7), hs = ['h1', 'h2', 'h3', 'h4', 'h5'], hero = HEROES[id], w = (n) => (n === 'great' ? 250 : W.M[n].w * 0.86);
    this.bld = [{ n: hero, x: 0, s: 1 }]; let L = -w(hero) / 2, Rr = w(hero) / 2, last = '';
    for (let i = 0; i < 6; i++) { let n = hs[(q() * 5) | 0]; if (n === last) n = hs[(hs.indexOf(n) + 1) % 5]; last = n; const g = 2 + q() * 16; if (i % 2) { L -= w(n) / 2 + g; this.bld.push({ n, x: L, s: 0.92 + q() * 0.1, flip: q() < 0.5 }); L -= w(n) / 2; } else { Rr += w(n) / 2 + g; this.bld.push({ n, x: Rr, s: 0.92 + q() * 0.1, flip: q() < 0.5 }); Rr += w(n) / 2; } }
    this.back = Array.from({ length: 13 }, (_, i) => ({ n: hs[(q() * 5) | 0], x: -640 + i * 106 + q() * 34, s: 0.5 + q() * 0.12, flip: q() < 0.5, y: q() * 8, fir: q() < 0.35 }));
    this.firs = Array.from({ length: 9 }, (_, i) => ({ i: (q() * 3) | 0, x: -620 + i * 155 + q() * 70, s: 0.7 + q() * 0.35 }));
    this.posts = [-1.5, -0.55, 0.55, 1.5].map((k) => ({ x: k * 235 + (q() - 0.5) * 24 }));
    this.lights = []; this.bld.forEach((b, bi) => { const n = W.lights(b.n); for (let i = 0; i < n; i++) this.lights.push({ b: bi, i, v: 0, order: bi * 0.75 + q() * 1.8 }); }); this.lights.sort((a, b) => a.order - b.order);
    this.glints = Array.from({ length: 46 }, () => [q(), q()]);
    const bird = (this.bird = new Phoenix(this.S, this.fx)); bird.g = growth(this.app.save.done(id) ? this.app.save.cleared : id - 1); bird.pose = 'perch';
  }
  lightPos(l) { const b = this.bld[l.b], k = this.ks, m = b.n === 'great' ? null : this.app.world.M[b.n]; if (!m) return [this.cx + (R() - 0.5) * 130 * k, this.gy - (60 + (l.i / 14) * 300) * k]; const w = m.win[l.i] || { x: 0, y: -m.h * 0.45 }; return [this.cx + (b.x + w.x * b.s * (b.flip ? -1 : 1)) * k, this.gy + w.y * b.s * k]; }

  layout() {
    const { W, H, safeT, safeB, dpr } = this.app, b = this.board, land = W > H * 1.02 && W >= 640; this.land = land;
    if (land) { const top = 34 + safeT, m = 40; this.cell = Math.floor(Math.min((W * 0.56 - m) / b.W, (H - top - 44 - safeB) / b.H, 92)); this.bx = Math.round(W - this.cell * b.W - Math.max(m, (W * 0.58 - this.cell * b.W) / 2)); this.by = Math.round(top + (H - top - 30 - safeB - this.cell * b.H) / 2 + 6); this.gy = H * 0.74; this.ks = cl((this.gy - 40) / 330, 0.6, 2.1); this.cx = this.bx * 0.52; this.birdX = this.bx * 0.27; this.birdY = this.gy + 44 * this.ks; this.birdS = this.ks * 0.92; this.hudB = 0; }
    else { const top = 104 + safeT, foot = 22 + safeB, m = 15, street = Math.max(104, H * 0.19); this.cell = Math.floor(Math.min((W - m * 2) / b.W, (H - top - street - foot) / b.H, 84)); const bh = this.cell * b.H, free = H - top - foot - bh; this.bx = Math.round((W - this.cell * b.W) / 2); this.by = Math.round(H - foot - bh - Math.min(46, Math.max(0, free - street) * 0.42)); this.gy = this.by - 27; this.ks = cl((this.gy - safeT - 62) / 262, 0.5, 1.5); this.cx = W * 0.54; this.birdS = Math.min(this.ks * 0.86, 0.95); this.birdX = W * 0.2; this.birdY = this.by - 9; this.hudB = top; }
    this.bird.s = this.birdS; this.bird.x = this.birdX; this.bird.y = this.birdY; this.bird.ground = this.birdY + 210 * this.birdS; this.bird.resetTail(); for (let i = 0; i < 40; i++) this.bird.update(0.016);
    if (this.boardTex) this.app.gl.freeTexture(this.boardTex.tex);
    const { cv, pad } = paintBoard(b, this.cell, Math.min(3, dpr)); this.boardTex = { tex: this.app.gl.texture(cv, false), u0: 0, v0: 0, u1: 1, v1: 1, w: b.W * this.cell + pad * 2, h: b.H * this.cell + pad * 2, ax: 0, ay: 0 }; this.pad = pad; cv.width = cv.height = 1;
    if (!this.hudEl && !this.quiet) this.hud();
  }
  restore() { this.boardTex = null; this.layout(); }
  leave() { this.dead = true; if (this.boardTex) this.app.gl.freeTexture(this.boardTex.tex); }
  px(x) { return this.bx + (x + 0.5) * this.cell; }
  py(y) { return this.by + (y + 0.5) * this.cell; }
  pc(i) { return [this.px(i % this.board.W), this.py((i / this.board.W) | 0)]; }

  // ── heads-up display ──────────────────────────────────────────────────────
  hud() {
    const ui = this.app.ui, b = this.board; this.hudEl?.remove();
    this.mv = h('b', {}, String(b.movesLeft)); this.chips = {};
    const chips = Object.keys(this.goals0).map((k) => { const n = h('b', {}, this.fmt(k, this.shown[k])); const c = h('div', { class: 'chip', title: GOAL[k][1] }, ui.icon(GOAL[k][0]), n); this.chips[k] = { c, n }; return c; });
    const top = this.L.stars[1] * 1.08, at = [this.goals0.score ? this.goals0.score / top : 0.2, this.L.stars[0] / top, this.L.stars[1] / top];
    this.barTop = top; this.fill = h('i', {}); this.barStars = at.map((p) => { const s = ICON.star(false); s.style.left = p * 100 + '%'; return s; });
    this.hudEl = h('div', { class: 'hud' }, ui.round(ICON.pause(), 'Pause', () => this.pause()), h('div', { class: 'panel goal' }, h('div', { class: 'nm' }, `${this.id}. ${this.L.name}`), h('div', { class: 'chips' }, chips), h('div', { class: 'bar', role: 'img', 'aria-label': 'Star progress' }, this.fill, this.barStars)), h('div', { class: 'panel moves' }, this.mv, h('small', {}, 'moves')));
    ui.layer.append(this.hudEl);
  }
  fmt(k, n) { return k === 'score' ? (n <= 0 ? '✓' : n.toLocaleString('en-US')) : n <= 0 ? '✓' : String(n); }
  bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  setGoal(k, n) { this.shown[k] = Math.max(0, n); const c = this.chips?.[k]; if (!c) return; c.n.textContent = this.fmt(k, this.shown[k]); if (k !== 'score') this.bump(c.c); if (this.shown[k] <= 0 && !c.c.classList.contains('done')) { c.c.classList.add('done'); this.app.audio.sfx('goal'); this.bump(c.c); } }
  setMoves(n) { if (!this.mv) return; this.mv.textContent = String(n); this.bump(this.mv); this.mv.parentNode.classList.toggle('few', n <= 5 && !this.over); }
  addScore(n) { this.score += n; if (this.shown.score > 0) this.setGoal('score', this.goals0.score - this.score); }

  goalCards() { return h('div', { class: 'goals' }, Object.keys(this.goals0).map((k) => h('div', {}, this.app.ui.icon(GOAL[k][0]), k === 'score' ? `Score ${this.goals0[k].toLocaleString('en-US')}` : k === 'present' ? `Deliver ${this.goals0[k]} presents` : GOAL[k][1]))); }
  intro() {
    const { ui, save } = this.app, L = this.L, first = L.teach && !save.done(this.id); this.locked = true;
    const c = ui.card([h('p', { class: 'sub' }, `${STREETS[L.street].name}, street ${this.id}`), h('h2', {}, L.name), save.d.stars[this.id] ? ui.stars(save.d.stars[this.id]) : null, this.goalCards(),
      first ? h('div', { class: 'lesson' }, ui.icon(LESSON_ART[this.id] || 'g0'), h('div', {}, h('b', {}, L.teach.title), h('span', {}, L.teach.text))) : null,
      h('div', { class: 'row' }, ui.btn('Play', () => { c.close(); this.locked = false; this.idle = this.teach ? 5 : 0; this.app.canvas.focus({ preventScroll: true }); }, 'main'))], { label: L.name });
  }
  pause() {
    if (this.paused || this.over) return; this.paused = true; const ui = this.app.ui;
    const c = ui.card([h('h2', {}, 'Resting by the fire'), h('p', { class: 'sub' }, `Street ${this.id}, ${this.L.name}`), settings(this.app), h('div', { class: 'col' }, ui.btn('Keep playing', () => { c.close(); this.paused = false; }, 'main'), ui.btn('Start this street again', () => { c.close(); this.paused = false; this.again(); }, 'soft'), ui.btn('Back to the village', () => this.app.go('map', { at: this.id }), 'soft'))], { label: 'Paused', onclose: () => { c.close(); this.paused = false; } });
  }
  again() { this.tries++; this.jobs = []; this.tw = []; this.fx.clear(); this.start((Math.random() * 1e9) | 0); this.locked = false; }

  // ── input ─────────────────────────────────────────────────────────────────
  cellAt(p) { const x = Math.floor((p.x - this.bx) / this.cell), y = Math.floor((p.y - this.by) / this.cell), b = this.board; return x < 0 || y < 0 || x >= b.W || y >= b.H || !b.open[y * b.W + x] ? -1 : y * b.W + x; }
  get can() { return !this.locked && !this.paused && !this.over; }
  down(p) {
    if (this.fast) { this.rate = 3.4; return; }
    if (!this.can) return; const i = this.cellAt(p); this.idle = 0; this.hint = null; this.cursor = -1;
    if (i < 0) { this.sel = -1; return; }
    if (this.sel >= 0 && this.board.adjacent(this.sel, i)) { const s = this.sel; this.sel = -1; this.drag = null; return this.ask(s, i); }
    this.drag = { i, x: p.x, y: p.y, dx: 0, dy: 0 }; if (!this.busy && this.board.canSwap(i)) this.app.audio.sfx('pick');
  }
  move(p) {
    const d = this.drag; if (!d || !this.can) return; const dx = p.x - d.x, dy = p.y - d.y, h0 = Math.abs(dx) > Math.abs(dy), b = this.board; d.dx = h0 ? dx : 0; d.dy = h0 ? 0 : dy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > this.cell * 0.42) { const x = d.i % b.W, j = h0 ? (dx > 0 ? (x < b.W - 1 ? d.i + 1 : -1) : x > 0 ? d.i - 1 : -1) : d.i + (dy > 0 ? b.W : -b.W); const carry = cl((h0 ? Math.abs(dx) : Math.abs(dy)) / this.cell, 0, 0.6); this.drag = null; this.sel = -1; if (j >= 0 && j < b.n && b.open[j]) this.ask(d.i, j, carry); }
  }
  up() { const d = this.drag; this.drag = null; if (!d || !this.can) return; const v = this.viewAt(d.i); if (v && (d.dx || d.dy)) { v.ox = cl(d.dx / this.cell, -0.5, 0.5); v.oy = cl(d.dy / this.cell, -0.5, 0.5); this.tween(v, { ox: 0, oy: 0 }, 0.18, 'back'); } if (Math.hypot(d.dx, d.dy) < this.cell * 0.2) this.sel = this.sel === d.i || !this.board.canSwap(d.i) ? -1 : d.i; }
  key(e) {
    const b = this.board, D = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -b.W, ArrowDown: b.W }; if (e.key === 'Escape') { this.pause(); return true; } if (!this.can) return false;
    if (e.key in D) { this.idle = 0; this.hint = null; if (this.cursor < 0) { this.cursor = b.open.indexOf(1, ((b.H >> 1) * b.W) + (b.W >> 1)); return true; } const x = this.cursor % b.W, d = D[e.key]; if ((d === -1 && x === 0) || (d === 1 && x === b.W - 1)) return true; let j = this.cursor + d; if (j < 0 || j >= b.n || !b.open[j]) return true; if (this.sel >= 0) { const s = this.sel; this.sel = -1; this.ask(s, j); } this.cursor = j; this.speak(j); return true; }
    if (e.key === ' ' || e.key === 'Enter') { if (this.cursor >= 0) this.sel = this.sel === this.cursor || !b.canSwap(this.cursor) ? -1 : this.cursor; return true; }
    return false;
  }
  speak(i) { const p = this.board.piece[i], n = !p ? (this.board.block[i] ? { drift: 'snowdrift', frost: 'creeping frost', lamp: 'street lamp' }[this.board.block[i].t] : 'empty') : p.k === PRESENT ? 'present' : p.k === CRACKER ? 'cracker' : p.s === FLAME ? 'phoenix flame' : NAMES[p.c].slice(0, -1) + (p.s === BURST ? ', ember burst' : p.s ? ', feather' : ''); this.app.ui.say(`${n}, row ${((i / this.board.W) | 0) + 1}, column ${(i % this.board.W) + 1}`); }
  viewAt(i) { const p = this.board.piece[i]; return p && this.v.get(p.id); }
  ask(a, b, carry = 0) { if (this.busy) { this.queued = { a, b, t: this.t }; return; } this.turn(a, b, carry); }

  // ── a turn, played back ───────────────────────────────────────────────────
  async turn(a, b, carry = 0) {
    if (!this.board.canSwap(a) || !this.board.canSwap(b)) { this.app.audio.sfx('no'); const v = this.viewAt(a); if (v) { this.nudge(v, b - a); } const k = this.blk[b] || this.blk[a]; if (k) k.sh = 1; return; }
    this.busy = true; this.hint = null; this.idle = 0; const before = this.board.movesLeft, va = this.viewAt(a), vb = this.viewAt(b), r = this.board.play(a, b);
    if (!r.ok) { this.app.audio.sfx('no'); const W = this.board.W, dx = (b % W) - (a % W), dy = ((b / W) | 0) - ((a / W) | 0); this.tween(va, { ox: dx * 0.62, oy: dy * 0.62 }, 0.1); await this.tween(vb, { ox: -dx * 0.62, oy: -dy * 0.62 }, 0.1); this.tween(va, { ox: 0, oy: 0 }, 0.24, 'back'); await this.tween(vb, { ox: 0, oy: 0 }, 0.24, 'back'); this.busy = false; return; }
    this.teach = null; this.setMoves(before - 1); await this.run(r.steps, carry); if (this.dead) return;
    this.sync(); this.reconcile();
    if (this.board.won()) return this.win();
    if (this.board.movesLeft <= 0) return this.lose();
    this.busy = false; const q = this.queued; this.queued = null; if (q && this.t - q.t < 0.9 && this.board.isValid(q.a, q.b)) this.turn(q.a, q.b);
  }
  reconcile() { const g = this.board.goalsLeft(); for (const k in g) if (this.shown[k] !== g[k]) this.setGoal(k, g[k]); this.score = this.board.score; this.warmT = this.board.progress(); this.askLights(0); }
  nudge(v, d) { const W = this.board.W, dx = Math.abs(d) === 1 ? Math.sign(d) : 0, dy = Math.abs(d) === W ? Math.sign(d) : 0; this.tween(v, { ox: dx * 0.16, oy: dy * 0.16 }, 0.07); this.at(0.07, () => this.tween(v, { ox: 0, oy: 0 }, 0.2, 'back')); }

  async run(steps, carry = 0) {
    this.chain = 0;
    for (const s of steps) {
      if (this.dead) return; const A = this.app.audio, W = this.board.W; if (s.type === 'clear') this.chain = (this.chain || 0) + 1;
      if (s.type === 'swap') {
        const p = [...this.v.values()].find((v) => v.i === s.a), q = [...this.v.values()].find((v) => v.i === s.b); A.sfx('swap');
        const ax = s.a % W, ay = (s.a / W) | 0, bx = s.b % W, by = (s.b / W) | 0; p.x += (bx - ax) * carry; p.y += (by - ay) * carry; q.x += (ax - bx) * carry; q.y += (ay - by) * carry; p.ox = p.oy = 0; p.top = true;
        this.tween(q, { x: ax, y: ay }, 0.15 * (1 - carry * 0.6), 'io'); await this.tween(p, { x: bx, y: by }, 0.15 * (1 - carry * 0.6), 'io'); p.top = false; p.i = s.b; q.i = s.a;
      } else if (s.type === 'clear') await this.clearStep(s);
      else if (s.type === 'fall') await this.fallStep(s);
      else if (s.type === 'deliver') {
        for (const d of s.list) { const v = this.v.get(d.id), [x, y] = this.pc(d.i); A.sfx('present'); if (v) { this.tween(v, { sc: 1.22, oy: 0.12 }, 0.16, 'back'); this.at(0.18, () => { this.v.delete(d.id); const t = this.chipPos('present'); this.fx.send(x, y, t[0], t[1], { life: 0.62, size: 1.5, spr: this.S['gift' + d.v], sprS: this.cell / 130, bend: 0.7, done: () => { this.setGoal('present', this.shown.present - 1); this.fx.confetti(t[0], t[1] + 20, 34, 12); } }); }); } this.fx.confetti(x, y, this.cell, 16); this.fx.ring(x, y, 10, this.cell * 1.5, 0.5, [1, 0.8, 0.4]); this.fx.number(s.n, x, y - this.cell * 0.5, this.cell / 48); this.addScore(s.n); this.toTown(x, y, 4); this.bird.cheer(); }
        await this.wait(0.3);
      } else if (s.type === 'train') await this.trainStep(s);
      else if (s.type === 'creep') { const [x, y] = this.pc(s.to), v = this.v.get(s.id); A.sfx('creep'); if (v) this.tween(v, { sc: 0.3, a: 0 }, 0.3, 'in'); this.blk[s.to] = { t: 'frost', hp: 1, sc: 0, sh: 0 }; this.tween(this.blk[s.to], { sc: 1 }, 0.45, 'back', 0.12); this.fx.shards(x, y, this.cell * 0.6, 6); await this.wait(0.42); this.v.delete(s.id); }
      else if (s.type === 'shuffle') { A.sfx('shuffle'); this.fx.word(this.S['t:nomoves'], this.px(this.board.W / 2 - 0.5), this.py(this.board.H / 2 - 0.5), this.cell / 118, 1.3); const cx = this.board.W / 2 - 0.5, cy = this.board.H / 2 - 0.5; await this.wait(0.35); for (const m of s.moves) { const v = this.v.get(m.id); if (!v) continue; this.tween(v, { x: cx + (R() - 0.5) * 2, y: cy + (R() - 0.5) * 2, rot: (R() - 0.5) * 3, sc: 0.75 }, 0.4, 'io'); } await this.wait(0.42); for (const m of s.moves) { const v = this.v.get(m.id); if (!v) continue; v.i = m.to; v.c = m.c; this.tween(v, { x: m.to % W, y: (m.to / W) | 0, rot: 0, sc: 1 }, 0.45, 'back'); } await this.wait(0.48); }
    }
  }
  chipPos(k) { const c = this.chips?.[k]?.c; if (!c) return [this.app.W / 2, 60]; const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }

  async trainStep(s) {
    const W = this.board.W; this.app.audio.sfx('train'); this.trainPuff = 1;
    for (const m of s.moves) { const v = this.v.get(m.id); if (!v) continue; v.i = m.to; const tx = m.to % W, ty = (m.to / W) | 0, fx = m.from % W, fy = (m.from / W) | 0; if (m.wrap) { const o = this.board.train, n = o.length, dx = Math.sign(fx - (o[n - 2] % W)), dy = Math.sign(fy - ((o[n - 2] / W) | 0)); this.tween(v, { x: fx + dx * 0.55, y: fy + dy * 0.55, sc: 0.2, a: 0 }, 0.16, 'in'); this.at(0.17, () => { v.x = tx - Math.sign((o[1] % W) - tx) * 0.55; v.y = ty - Math.sign(((o[1] / W) | 0) - ty) * 0.55; this.tween(v, { x: tx, y: ty, sc: 1, a: 1 }, 0.17); }); } else this.tween(v, { x: tx, y: ty }, 0.34, 'io'); }
    await this.wait(0.37);
  }

  async fallStep(s) {
    const sp = new Map(s.spawned.map((p) => [p.id, p]));
    for (const { id, path } of s.paths) { if (!this.v.has(id)) { const p = sp.get(id); if (!p) continue; this.v.set(id, this.mk(p, { x: path[0][1], y: path[0][2] })); } const v = this.v.get(id), e = path[path.length - 1]; v.path = path; v.fell = e[2] - path[0][2]; v.i = e[2] * this.board.W + e[1]; }
    this.falling = { t0: this.t, list: s.paths.map((p) => this.v.get(p.id)).filter(Boolean) };
    await this.wait(timeFor(s.ticks) + 0.075); for (const v of this.falling?.list || []) this.touchDown(v); this.falling = null;
  }
  touchDown(v) { if (!v.path) return; const e = v.path[v.path.length - 1]; v.x = e[1]; v.y = e[2]; v.path = null; v.sq = 1; if (this.t - (this.lastLand || 0) > 0.03) { this.lastLand = this.t; this.app.audio.sfx('land', { d: Math.min(1, v.fell / 5) }); } }

  async clearStep(s) {
    const { fx, S, cell } = this, A = this.app.audio, W = this.board.W, H = this.board.H, made = new Map(); for (const c of s.creates) for (const i of c.from) made.set(i, c);
    const at = (ms, f) => this.at(ms / 1000, () => !this.dead && f()); let tail = 0.17;
    if (s.combo) { this.punch(s.combo === 'all' ? 1.4 : 0.8); this.app.audio.sfx('combo'); const [x, y] = this.pc(s.at); fx.ring(x, y, 10, cell * 4, 0.6, [1, 0.7, 0.3]); this.bird.cheer(1.2); }
    if (s.cascade === 1 && s.creates.length) this.app.buzz?.(12);
    for (const e of s.events) {
      const go = () => {
        const [x, y] = this.pc(e.i ?? 0);
        switch (e.e) {
          case 'match': { A.sfx('match', { n: s.cascade, size: e.cells.length }); if (e.s) this.at(0.09, () => A.sfx('make', { s: e.s })); break; }
          case 'gem': {
            const v = this.v.get(e.id); if (!v) break; const m = made.get(e.i), hue = e.c >= 0 ? HUES[e.c] : [1, 0.7, 0.3];
            if (m && !m.cracker && e.cause === 'match') { v.gone = true; this.tween(v, { x: m.i % W, y: (m.i / W) | 0, sc: 0.6 }, 0.17, 'in'); this.at(0.17, () => this.v.delete(e.id)); }
            else { v.gone = true; v.fl = s.count > 14 ? 0.45 : 0.9; this.tween(v, { sc: 1.2 }, 0.06); this.at(0.06, () => { this.tween(v, { sc: 0 }, 0.12, 'in'); fx.pop(x, y, cell, hue, e.k === CRACKER ? 5 : this.fx.p.length > 700 ? 4 : 8); }); this.at(0.19, () => this.v.delete(e.id)); if (e.k === CRACKER) { A.sfx('cracker'); fx.confetti(x, y, cell, 20); } }
            if (e.cause !== 'match') { if (this.t - (this.lastPop || 0) > 0.026) { this.lastPop = this.t; A.sfx('pop', { n: this.popN = (this.popN || 0) + 1 }); } } else this.popN = 0;
            this.embers += e.cause === 'match' ? 0.42 : 0.3; if (this.embers >= 1) { this.embers--; this.toTown(x, y, 1); } break;
          }
          case 'ice': this.ice[e.i] = e.left; fx.shards(x, y, cell, e.left ? 5 : 8); A.sfx('ice'); if (this.goals0.ice) this.setGoal('ice', this.shown.ice - 1); this.grow(x, y); break;
          case 'block': { const k = this.blk[e.i]; if (e.bt === 'drift') { fx.clumps(x, y, cell, 9); A.sfx('dig'); if (this.goals0.drift) this.setGoal('drift', this.shown.drift - 1); } else { fx.shards(x, y, cell, 11); fx.puff(x, y, cell, [0.6, 0.9, 1], 3, 0.5); A.sfx('ice'); if (this.goals0.frost != null) this.setGoal('frost', this.shown.frost - 1); } if (k) { k.hp = e.left; k.sh = 1; if (e.left <= 0) this.blk[e.i] = null; } this.grow(x, y); break; }
          case 'lock': { const v = this.v.get(e.id); if (v) { v.lk = e.left; v.sq = 1; } fx.shards(x, y, cell, 9); A.sfx('ice'); if (this.goals0.lock) this.setGoal('lock', this.shown.lock - 1); this.grow(x, y); break; }
          case 'lamp': { const k = this.blk[e.i]; if (k) { k.hp = e.hp; k.sh = 1; if (e.hp > 0) { A.sfx('lamp', { n: e.hp }); fx.ring(x, y, 4, cell * 0.8, 0.4, [1, 0.75, 0.35], 0.6); } } break; }
          case 'score': this.addScore(e.n); if (e.n >= 60) this.fxNumber(e.n, x, y); break;
          case 'convert': { const v = this.v.get(e.id); if (v) { v.s = e.s; v.fl = 1; v.sc = 1.35; this.tween(v, { sc: 1 }, 0.22, 'back'); } A.sfx('pop', { n: this.popN = (this.popN || 0) + 1 }); break; }
          case 'fire': this.fire(e, x, y, W, H); break;
        }
      };
      if (e.t <= 0) go(); else at(e.t, go);
    }
    for (const c of s.creates) { const T = (c.t + (c.cracker ? 90 : 160)) / 1000; tail = Math.max(tail, 0.36); this.at(T, () => { const v = this.mk(c.piece, { x: c.i % W, y: (c.i / W) | 0, i: c.i, sc: 0.2, fl: 1 }), [x, y] = this.pc(c.i); this.v.set(c.piece.id, v); this.tween(v, { sc: 1 }, 0.4, 'elastic'); fx.ring(x, y, 6, cell * 1.25, 0.42, [1, 0.78, 0.38], 0.9); for (let k = 0; k < 7; k++) fx.ember(x, y, cell / 34, 1); this.slow = 0.05; }); }
    if (s.cascade >= 3 && !this.fast) { const w = ['toasty', 'glowing', 'blazing', 'radiant', 'rekindled'][Math.min(4, s.cascade - 3)]; if (!this.said || s.cascade > this.said) { this.said = s.cascade; const k = Math.min((this.app.W * 0.8) / S['t:' + w].w, cell / 74) * (this.land ? 1 : 1); fx.word(S['t:' + w], this.px(W / 2 - 0.5), this.py(H * 0.36), k, 1.15, { rot: (R() - 0.5) * 0.12 }); A.sfx('cheer', { n: s.cascade }); this.bird.cheer(); } } else if (s.cascade < 3) this.said = 0;
    await this.wait(s.dur / 1000 + tail);
  }
  fxNumber(n, x, y) { if (this.fx.texts.length < 14) this.fx.number(n, x, y, (this.cell / 58) * Math.min(1.7, 0.72 + n / 900)); }

  fire(e, x, y, W, H) {
    const { fx, cell } = this, A = this.app.audio, C = cell, spd = C / 0.034, dart = (dx, dy, big = 1) => { const n = dx ? (dx > 0 ? W - 1 - (e.i % W) : e.i % W) : dy > 0 ? H - 1 - ((e.i / W) | 0) : (e.i / W) | 0; this.darts.push({ x0: x, y0: y, x, y, dx, dy, end: (n + 1.6) * C, d: 0, spd, big, t: 0, seed: R() }); };
    const kind = e.kind, row = (b) => { dart(1, 0, b); dart(-1, 0, b); }, cl2 = (b) => { dart(0, 1, b); dart(0, -1, b); };
    if (kind === 'row') { row(1); A.sfx('feather'); this.punch(0.22); } else if (kind === 'col') { cl2(1); A.sfx('feather'); this.punch(0.22); } else if (kind === 'cross') { row(1.25); cl2(1.25); A.sfx('feather'); this.punch(0.5); } else if (kind === 'cross3') { row(2.3); cl2(2.3); A.sfx('feather'); A.sfx('burst'); this.punch(0.9); this.ball(x, y, C * 2.4, 0.6); }
    else if (kind === 'burst' || kind === 'big-burst') { const big = kind === 'burst' ? 1 : 1.9; this.ball(x, y, C * 2.55 * big, 0.5 * (big > 1 ? 1.25 : 1)); fx.ring(x, y, C * 0.4, C * 3.1 * big, 0.5, [1, 0.72, 0.32], 0.9); for (let i = 0; i < 16 * big; i++) { const a = R() * 6.28, v = C * (3 + R() * 7) * big; fx.add({ s: 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - C, ay: C * 7, life: 0.4 + R() * 0.5, size: 0.24 * (C / 50), end: 0, c: i % 3 ? [1, 0.55, 0.18] : [1, 0.9, 0.6], drag: 3, trail: 1 }); } A.sfx('burst', { big }); this.punch(0.42 * big); this.slow = Math.max(this.slow || 0, 0.035 * big); }
    else if (kind.startsWith('flame')) { A.sfx('flame', { n: e.targets.length }); this.dimT = 1; this.glyph = { x, y, t: 0, life: 0.55 + e.targets.length * 0.045 }; for (const g of e.targets) { const [tx, ty] = this.pc(g.i); fx.send(x, y, tx, ty, { life: Math.max(0.12, (g.t - e.t) / 1000), size: C / 40, c: e.c >= 0 ? HUES[e.c].map((v) => 0.45 * v + 0.55 * [1, 0.7, 0.3][0]) : [1, 0.7, 0.3], bend: (R() - 0.5) * 1.6 }); } this.at(this.glyph.life + 0.2, () => { this.dimT = 0; }); }
    else if (kind === 'all') { A.sfx('all'); this.dimT = 1; this.sweepBird(); this.at(1.5, () => { this.dimT = 0; }); this.punch(1.2); }
    else if (kind === 'lamp') { A.sfx('lampgo'); fx.ring(x, y, 8, C * 2.2, 0.6, [1, 0.75, 0.35], 0.9); for (const g of e.targets) { const [tx, ty] = this.pc(g.i); fx.send(x, y - C * 0.1, tx, ty, { life: Math.max(0.2, (g.t - e.t) / 1000), size: C / 34, c: [1, 0.75, 0.35], bend: (R() - 0.5) * 1.8 }); } const k = this.blk[e.i]; if (k) { k.flash = 1; } }
  }
  ball(x, y, r, life) { this.balls.push({ x, y, r, life, t: 0, seed: R() }); }
  sweepBird() { const b = new Phoenix(this.S, this.fx); b.g = 1; b.pose = 'fly'; b.burn = 1; b.s = (this.cell * this.board.W) / 330; b.flapRate = 9; this.sweep = { b, t: 0, life: 1.45 }; }
  punch(a) { if (!this.app.calm) this.shake = Math.min(1.6, this.shake + a); }

  // light flows up to the street
  toTown(x, y, n) { for (let k = 0; k < n; k++) { const l = this.pickLight(); let tx, ty; if (l) [tx, ty] = this.lightPos(l); else { tx = this.cx + (R() - 0.5) * this.app.W * 0.6; ty = this.gy - 30 - R() * 90 * this.ks; } tx = cl(tx, 14, this.app.W - 14); this.fx.send(x, y, tx, ty, { delay: k * 0.06, size: 1.05, c: [1, 0.6, 0.22], done: () => this.arrive(l, tx, ty) }); } }
  grow() { this.warmT = this.estimate(); }
  estimate() { let s = 0, m = 0; for (const k in this.goals0) { m++; s += this.goals0[k] ? 1 - this.shown[k] / this.goals0[k] : 1; } return cl(s / m); }
  pickLight() { this.warmT = Math.max(this.warmT, this.estimate()); const n = Math.floor(this.warmT * (this.lights.length - 1) + 0.6); for (let i = 0; i < n; i++) if (!this.lights[i].asked) { this.lights[i].asked = true; return this.lights[i]; } return null; }
  arrive(l, x, y) { this.app.audio.sfx('ember', { lit: !!l }); if (l) { l.v = 2; this.fx.add({ s: 'glow', x, y, vx: 0, vy: 0, life: 0.45, size: 0.3, end: 1.3 * this.ks, c: [1, 0.66, 0.28] }); } else this.fx.add({ s: 'spark', x, y, vx: 0, vy: 0, life: 0.4, size: 0.5, end: 0, c: [1, 0.8, 0.5], rot: 0.4 }); for (let i = 0; i < 3; i++) this.fx.ember(x, y, 0.7); }
  askLights(delay = 0) { for (let g = 0; g < 80; g++) { const l = this.pickLight(); if (!l) break; const [x, y] = this.lightPos(l); this.at(delay + g * 0.05, () => this.arrive(l, x, y)); } }

  // ── endings ───────────────────────────────────────────────────────────────
  async win() {
    this.over = true; const { app, fx } = this, A = app.audio, W = app.W; this.warmT = 1; this.askLights(0.05); A.sfx('win'); A.duck?.(0.5, 2); this.bird.cheer(1.5);
    this.dimT = 0; this.relitWord(); this.showOff(0.4); this.lampT = 1;
    await this.wait(1.35); if (this.dead) return; this.fast = true; const n = this.board.movesLeft;
    if (n > 0) {
      const arm = this.board.finaleArm(), gap = cl(1.9 / n, 0.055, 0.15), r = this.mv?.parentNode.getBoundingClientRect(), mx = r ? r.left + r.width / 2 : W * 0.85, my = r ? r.top + r.height / 2 : 60;
      arm.list.forEach((m, j) => this.at(j * gap, () => { if (this.dead) return; this.setMoves(n - j - 1); A.sfx('rocket', { n: j }); this.addScore(arm.n); this.shell(j); if (m.i < 0) return; const [x, y] = this.pc(m.i); fx.send(mx, my, x, y, { life: 0.42, size: 1.5, bend: 0.5 * (j % 2 ? 1 : -1), done: () => { const v = this.v.get(m.id); if (v) { v.s = m.s; v.fl = 1; v.sc = 1.4; this.tween(v, { sc: 1 }, 0.25, 'back'); } fx.ring(x, y, 4, this.cell, 0.35, [1, 0.8, 0.4]); A.sfx('pop', { n: j }); } }); }));
      await this.wait(n * gap + 0.62);
    }
    for (let g = 0; g < 30 && !this.dead; g++) { const steps = this.board.finaleBoom(); if (!steps) break; this.shell(g); await this.run(steps); this.sync(); }
    if (this.dead) return; this.fast = false; this.rate = 1; this.score = this.board.score; for (let j = 0; j < 5; j++) this.at(j * 0.16, () => this.shell(j));
    await this.wait(0.7); if (this.dead) return; this.done();
  }
  relitWord() { const { S, app } = this, W = app.W, w = S['t:relit'].w, k = Math.min((W * 0.86) / w, 0.8); this.fx.word(S['t:relit'], this.land ? this.bx / 2 : W / 2, this.land ? app.H * 0.4 : (this.hudB + this.gy) / 2 + 8, this.land ? Math.min(k, (this.bx * 0.86) / w) : k, 1.9, { vy: -8 }); }
  shell(j) { const top = this.app.safeT + (this.land ? 40 : 110), x = this.land ? this.bx * (0.12 + R() * 0.8) : this.app.W * (0.1 + R() * 0.8), y = mix(top, this.gy - 60 * this.ks, R() * 0.6), c = HUES[(j * 2 + ((R() * 2) | 0)) % 6]; const y0 = this.gy - 20; this.fx.send(x + (R() - 0.5) * 40, y0, x, y, { life: 0.36, size: 0.9, bend: 0.05, c: [1, 0.85, 0.6], done: () => { this.fx.firework(x, y, 150 * Math.max(0.8, this.ks), c, 0.75 + R() * 0.5); this.app.audio.sfx('firework'); } }); }
  showOff(delay) { // the phoenix takes a turn over the street it helped to light
    const b = this.bird, k = b.s; this.at(delay, () => { if (this.dead) return; this.flight = { t: 0, life: 2.3 }; b.pose = 'fly'; b.flapRate = 10; b.burn = 0.35 + 0.3 * b.g; for (let i = 0; i < 14; i++) this.fx.ember(b.x + (R() - 0.5) * 40 * k, b.y - R() * 60 * k, 1.2, 1); });
  }
  done() {
    const { app } = this, ui = app.ui, stars = this.board.stars(), sc = this.board.score, best0 = app.save.d.best[this.id] || 0, first = !app.save.done(this.id); app.save.result(this.id, stars, sc); if (app.preview) return;
    if (this.id === 30) { app.go('finale', { first }); return; }
    const n = h('div', { class: 'scoreline' }, '0'); const S = ui.stars(stars, 'huge');
    const c = ui.card([h('p', { class: 'sub' }, first ? 'Street relit' : 'Glowing again'), h('h2', {}, this.L.name), S, n, h('div', { class: 'row' }, ui.btn('Again', () => { c.close(); this.again(); this.flight = null; this.bird.pose = 'perch'; this.bird.burn = 0; this.layout(); }, 'soft'), ui.btn(this.id < 30 ? 'Onward' : 'Village', () => app.go('map', { from: first ? this.id : 0, at: Math.min(30, this.id + 1) }), 'main')), this.id === 1 && first ? h('button', { class: 'link', type: 'button', onclick: () => { app.audio.sfx('tap'); app.go('free'); } }, 'Or skip the story: free play') : null], { label: 'Street relit' });
    [...S.children].forEach((e, i) => setTimeout(() => { e.classList.add('show'); if (i < stars) app.audio.sfx('star', { n: i }); }, 320 + i * 330));
    const t0 = performance.now(), tick = () => { const u = Math.min(1, (performance.now() - t0) / 1100); n.firstChild.data = Math.round(sc * (1 - (1 - u) ** 3)).toLocaleString('en-US'); if (u < 1) requestAnimationFrame(tick); else if (sc > best0 && best0) n.append(h('small', {}, 'Your best here so far')); }; tick(); ui.say(`Street relit. ${stars} stars, ${sc} points.`);
  }
  lose() {
    const { app } = this, ui = app.ui; this.over = true; app.audio.sfx('rest'); const left = this.board.goalsLeft(), what = Object.keys(left).filter((k) => left[k] > 0).map((k) => (k === 'score' ? `${left[k].toLocaleString('en-US')} points` : `${left[k]} ${ONE[k][left[k] === 1 ? 0 : 1]}`)).join(' and '); const gift = !this.board.gifted;
    const c = ui.card([h('h2', {}, gift ? 'So close to warm' : 'The embers are resting'), h('p', {}, `Still to go: ${what}.`), gift ? h('div', { class: 'lesson' }, ui.icon('flame'), h('div', {}, h('b', {}, 'The phoenix shares its warmth'), h('span', {}, `Take ${RULES.giftMoves} more moves. It is a gift, so it never costs anything.`))) : h('p', {}, 'Nothing is lost. The street will be here whenever you are.'),
      h('div', { class: 'col' }, gift ? ui.btn(`Take ${RULES.giftMoves} moves`, () => { c.close(); this.gift(); }, 'main') : null, ui.btn('Start this street again', () => { c.close(); this.again(); }, gift ? 'soft' : 'main'), ui.btn('Back to the village', () => app.go('map', { at: this.id }), 'soft'))], { label: 'Out of moves' });
  }
  gift() { this.board.giveMoves(RULES.giftMoves); this.over = false; this.busy = false; this.bird.cheer(1.4); const r = this.mv.parentNode.getBoundingClientRect(); this.app.audio.sfx('gift'); for (let i = 0; i < RULES.giftMoves; i++) this.fx.send(this.bird.head?.x || this.bird.x, this.bird.head?.y || this.bird.y, r.left + r.width / 2, r.top + r.height / 2, { delay: i * 0.13, size: 1.4, done: () => this.setMoves(i + 1) }); }

  // ── frame ─────────────────────────────────────────────────────────────────
  update(dt0) {
    if (this.paused) dt0 = 0; const slow = (this.slow = Math.max(0, (this.slow || 0) - dt0)), dt = dt0 * (slow > 0 && !this.fast ? 0.18 : 1) * (this.fast ? Math.max(this.rate, 1.25) : this.busy ? 1 + 0.17 * cl((this.chain || 0) - 2, 0, 6) : 1); if (this.fast && this.rate > 1) this.rate = Math.max(1, this.rate - dt0 * 0.8);
    super.update(dt); this.fx.update(dt);
    if (this.falling) { const k = ticksAt(this.t - this.falling.t0); for (const v of this.falling.list) { const p = v.path; if (!p) continue; const e = p[p.length - 1]; if (k >= e[0]) { this.touchDown(v); continue; } let j = 0; while (j < p.length - 2 && p[j + 1][0] <= k) j++; const a = p[j], b = p[j + 1], u = cl((k - a[0]) / (b[0] - a[0])); v.x = mix(a[1], b[1], u); v.y = mix(a[2], b[2], u); } }
    for (const v of this.v.values()) { v.fl = Math.max(0, v.fl - dt * 5); v.sq = Math.max(0, v.sq - dt * 3.4); }
    for (const b of this.blk) if (b) { b.sh = Math.max(0, b.sh - dt * 4); if (b.flash) b.flash = Math.max(0, b.flash - dt * 1.4); }
    this.darts = this.darts.filter((d) => { d.t += dt; d.d += d.spd * dt; const m = Math.min(d.d, d.end); d.x = d.x0 + d.dx * m; d.y = d.y0 + d.dy * m; if (d.d < d.end) for (let k = 0; k < 2; k++) this.fx.ember(d.x, d.y + (R() - 0.5) * 14, this.cell / 40, 1); return d.d < d.end + d.spd * 0.26; });
    this.balls = this.balls.filter((b) => (b.t += dt) < b.life); if (this.glyph && (this.glyph.t += dt) > this.glyph.life) this.glyph = null;
    this.shake = Math.max(0, this.shake - dt * 3.6); this.dimBoard += ((this.dimT || 0) - this.dimBoard) * Math.min(1, dt * 9);
    for (const l of this.lights) if (l.v > 1) l.v = Math.max(1, l.v - dt * 1.6);
    const lit = this.lights.reduce((s, l) => s + (l.v > 0 ? 1 : 0), 0) / this.lights.length; this.warm += (Math.max(lit, this.lampT || 0) - this.warm) * Math.min(1, dt * 1.6); this.app.audio.warmth?.(this.air);
    this.scoreShown += (this.score - this.scoreShown) * Math.min(1, dt * 7); if (this.fill) { this.fill.style.transform = `scaleX(${cl(this.scoreShown / this.barTop)})`; const s = this.board.won() ? this.scoreShown : this.scoreShown, T = [this.goals0.score || this.barTop * 0.2, this.L.stars[0], this.L.stars[1]]; this.barStars.forEach((e, i) => { if (s >= T[i] - 1 && !e.dataset.on) { e.dataset.on = 1; e.classList.add('lit'); e.firstChild.firstChild.setAttribute('class', 'on'); } }); }
    if (this.sweep) { const s = this.sweep, b = s.b; s.t += dt; const u = s.t / s.life, bw = this.cell * this.board.W, bh = this.cell * this.board.H; b.x = this.bx + bw * (0.5 + 0.28 * Math.sin(u * 5)); b.y = this.by + bh * 1.5 - (bh * 2.6 + 300) * u; b.rot = 0.28 * Math.cos(u * 5); b.update(dt); if (u >= 1) this.sweep = null; }
    this.birdUpdate(dt); this.app.snow.update(dt, this.app.W, this.app.H, this.air);
    if (this.can && !this.busy) { this.idle += dt; if (this.idle > (this.teach ? 5.6 : RULES.hintAfterMs / 1000) && !this.hint) { const m = this.teach && this.board.isValid(...this.teach) ? this.teach : best(this.board, this.board.moves()); if (m) this.hint = { m, t: 0 }; } if (this.hint) this.hint.t += dt; }
    if (!this.busy && this.can && R() < dt * 1.5) { const a = [...this.v.values()], v = a[(R() * a.length) | 0]; if (v) this.fx.add({ s: 'spark', x: this.px(v.x) + (R() - 0.6) * this.cell * 0.4, y: this.py(v.y) - R() * this.cell * 0.25, vx: 0, vy: 0, life: 0.55, size: 0.05, end: 0.5 * (this.cell / 50), c: [1, 0.95, 0.82], rot: R(), fade: 1 }); }
  }
  birdUpdate(dt) {
    const b = this.bird; if (this.flight) { const f = this.flight; f.t += dt; const u = Math.min(1, f.t / f.life), W = this.app.W, span = this.land ? this.bx * 0.36 : W * 0.33, cx = this.land ? this.bx * 0.5 : W * 0.5, cy = this.gy - 150 * this.ks, a = Math.PI * 0.75 + u * Math.PI * 2.0, tx = cx + Math.cos(a) * span, ty = cy + Math.sin(a) * 52 * this.ks, k = Math.min(1, u * 5) * Math.min(1, (1 - u) * 5), x = mix(this.birdX, tx, k), y = mix(this.birdY - 40 * b.s, ty, k), dx = x - b.x, dy = y - b.y; if (dt > 0 && Math.hypot(dx, dy) > 0.2) { const want = Math.atan2(dy, dx) + Math.PI / 2; let d = want - b.rot; d = Math.atan2(Math.sin(d), Math.cos(d)); b.rot += d * Math.min(1, dt * 7); } b.x = x; b.y = y; if (u >= 1) { this.flight = null; b.pose = 'perch'; b.burn = 0; b.rot = 0; b.x = this.birdX; b.y = this.birdY; b.dir = 1; for (let i = 0; i < 8; i++) this.fx.ember(b.x, b.y - 30 * b.s, 1.1, 1); } }
    b.update(dt);
  }

  // Where the scenery has scrolled to: far hill, near hill, stars. Free play walks these along.
  get scroll() { return this.sc || (this.sc = { far: this.id, near: this.id * 2, sky: this.id }); }
  get air() { return this.warm; } // warmth of the sky, the snow and the hills
  drawStreet(gl) {
    const { app } = this, w = this.air, k = this.ks, W = app.world, G = this.gy, { far: f, near: n, sky } = this.scroll; gl.sky.warmth = w; gl.sky.aurora = 0.10 + w * 0.25; gl.sky.stars = 0.65 + w * 0.35; gl.sky.moon = [this.land ? 0.14 : 0.84, (app.safeT + (this.land ? app.H * 0.17 : 138)) / app.H, 0.034 * Math.min(1.4, 900 / app.H), 0.9]; gl.sky.pan = [sky * 0.37, sky * 0.11]; gl.post.frost = (1 - w) * 0.8; gl.post.vignette = mix(0.75, 0.42, w); gl.drawSky();
    const far = (x) => G - 66 * k + Math.sin(x * 0.011 + f) * 12 * k; W.hill(gl, far, -20, app.W + 20, G + 40, w * 0.7, 0.55, 14, 0.7); this.sets((st, cx, a) => this.drawBack(gl, st, cx, a));
    const near = (x) => G - 5 * k + Math.sin(x * 0.017 + n) * 4 * k; W.hill(gl, near, -20, app.W + 20, app.H + 20, w, 0, 18, 1); this.sets((st, cx, a) => this.drawFront(gl, st, cx, a));
    W.glints(gl, this.glints.map(([x, y]) => [x * app.W, G + 4 + y * (app.H - G)]), this.t, w, 1.1);
  }
  sets(f) { f(this, this.cx, 1); }
  drawBack(gl, st, cx, a) {
    const { app } = this, w = st.warm, t = this.t, k = this.ks, W = app.world, G = this.gy;
    for (const b of st.back) { const x = cx + b.x * k, y = G - (58 - b.y) * k + Math.sin(x * 0.011 + this.scroll.far) * 12 * k; if (x < -120 || x > app.W + 120) continue; if (b.fir) W.fir(gl, 0, x, y, b.s * k * 1.1, w * 0.6, a, 0.5); else W.building(gl, b.n, x, y, b.s * k, w * 0.6, t, (i) => cl(w * 1.6 - i * 0.12) * 0.85, { flip: b.flip, haze: 0.55, noSmoke: true, a }); }
  }
  drawFront(gl, st, cx, a) {
    const { app } = this, w = st.warm, t = this.t, k = this.ks, W = app.world, G = this.gy, X = (x) => cx + x * k;
    for (const f of st.firs) { const x = X(f.x); if (x > -80 && x < app.W + 80) W.fir(gl, f.i, x, G + 3 * k, f.s * k, w, a); }
    for (let i = st.bld.length - 1; i >= 0; i--) { const b = st.bld[i], x = X(b.x); if (x < -170 * k || x > app.W + 170 * k) continue; const L = st.lights.filter((l) => l.b === i), on = (j) => { const l = L.find((q) => q.i === j); return l ? l.v : 0; }; const lit = L.reduce((s, l) => s + Math.min(1, l.v), 0) / Math.max(1, L.length); W.building(gl, b.n, x, G + 6 * k, b.s * k, mix(lit * 0.75, 1, w * w * (lit > 0.5 ? 1 : lit)), t, on, { flip: b.flip, amb: mix(0.12, 1, w), star: b.n === 'great' ? cl(w * 6 - 5) : 0, a }); }
    st.posts.forEach((p, i) => { const x = X(p.x); if (x > -30 && x < app.W + 30) W.lamp(gl, x, G + 22 * k, 0.8 * k * (0.4 + 0.6 * a), cl(w * 3.2 - i * 0.5) * a, t); });
  }
  drawPiece(gl, v) {
    const { S, cell } = this, b = this.board, u = cell / 100; let x = this.px(v.x + v.ox), y = this.py(v.y + v.oy), a = v.a; if (a <= 0.01) return;
    const c = Math.round(v.x), top = this.topRow(c); if (v.y < top) a *= cl(1 - (top - v.y) * 1.5);  if (a <= 0.01) return;
    let sc = v.sc, sx = 1, sy = 1; const i = v.i, t = this.t; if (v.sq > 0 && !v.path) { const q = Math.sin(v.sq * 9.5) * v.sq * 0.13; sy = 1 - q; sx = 1 + q; y += q * cell * 0.38; } if (v.path && v.fell > 0) { sy = 1.05; sx = 0.96; }
    if (this.sel === i || (this.drag && this.drag.i === i && b.canSwap(i))) { sc *= 1.1 + 0.03 * Math.sin(t * 7); gl.spr(S.glow, x, y, u * 1.35, u * 1.35, 0, col(1, 0.75, 0.4, 0.8, 1)); }
    const hue = v.c >= 0 ? HUES[v.c] : [1, 0.66, 0.3], bob = v.k === GEM && !v.lk ? Math.sin(t * 1.7 + v.ph) * 0.012 : 0; sx *= sc * (1 + bob); sy *= sc * (1 - bob);
    if (v.k === PRESENT) { gl.spr(S.glow, x, y, u * 1.05 * sc, u * 1.05 * sc, 0, col(1, 0.74, 0.36, (0.34 + 0.1 * Math.sin(t * 2.6 + v.ph)) * a, 1)); gl.spr(S['gift' + v.var], x, y, u * 0.94 * sx, u * 0.94 * sy, v.rot, col(1, 1, 1, a), GL.fx(v.fl * 0.8)); return; }
    if (v.k === CRACKER) { gl.spr(S.glow, x, y, u * 0.95 * sc, u * 0.95 * sc, 0, col(1, 0.6, 0.35, 0.3 * a, 1)); gl.spr(S.cracker, x, y, u * 0.95 * sx, u * 0.95 * sy, v.rot + Math.sin(t * 2.3 + v.ph) * 0.05, col(1, 1, 1, a), GL.fx(v.fl * 0.8)); return; }
    gl.spr(S.glow, x, y, u * 1.02 * sc, u * 1.02 * sc, 0, col(hue[0], hue[1], hue[2], (v.lk ? 0.12 : 0.26 + 0.05 * Math.sin(t * 1.3 + v.ph)) * a, 1));
    if (v.s === FLAME) { const z = 1 + 0.05 * Math.sin(t * 4 + v.ph); gl.flame(x, y + cell * 0.46, cell * 1.02 * sc, cell * 1.18 * sc, v.ph * 0.13, 0.75 * a, 0.3); gl.spr(S.glow, x, y, u * 1.5 * z * sc, u * 1.5 * z * sc, 0, col(1, 0.6, 0.22, 0.55 * a, 1)); gl.spr(S.flame, x, y - cell * 0.02, u * 0.92 * sx * z, u * 0.92 * sy * z, v.rot + Math.sin(t * 2 + v.ph) * 0.06, col(1, 1, 1, a), GL.fx(v.fl * 0.8)); for (let k = 0; k < 6; k++) { const q = t * 1.9 + v.ph + (k * Math.PI) / 3, H = HUES[k]; gl.spr(S.dot, x + Math.cos(q) * cell * 0.45, y + Math.sin(q) * cell * 0.40, u * 0.24, u * 0.24, 0, col(H[0], H[1], H[2], a, 0.7)); } return; }
    if (v.s === BURST) { gl.spr(S.glow, x, y, u * 1.4 * sc, u * 1.4 * sc, 0, col(1, 0.5, 0.15, (0.5 + 0.16 * Math.sin(t * 5 + v.ph)) * a, 1)); gl.spr(S.burst, x, y, u * 0.87 * sc, u * 0.87 * sc, t * 0.75 + v.ph, col(1, 1, 1, a)); }
    const small = v.s === BURST ? 0.74 : v.s ? 0.84 : 0.90; gl.spr(S['g' + v.c], x, y, u * small * sx, u * small * sy, v.rot, col(1, 1, 1, a), GL.fx(v.fl * 0.85));
    if (v.c === 3 && !v.lk) { const f = 0.5 + 0.2 * Math.sin(t * 9 + v.ph) + 0.1 * Math.sin(t * 17 + v.ph); gl.spr(S.glow, x, y - u * small * 28 * sy, u * 0.46, u * 0.5, 0, col(1, 0.65, 0.25, f * a, 1)); }
    if (v.s === ROW || v.s === COL) { const r = v.s === ROW ? 0 : -Math.PI / 2, w = Math.sin(t * 3 + v.ph), ox = v.s === ROW ? w * 2.4 * u : 0, oy = v.s === COL ? w * 2.4 * u : 0; gl.spr(S.beam, x, y, u * 0.62 * sc, u * 0.9 * sc, r, col(1, 0.62, 0.22, (0.75 + 0.2 * w) * a, 1)); gl.spr(S.feather, x + ox, y + oy, u * 0.86 * sc, u * 0.95 * sc, r + w * 0.03, col(1, 1, 1, a), GL.fx(v.fl * 0.8)); const p = (t * 0.9 + v.ph) % 1; gl.spr(S.spark, x + (v.s === ROW ? (p - 0.5) * cell * 0.86 : 0), y + (v.s === COL ? (0.5 - p) * cell * 0.86 : 0), u * 0.5 * Math.sin(p * 3.14), u * 0.5 * Math.sin(p * 3.14), 0, col(1, 0.94, 0.7, a, 1)); }
    if (v.lk) gl.spr(S['shell' + Math.min(2, v.lk)], x, y, u * 0.97 * sx, u * 0.97 * sy, 0, col(1, 1, 1, a), GL.fx(v.fl));
  }
  topRow(c) { const T = this.tops || (this.tops = {}); if (T[c] == null) { const b = this.board; let r = 0; while (r < b.H && !b.open[r * b.W + c]) r++; T[c] = r; } return T[c]; }

  draw(gl) {
    const { app, S, cell } = this, b = this.board, t = this.t, D = app.dpr, sh = this.shake * this.shake * 7; if (sh > 0.01) gl.camera(D, Math.sin(t * 71) * sh * D, Math.cos(t * 83) * sh * D);
    this.drawStreet(gl); app.snow.draw(gl, S, app.W, app.H, this.air, 0.85, 1); if (!this.flight) this.bird.draw(gl);
    gl.spr(this.boardTex, this.bx - this.pad, this.by - this.pad);
    // the board catches a little of the firelight
    gl.spr(S.glow, this.birdX + 20, this.by + 6, 3.2, 1.5, 0, col(1, 0.55, 0.2, 0.05 + 0.06 * this.bird.g, 1));
    const u = cell / 100;
    for (let i = 0; i < b.n; i++) { if (!this.ice[i]) continue; const [x, y] = this.pc(i); gl.spr(S['ice' + this.ice[i]], x, y, u * 0.98, u * 0.98, 0, 0xffffffff); }
    if (b.exit.some(Boolean)) for (let i = 0; i < b.n; i++) if (b.exit[i]) { const [x, y] = this.pc(i), q = 0.5 + 0.5 * Math.sin(t * 2.6 + i); gl.spr(S.glow, x, y + cell * 0.5, u * 1.1, u * 0.7, 0, col(1, 0.66, 0.25, 0.32 + 0.22 * q, 1)); }
    if (b.train.length) this.drawTrain(gl);
    const hi = this.hint, list = [...this.v.values()]; if (hi) { const e = Math.max(0, Math.sin(hi.t * 3.6)) ** 2 * 0.13, W = b.W, dx = (hi.m[1] % W) - (hi.m[0] % W), dy = ((hi.m[1] / W) | 0) - ((hi.m[0] / W) | 0); hi.m.forEach((i, k) => { const v = this.viewAt(i); if (!v) return; v.ox = dx * e * (k ? -1 : 1); v.oy = dy * e * (k ? -1 : 1); const [x, y] = this.pc(i); gl.spr(S.glow, x, y, u * 1.5, u * 1.5, 0, col(1, 0.8, 0.45, 0.35 + e * 3, 1)); }); this.hinted = hi.m; } else if (this.hinted) { for (const i of this.hinted) { const v = this.viewAt(i); if (v && !this.busy) v.ox = v.oy = 0; } this.hinted = null; }
    if (this.drag && !this.busy) { const d = this.drag, v = this.viewAt(d.i); if (v && b.canSwap(d.i)) { const W = b.W, dx = cl(d.dx / cell, -0.5, 0.5), dy = cl(d.dy / cell, -0.5, 0.5); v.ox = dx; v.oy = dy; for (const n of list) if (n !== v && n.back) { n.ox = n.oy = 0; n.back = false; } const j = d.i + (dx ? Math.sign(dx) : 0) + (dy ? Math.sign(dy) * W : 0), n = j !== d.i && b.adjacent(d.i, j) ? this.viewAt(j) : null; if (n && b.canSwap(j)) { n.ox = -dx * 0.7; n.oy = -dy * 0.7; n.back = true; } } } else if (!this.busy) for (const n of list) if (n.back) { n.ox = n.oy = 0; n.back = false; }
    for (const v of list) if (!v.top) this.drawPiece(gl, v);
    for (let i = 0; i < b.n; i++) { const k = this.blk[i]; if (!k) continue; const [x, y] = this.pc(i), q = k.sc, j = k.sh ? Math.sin(k.sh * 20) * k.sh * 0.07 : 0; if (k.t === 'drift') gl.spr(S['drift' + cl(k.hp, 1, 3)], x + j * cell * 0.5, y + cell * 0.0, u * 0.98 * q * (1 + j), u * 0.98 * q * (1 - j), 0, 0xffffffff, GL.fx(k.sh * 0.25)); else if (k.t === 'frost') { gl.spr(S.glow, x, y, u * 1.2 * q, u * 1.2 * q, 0, col(0.35, 0.8, 1, 0.3 + 0.12 * Math.sin(t * 1.8 + i), 1)); gl.spr(S.frost, x, y, u * 0.98 * q, u * 0.98 * q, j * 0.4, 0xffffffff, GL.fx(k.sh * 0.3)); } else { const on = k.lit || k.flash > 0 || k.hp >= RULES.lampCharge, fl = k.flash || 0; gl.spr(S[on ? 'lamp1' : 'lamp0'], x, y, u * 0.98 * (1 + j), u * 0.98 * (1 - j), 0, 0xffffffff, GL.fx(fl * 0.5)); if (on) { k.lit = true; gl.spr(S.glow, x, y, u * (1.3 + fl), u * (1.3 + fl), 0, col(1, 0.68, 0.28, 0.42 + fl * 0.5, 1)); } for (let p = 0; p < RULES.lampCharge; p++) { const X = x + (p - (RULES.lampCharge - 1) / 2) * cell * 0.2, Y = y + cell * 0.39, f = p < k.hp; gl.spr(S.dot, X, Y, u * 0.36, u * 0.36, 0, f ? col(1, 0.78, 0.35, 1, 0.3) : col(0.08, 0.1, 0.26, 0.95)); if (f) gl.spr(S.glow, X, Y, u * 0.4, u * 0.4, 0, col(1, 0.6, 0.2, 0.8, 1)); } } }
    if (this.dimBoard > 0.01) gl.spr(S.white, app.W / 2, app.H / 2, app.W / 8 + 4, app.H / 8 + 4, 0, col(0.04, 0.03, 0.14, this.dimBoard * 0.42));
    for (const v of list) if (v.top || (this.dimBoard > 0.05 && v.fl > 0.05)) this.drawPiece(gl, v);
    if (this.sel >= 0 || this.cursor >= 0) { const i = this.sel >= 0 ? this.sel : this.cursor, [x, y] = this.pc(i), p = 1 + 0.04 * Math.sin(t * 6); gl.spr(S.ring, x, y, (cell * 0.56 * p) / 115, (cell * 0.56 * p) / 115, 0, col(1, 0.88, 0.55, this.sel >= 0 ? 0.95 : 0.6, 0.6)); }
    for (const d of this.darts) { const over = Math.max(0, (d.d - d.end) / (d.spd * 0.26)), w = cell * 0.36 * d.big * (1 - over * 0.8), a = 1 - over; if (Math.hypot(d.x - d.x0, d.y - d.y0) < 2) continue; const pts = []; for (let i = 0; i < 9; i++) { const v = i / 8; pts.push({ x: mix(d.x, d.x0, v), y: mix(d.y, d.y0, v), w: w * (0.65 + 0.35 * Math.sin(v * 3.1 + 0.6)) }); } gl.strip(null, pts, col(1, 0.92, 0.85, a * 0.82, 0.55), GL.fx(d.seed, 0.05, 0.5), true); if (over === 0) { const r = Math.atan2(d.dy, d.dx) + Math.PI; gl.spr(S.glow, d.x, d.y, u * 1.6 * d.big, u * 1.6 * d.big, 0, col(1, 0.62, 0.25, 0.9, 1)); gl.spr(S.feather, d.x, d.y, u * 1.15 * Math.sqrt(d.big), u * 1.25 * Math.sqrt(d.big), r, 0xffffffff); } }
    const many = this.balls.length > 1 ? 0.62 : 1; for (const o of this.balls) { const v = o.t / o.life, e = 1 - (1 - v) ** 3; gl.fireball(o.x, o.y, o.r * (0.35 + 0.75 * e), o.seed, (1 - v) ** 0.7 * 0.86 * many, 0, [1, 0.68, 0.42]); gl.spr(S.glow, o.x, o.y, (o.r / 52) * (0.5 + e), (o.r / 52) * (0.5 + e), 0, col(1, 0.44, 0.1, 0.24 * (1 - v) * many, 1)); }
    if (this.glyph) { const q = this.glyph, v = q.t / q.life, z = (cell / 100) * (1.2 + 1.1 * Math.sin(Math.min(1, v * 1.4) * 1.57)), a = v > 0.8 ? (1 - v) / 0.2 : 1; gl.fireball(q.x, q.y, cell * 1.3, 0.3, a * 0.8, 0.3); gl.spr(S.flame, q.x, q.y, z, z, Math.sin(t * 9) * 0.05, col(1, 1, 1, a), GL.fx(0.25)); }
    this.fx.draw(gl); if (this.sweep) this.sweep.b.draw(gl); if (this.flight) this.bird.draw(gl); this.fx.drawText(gl, S);
  }
  drawTrain(gl) { // a tiny engine runs the line, one stop per move
    const b = this.board, T = b.train, n = T.length, S = this.S, u = this.cell / 100; this.trainPuff = Math.max(0, (this.trainPuff || 0) - 0.03); const loop = b.adjacent(T[0], T[n - 1]);
    for (let k = 0; k < n; k++) { const a = T[k], c = T[(k + 1) % n]; if (!loop && k === n - 1) continue; const [x0, y0] = this.pc(a), [x1, y1] = this.pc(c), q = (this.t * 0.55 + k * 0.0) % 1, X = mix(x0, x1, 0.5), Y = mix(y0, y1, 0.5), r = Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2, a2 = 0.30 + 0.5 * Math.max(0, Math.sin((q - k / n) * 6.283)) ** 2 + this.trainPuff * 0.4; gl.spr(S.arrow, X, Y, u * 0.55, u * 0.55, r, col(1, 0.85, 0.5, a2, 0.4)); }
  }
}

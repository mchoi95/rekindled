// Free play: the same fire and the same street, with nothing to finish. No goal, no move limit, no losing.
// Every match warms the street. When it is bright the phoenix flies on and leads you to another one,
// while the board stays exactly as you left it.
import { LEVELS, FREE_BOARD, FREE_ROUND } from '../core/levels.js';
import { FREE } from '../core/balance.js';
import { h, ICON } from '../ui/ui.js';
import { settings } from '../ui/settings.js';
import { Play, growth } from './play.js';
const mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), R = Math.random;
const streetFor = (lit) => FREE_ROUND[lit % FREE_ROUND.length], num = (n) => Math.round(n).toLocaleString('en-US');

export class Free extends Play {
  constructor(app, { seed } = {}) { super(app, { level: streetFor(app.save.d.free.lit), L: FREE_BOARD, seed }); }
  get kept() { return this.app.save.d.free; }
  start(seed) {
    const f = this.kept; this.base = f.score; this.from = f.score - f.warm; super.start(seed);
    this.score = this.scoreShown = f.score; this.warmT = 0; this.askLights(0.7); this.bird.g = this.size();
  }
  // the phoenix is as big as the story has made it, or as free play has, whichever is more
  size() { return growth(Math.max(this.app.save.cleared, Math.min(29, this.kept.lit * FREE.growth))); }

  // ── what is left out: goals, moves, winning and losing ─────────────────────
  setMoves() {}
  get filled() { return cl((this.score - this.from) / FREE.street); }
  estimate() { return this.moving ? 1 : this.filled; }
  pickLight() { return this.prev ? null : super.pickLight(); }
  keep() { const f = this.kept; f.score = this.base + this.board.score; f.warm = f.score - this.from; this.app.save.write(); }
  run(steps, carry) { this.keep(); return super.run(steps, carry); } // the rules already know what this turn is worth, so it is safe even if the page closes mid-chain
  reconcile() {
    this.keep(); const f = this.kept; this.score = f.score;
    if (!this.moving && f.warm >= FREE.street) { this.from += FREE.street; f.warm -= FREE.street; f.lit++; this.app.save.write(); this.relight(); }
    this.warmT = this.estimate(); this.askLights(0);
  }

  // ── the street is bright: a little celebration, then a walk to the next one. Play goes on throughout. ──
  async relight() {
    const { app } = this, A = app.audio, lit = this.kept.lit; this.moving = true; this.warmT = 1; this.lampT = 1; this.askLights(0.05); A.sfx('win'); A.duck?.(0.6, 1.6); this.bird.cheer(1.5); this.relitWord();
    this.count.data = String(lit); this.unitT.data = lit === 1 ? 'street' : 'streets'; this.bump(this.count.parentNode); app.ui.say(`Street relit. ${lit} so far.`);
    this.showOff(0.8); this.at(0.81, () => { if (this.flight) this.flight.life = 3.8; }); this.tween(this.bird, { g: this.size() }, 1.6, 'io', 0.5); for (let j = 0; j < 7; j++) this.at(0.25 + j * 0.2, () => this.shell(j));
    await this.wait(2.1); if (this.dead) return; await this.walk(); if (this.dead) return;
    this.moving = false; this.warmT = 0; this.lampT = 0; if (this.busy) { this.warmT = this.estimate(); this.askLights(0); } else this.reconcile(); // enough warmth for the next one already? then on we go
  }
  async walk() {
    const { app } = this, k = this.ks, id = streetFor(this.kept.lit), far = Math.max(this.cx, app.W - this.cx) / k + 770, { far: f, near: n, sky } = this.scroll, calm = app.calm, bird = this.bird;
    this.prev = { bld: this.bld, back: this.back, firs: this.firs, posts: this.posts, lights: this.lights, warm: this.warm, x: far }; this.step = 0; this.id = id; this.lampT = 0; this.warm = 0; this.buildStreet(); this.bird = bird;
    this.street.data = LEVELS[id - 1].name; app.audio.scene('play', LEVELS[id - 1].street, id); app.ui.say(`Next: ${LEVELS[id - 1].name}`);
    if (!calm) this.tween(this.sc, { far: f + far * k * 0.011, near: n + far * k * 0.017, sky: sky + 1 }, 2.9, 'io');
    await this.tween(this, { step: 1 }, calm ? 1.6 : 2.9, 'io'); this.prev = null;
  }
  get air() { return this.prev ? mix(this.prev.warm, this.warm, this.step) : this.warm; }
  sets(f) {
    const p = this.prev, u = this.step; if (!p) return f(this, this.cx, 1);
    if (this.app.calm) { f(p, this.cx, 1 - u); f(this, this.cx, u); return; } // calmer motion: one street fades into the next
    const d = p.x * this.ks; f(p, this.cx - d * u, 1); f(this, this.cx + d * (1 - u), 1);
  }

  update(dt) {
    super.update(dt); if (!this.gauge) return; const s = num(this.scoreShown), w = this.moving && !this.prev ? 1 : this.filled; if (s !== this.total.data) this.total.data = s;
    this.gaugeV = this.gaugeV == null ? w : this.gaugeV + (w - this.gaugeV) * Math.min(1, dt * 6); this.gauge.style.transform = `scaleX(${this.gaugeV.toFixed(4)})`;
  }

  // ── heads-up display and cards ────────────────────────────────────────────
  hud() {
    const { ui } = this.app, f = this.kept, text = (s) => document.createTextNode(s); this.hudEl?.remove(); this.chips = {}; this.fill = null;
    this.street = text(LEVELS[this.id - 1].name); this.total = text(num(f.score)); this.count = text(String(f.lit)); this.unitT = text(f.lit === 1 ? 'street' : 'streets'); this.gauge = h('i', {}); this.gaugeV = null;
    this.hudEl = h('div', { class: 'hud free' }, ui.round(ICON.pause(), 'Pause', () => this.pause()), h('div', { class: 'panel goal' }, h('div', { class: 'nm' }, this.street), h('div', { class: 'total', title: 'Points so far' }, this.total), h('div', { class: 'bar', role: 'img', 'aria-label': 'How warm this street is' }, this.gauge)), h('div', { class: 'panel moves', title: 'Streets lit in free play' }, h('b', {}, this.count), h('small', {}, this.unitT)));
    ui.layer.append(this.hudEl);
  }
  guide() { const { ui } = this.app; return h('div', { class: 'guide' }, [['feather', '4 in a row'], ['burst', 'L or T shape'], ['flame', '5 in a row']].map(([i, s]) => h('div', {}, ui.icon(i), s))); }
  intro() {
    const { app } = this, { ui, save } = app; if (save.d.seen.free) return; this.locked = true; const go = () => { save.d.seen.free = 1; save.write(); c.close(); this.locked = false; this.idle = 4; app.canvas.focus({ preventScroll: true }); };
    const c = ui.card([h('h2', {}, 'Free play'), h('p', {}, 'No goals and nothing to run out of. Swap two neighbors to line up three, and keep going for as long as you like.'), this.guide(), h('p', { class: 'fine' }, 'Bigger matches leave something fiery behind. Swap two of those together.'), h('div', { class: 'row' }, ui.btn('Play', go, 'main'))], { label: 'Free play', onclose: go });
  }
  pause() {
    if (this.paused || this.over || this.locked) return; this.paused = true; const { app } = this, { ui, save } = app, on = () => { c.close(); this.paused = false; };
    const c = ui.card([h('h2', {}, 'Resting by the fire'), h('p', { class: 'sub' }, 'Free play saves as you go'), this.guide(), settings(app), h('div', { class: 'col' }, ui.btn('Keep playing', on, 'main'), ui.btn('Title screen', () => app.go('title'), 'soft')),
      h('button', { class: 'link', type: 'button', onclick: () => { c.close(); const d = ui.card([h('h2', {}, 'Start from zero?'), h('p', {}, 'This clears your free play points and streets. The story keeps its stars.'), h('div', { class: 'col' }, ui.btn('Keep them', () => { d.close(); this.paused = false; }, 'main'), ui.btn('Start from zero', () => { save.freeReset(); app.go('free'); }, 'soft'))], { label: 'Start from zero', onclose: () => { d.close(); this.paused = false; } }); } }, 'Start from zero')], { label: 'Paused', onclose: on });
  }
}

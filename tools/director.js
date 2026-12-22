// Cuts the trailer from the real game, one frame at a time. film.mjs drives this.
import { DEDICATION } from '../src/dedication.js';
import { growth } from '../src/scenes/play.js';
const FPS = 30, rk = window.rk, cl = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), ease = (u) => u * u * (3 - 2 * u);
let seed = 1; const reseed = (n) => { seed = (n * 2654435761 + 97) >>> 0 || 1; }; window.rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const tickle = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });

// every sound the game asks for, with the time it asked
const log = []; let T = 0, mute = false; const note = (f, a) => { if (!mute) log.push([T, f, a]); };
rk.audio = { scene() {}, sfx: (n, o = {}) => note('sfx', [n, JSON.parse(JSON.stringify(o))]), warmth() {}, duck: (a, s) => note('duck', [a, s]), pause() {}, unlock() {}, setMusic() {}, setSound() {} };

const css = document.createElement('style'); css.textContent = `#ui .hud,#ui .tip{animation:none} #film{position:fixed;inset:0;pointer-events:none;text-align:center;font-family:var(--disp)} #film>*{position:absolute;left:0;right:0;opacity:0} #film .cap{font-weight:700;font-size:35px;line-height:1.2;color:#fff3d6;text-shadow:0 2px 16px rgba(10,6,44,.95),0 0 5px rgba(10,6,44,.95);padding:0 40px;text-wrap:balance} #film .band{padding:46px 40px 96px;background:linear-gradient(rgba(18,11,58,.94),rgba(18,11,58,.8) 52%,rgba(18,11,58,0))} #film .black{inset:0;background:#070a1c} #film .logo{justify-content:center;font-size:104px;animation:none} #film .logo span{animation:none} #film .to{font-weight:700;font-size:28px;color:#ffd98a;text-shadow:0 1px 10px rgba(8,8,40,.95)} #film .sm{font:700 20px var(--body);color:#ffeccb;text-shadow:0 1px 8px rgba(8,8,40,.95)}`; document.head.append(css);
const root = document.createElement('div'); root.id = 'film'; document.body.append(root); const el = (c, t, top) => { const e = document.createElement('div'); e.className = c; e.textContent = t || ''; e.style.top = top + 'px'; root.append(e); return e; };
const black = el('black', '', 0), logo = el('logo', '', 96); for (const c of 'Rekindled') { const s = document.createElement('span'); s.textContent = c; logo.append(s); } const to = el('to', 'For April, Shuai, Sameer & Chris', 236), when = el('sm', DEDICATION.when, 280);
const CAPS = []; const cap = (a, b, t, top, k = '') => CAPS.push({ a, b, e: el('cap ' + k, t, top) });

const set = (n) => { const s = rk.save.d; s.stars = {}; for (let i = 1; i <= n; i++) s.stars[i] = 1 + ((i * 7) % 3); };
const go = (name, args) => { document.querySelectorAll('.veil').forEach((v) => v.remove()); rk.go(name, args); document.querySelectorAll('.veil').forEach((v) => v.remove()); };
const hide = (sel) => document.querySelectorAll(sel).forEach((e) => { e.style.display = 'none'; });
const ff = async (sec, dt = 1 / 30) => { mute = true; for (let i = 0; i < sec / dt; i++) { rk.gl.time += dt; rk.scene.update(dt); await tickle(); } mute = false; };

// ── the cut ────────────────────────────────────────────────────────────────
const SHOTS = [];
const shot = (len, start, each) => { const at = SHOTS.length ? SHOTS.at(-1).at + SHOTS.at(-1).len : 0; SHOTS.push({ at, len, start, each }); return at; };
const music = (t, w) => log.push([t, 'warmth', [w]]);
let s0 = shot(4.2, async () => { set(0); go('title'); hide('.title'); log.push([0, 'warmth', [0]], [0, 'scene', ['title']]); const S = rk.scene; S.moonAt = [0.83, 0.335, 0.036, 1]; S.layout0 = S.layout; const k0 = S.k; S.zoom = (u) => { S.k = k0 * (1.02 + 0.16 * u); S.gy = rk.H * (0.66 + 0.02 * u); S.bird.x = S.cx = rk.W / 2; S.bird.y = S.gy + 104 * S.k; S.bird.ground = S.bird.y + 5 * S.k; S.bird.s = 1.2 * S.k; }; await ff(0.7); S.bird.resetTail(); }, (u) => rk.scene.zoom(ease(u)));
cap(0.55, 3.9, 'The village has gone cold. One ember is left.', 190);
let s1 = shot(2.5, async () => { set(4); go('play', { level: 5, seed: 12, quiet: true }); rk.scene.locked = false; rk.scene.warmT = 0.1; await ff(0.8); const S = rk.scene, m = S.L.teach.move.map(([r, c]) => r * S.board.W + c); S.at(0.42, () => S.ask(m[0], m[1])); music(s1, 0.3); });
let s2 = shot(2.75, async () => { set(9); go('play', { level: 10, seed: 5, quiet: true }); const S = rk.scene, B = S.board, i = 4 * B.W + 3; S.locked = false; for (const j of [i, i + 1]) { B.piece[j].s = 4; B.piece[j].c = -1; } S.sync(); await ff(0.7); S.at(0.25, () => S.ask(i, i + 1)); music(s2, 0.55); });
let s3 = shot(2.7, async () => { set(14); go('play', { level: 15, seed: 8, quiet: true }); rk.preview = true; const S = rk.scene; S.locked = false; await ff(0.4); S.board.movesLeft = 9; S.setMoves(9); S.at(0.1, () => S.win()); music(s3, 0.8); });
cap(s1 + 0.15, s1 + 2.4, 'Every match sends embers into town.', 34);
let s4 = shot(4.0, async () => { set(29); go('map', { from: 0 }); hide('.mapbar,.mapfoot'); const S = rk.scene, b = S.bird; S.closeUp = 1.75; S.cur = 30; S.at = 1; b.g = 0; b.pose = 'fly'; b.flapRate = 8; S.hop = { a: 1, b: 29.6, t: 0, d: 4.4 }; S.camY = S.hi; await ff(0.1); b.resetTail(); music(s4, 1); }, () => { const S = rk.scene, o = S.hop, u = cl(o.t / o.d), i = o.a + ease(u) * (o.b - o.a); S.camY = Math.max(S.lo, Math.min(S.hi, S.ny2(i) - 70)); S.bird.g = growth(i); S.bird.rot = 0.75 * Math.atan2(S.nx2(i + 0.3) - S.nx2(i - 0.3), S.ny2(i - 0.3) - S.ny2(i + 0.3)); });
cap(s4 + 0.15, s4 + 3.5, 'Thirty streets. One small phoenix, growing.', 0, 'band');
let s5 = shot(29.4, async () => { set(30); go('finale', { film: true }); await ff(6.15); log.push([s5, 'scene', ['finale']], [s5 + 0.05, 'sfx', ['fin', { cue: 'fade' }]]); });
export const LEN = s5 + 29.4, END = LEN - 5.6;

let cur = -1, busy = false;
export async function frame(f, draw) {
  if (busy) throw new Error('overlap'); busy = true; T = f / FPS; const dt = 1 / FPS; reseed(f + 1); let i = SHOTS.length - 1; while (SHOTS[i].at > T + 1e-6) i--; const s = SHOTS[i]; if (i !== cur) { cur = i; await s.start(); reseed(f + 7); }
  s.each?.(cl((T - s.at) / s.len)); for (let k = 0; k < 2; k++) { T = f / FPS + k * dt / 2; rk.gl.time += dt / 2; rk.scene.update(dt / 2); await tickle(); } s.each?.(cl((T - s.at) / s.len));
  if (draw) {
    reseed(f + 500009); const g = rk.gl; g.begin(); g.camera(rk.dpr, 0, 0); rk.scene.draw(g); g.end(); for (const c of CAPS) c.e.style.opacity = Math.min(cl((T - c.a) * 3), cl((c.b - T) * 3)); const inn = cl(T / 0.8), cuts = SHOTS.slice(1).reduce((m, q) => Math.max(m, 1 - Math.abs(T - q.at) / (q.at === s5 ? 0.4 : 0.09)), 0), out = cl((T - (LEN - 0.9)) / 0.8); black.style.opacity = Math.max(1 - inn, cl(cuts) * (T > s5 - 0.5 && T < s5 + 0.5 ? 1 : 0.55), out); black.style.zIndex = 2;
    const e = T - END; logo.style.opacity = cl(e * 1.4); logo.style.transform = `translateY(${(1 - ease(cl(e * 0.9))) * 26}px) scale(${0.94 + 0.06 * ease(cl(e * 0.8))})`; to.style.opacity = cl((e - 0.7) * 1.4); when.style.opacity = cl((e - 1.3) * 1.4);
  }
  else { reseed(f + 500009); const g = rk.gl; g.begin(); g.camera(rk.dpr, 0, 0); rk.scene.draw(g); } // skipping ahead: drawing also settles a few values the next step needs, so do all of it but the painting
  busy = false; }
export const frames = Math.round(LEN * FPS); export { log }; window.director = { frame, frames, log, LEN }; window.filmReady = true;

// Rekindled: boot, main loop, scene changes.
import { GL, Atlas } from './gfx/gl.js';
import { paintPieces, paintFx } from './gfx/pieces.js';
import { paintVillage, paintWindows } from './gfx/buildings.js';
import { paintPhoenix, Phoenix } from './gfx/phoenix.js';
import { paintText } from './gfx/text.js';
import { World } from './gfx/world.js';
import { Fx, Snow } from './gfx/particles.js';
import { UI } from './ui/ui.js';
import { save } from './save.js';
import { AudioEngine } from './audio/audio.js';
import { Title } from './scenes/title.js';
import { MapScene } from './scenes/map.js';
import { Play } from './scenes/play.js';
import { Free } from './scenes/free.js';
import { Finale } from './scenes/finale.js';

const q = new URLSearchParams(location.search);
const SCENES = { title: Title, map: MapScene, play: Play, free: Free, finale: Finale };

class App {
  constructor() {
    this.canvas = document.getElementById('stage');
    this.ui = new UI(document.getElementById('ui'));
    this.audio = new AudioEngine(save.d);
    this.ui.tap = () => this.audio.sfx('tap');
    this.save = save; this.manual = q.has('manual'); this.quality = 1; this.slowFor = 0; this.scene = null;
    this.calm = save.d.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  async boot() {
    try { this.gl = new GL(this.canvas); } catch (e) { return fail(e.message === 'no-webgl2' ? 'This browser is missing WebGL 2, which the fire needs. A recent Safari, Chrome, Edge or Firefox will work.' : e.message); }
    await Promise.race([Promise.all(['500 20px "Sansita Swashed"', '700 20px "Sansita Swashed"', '900 20px "Sansita Swashed"', '700 16px "Alegreya Sans"'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 4000))]).catch(() => {});
    await this.paint();
    this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    this.canvas.addEventListener('webglcontextrestored', async () => { this.gl.init(); this.gl.w = 0; await this.paint(true); this.resize(); this.scene?.restore?.(); this.lost = false; });
    addEventListener('resize', () => this.resize()); addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
    this.resize(); this.bind();
    document.addEventListener('visibilitychange', () => this.audio.pause(document.hidden));
    const first = () => this.audio.unlock(); for (const e of ['pointerup', 'keydown', 'touchend']) addEventListener(e, first, { passive: true });
    const lv = +q.get('level');
    this.go(q.has('finale') ? 'finale' : lv >= 1 && lv <= 30 && q.has('dev') ? 'play' : q.has('map') ? 'map' : q.has('free') ? 'free' : 'title', lv ? { level: lv } : {}, true);
    const b = document.getElementById('boot'); b.classList.add('gone'); setTimeout(() => b.remove(), 800);
    this.ready = true;
    if (!this.manual) { this.last = performance.now(); requestAnimationFrame((t) => this.loop(t)); }
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || q.has('sw'))) this.offline(navigator.serviceWorker);
  }
  // Keep a copy for playing with no signal, and look for a newer one on every visit. If one arrives while
  // the title is still showing, step into it at once. Never mid-game: then it waits for the next visit.
  offline(sw) {
    const had = !!sw.controller; sw.addEventListener('controllerchange', () => { if (had && this.scene?.name === 'title' && !document.querySelector('.veil') && !this.going) location.reload(); });
    sw.register('sw.js').then((r) => had && r.update()).catch(() => {});
  }
  async paint(again) {
    const g = this.gl, max = g.gl.getParameter(g.gl.MAX_TEXTURE_SIZE), hi = q.has('hires'), lite = max < 4096 || (navigator.deviceMemory && navigator.deviceMemory <= 2), rest = () => new Promise((r) => setTimeout(r, 0));
    const S = (this.S = {}), a = new Atlas(g, hi ? 4096 : lite ? 1536 : 2048, hi ? 3.4 : lite ? 1.2 : 1.7); paintPieces(a); paintFx(a);
    if (!again) for (const n of ['g0', 'g1', 'g2', 'g3', 'g4', 'g5', 'feather', 'burst', 'flame', 'gift0', 'cracker', 'drift2', 'frost', 'lamp1', 'ice1', 'ice2', 'shell1']) this.ui.icons[n] = a.icon(n, 140);
    Object.assign(S, a.upload()); a.free(); await rest();
    const v = new Atlas(g, hi ? 6144 : lite ? 2048 : 3072, hi ? 3 : lite ? 1.0 : 1.5); const meta = paintVillage(v); paintWindows(v); Object.assign(S, v.upload()); v.free(); await rest();
    const p = new Atlas(g, hi ? 4096 : lite ? 1024 : 2048, hi ? 4 : lite ? 1.1 : 2); paintPhoenix(p); Object.assign(S, p.upload()); p.free(); await rest();
    const t = new Atlas(g, hi ? 3072 : lite ? 1024 : 1536, hi ? 2.8 : lite ? 0.95 : 1.4); paintText(t); Object.assign(S, t.upload()); t.free();
    if (again) { Object.assign(this.world.S, S); this.world.M = meta; this.fx.S = this.S; this.bird.S = this.S; return; }
    this.world = new World(S, meta); this.fx = new Fx(S); this.snow = new Snow(110); this.bird = new Phoenix(S, this.fx);
  }
  resize() {
    this.W = innerWidth; this.H = innerHeight;
    const want = Math.min(devicePixelRatio || 1, 2.5), area = this.W * this.H, cap = Math.sqrt(3.4e6 / area);
    this.dpr = Math.max(1, Math.min(want, cap)) * this.quality; if (q.has('dpr')) this.dpr = +q.get('dpr');
    this.gl.resize(this.W * this.dpr, this.H * this.dpr);
    const cs = getComputedStyle(document.documentElement); this.safeT = parseFloat(cs.getPropertyValue('--st')) || 0;
    const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)'; document.body.append(probe); const pc = getComputedStyle(probe); this.safeT = parseFloat(pc.paddingTop) || 0; this.safeB = parseFloat(pc.paddingBottom) || 0; probe.remove();
    this.scene?.layout?.();
  }
  bind() {
    const pos = (e) => ({ x: e.clientX, y: e.clientY, id: e.pointerId }), c = this.canvas; let id = null;
    c.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; try { c.setPointerCapture(id); } catch { /* synthetic */ } this.scene?.down?.(pos(e)); });
    c.addEventListener('pointermove', (e) => { if (e.pointerId === id) this.scene?.move?.(pos(e)); });
    const up = (e) => { if (e.pointerId !== id) return; id = null; this.scene?.up?.(pos(e), e.type === 'pointercancel'); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.scene?.wheel?.(e.deltaY); }, { passive: false }); c.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('keydown', (e) => { const v = [...document.querySelectorAll('.veil:not(.out)')].pop(); if (v) { if (e.key === 'Escape' && !v.contains(e.target)) v.esc?.(); return; } if (this.scene?.key?.(e)) e.preventDefault(); });
  }
  go(name, args = {}, now = false) {
    if (this.going) return; this.going = true; const f = document.getElementById('fade');
    const swap = () => { this.scene?.leave?.(); this.ui.clear(); this.ui.root.querySelectorAll('.veil').forEach((v) => v.remove()); this.fx.clear(); this.gl.post = { bloom: 1, vignette: 0.5, frost: 0, white: 0 }; this.scene = new SCENES[name](this, args); this.scene.name = name; this.scene.layout(); f.classList.remove('on'); this.going = false; };
    if (now || this.manual) return swap();
    f.classList.add('on'); setTimeout(swap, 290);
  }
  loop(t) {
    requestAnimationFrame((n) => this.loop(n));
    const raw = (t - this.last) / 1000; this.last = t; if (this.lost || document.hidden) return;
    this.frame(Math.min(raw, 0.05));
    // drop resolution, then bloom, if a device cannot keep up
    this.slowFor = raw > 0.026 && raw < 0.25 ? this.slowFor + 1 : Math.max(0, this.slowFor - 0.6);
    if (this.slowFor > 80) { this.slowFor = 0; if (this.quality > 0.62) { this.quality *= 0.82; this.resize(); } else if (this.gl.bloomOn) this.gl.bloomOn = false; }
  }
  frame(dt) {
    const g = this.gl; g.time += dt; this.scene?.update(dt); if (!this.scene) return;
    g.begin(); g.camera(this.dpr, 0, 0); this.scene.draw(g); g.end();
  }
}
function fail(m) { const b = document.getElementById('boot'); b.classList.remove('gone'); b.innerHTML = ''; const p = document.createElement('p'); p.textContent = m; b.append(p); }
const app = new App(); window.rk = app;
app.boot().catch((e) => { console.error(e); fail('Something went out. Reload the page to try again.'); });

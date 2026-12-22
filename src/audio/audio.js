// Plays the band: music that gathers instruments as a street warms, and sound effects tuned to whatever is playing.
import { build, hall } from './synth.js';
import { SONGS, PLAYLIST, arrange } from './songs.js';
const R = Math.random, cl = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), MOTIF = [-5, 0, 2, 4, 7];
const ORDER = ['pop', 'thump', 'glock', 'white', 'music', 'harp', 'glass', 'crunch', 'fuse', 'felt', 'bass', 'sleigh', 'wind', 'boom', 'crackle', 'flute', 'strings', 'bell', 'timp', 'cymbal', 'choir', 'horn'];
// how warm the street must be before a layer is fully in: [starts, full, level]
const LAYERS = { lead: [-1, 0, 1], pad: [0.0, 0.3, 0.8], comp: [0.05, 0.3, 0.8], bass: [0.25, 0.5, 0.85], top: [0.5, 0.75, 0.75], perc: [0.65, 0.95, 0.7] };

export class AudioEngine {
  constructor(d, ctx = null) { this.d = d; this.bank = {}; this.level = 0.4; this.want = null; this.decks = []; this.last = {}; this.key = 2; this.min = false; this.made = null; this.log = null; if (ctx) this.start(ctx); }
  get now() { return this.clock ?? this.ctx.currentTime; }
  // browsers only allow sound after a touch
  unlock() {
    if (!this.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { this.start(new C({ latencyHint: 'interactive' })); } catch { return; } const b = this.ctx.createBufferSource(); b.buffer = this.ctx.createBuffer(1, 1, 22050); b.connect(this.ctx.destination); b.start(0); this.timer = setInterval(() => this.pump(), 90); if (this.want) this.scene(...this.want); }
    if (this.ctx.state !== 'running' && !this.hidden) this.ctx.resume?.().catch?.(() => {});
  }
  start(ctx) {
    this.ctx = ctx; const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 9; lim.ratio.value = 6; lim.attack.value = 0.004; lim.release.value = 0.22; const soft = ctx.createWaveShaper(), curve = new Float32Array(2049); // rounds off the last decibel so big bursts never crackle
    for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 1.5, m = Math.abs(x); curve[i] = Math.sign(x) * (m < 0.75 ? m : 0.75 + 0.23 * Math.tanh((m - 0.75) / 0.23)); }
    soft.curve = curve; soft.connect(ctx.destination); this.out = G(0.92 / 1.5, soft); lim.connect(this.out);
    this.music = G(this.d.music ? 1 : 0, lim); this.duckG = G(0.62, this.music); this.fxBus = G(this.d.sound ? 1 : 0, lim); const rev = ctx.createConvolver(), H = hall(ctx.sampleRate), ib = ctx.createBuffer(2, H[0].length, ctx.sampleRate); H.forEach((c, i) => ib.copyToChannel(c, i)); rev.buffer = ib; this.revM = G(0.5, null); this.revF = G(0.4, null); this.revM.connect(rev); this.revF.connect(rev); this.revOut = G(0.55, lim); rev.connect(this.revOut); this.musSend = G(0.42, this.revM); this.duckG.connect(this.musSend); this.amb = G(this.d.sound ? 1 : 0, lim);
  }
  load() { // one promise: every instrument, built off the main thread where possible
    if (this.made) return this.made; const put = (n, r) => { this.bank[n] = r.map((s) => { const c = s.ch.length, b = this.ctx.createBuffer(c, s.ch[0].length, s.sr); s.ch.forEach((x, i) => b.copyToChannel(x, i)); return { m: s.m, b, loop: s.loop }; }); if (n === 'wind' || n === 'crackle') this.ambience(); };
    this.made = new Promise((done) => { let left = ORDER.length; const slow = async () => { for (const n of ORDER) if (!this.bank[n]) { put(n, build(n)); await new Promise((r) => setTimeout(r, 12)); } done(); }; try { const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.onmessage = (e) => { put(e.data.n, e.data.r); if (!--left) { w.terminate(); done(); } }; w.onerror = () => { w.terminate(); slow(); }; w.postMessage(ORDER); } catch { slow(); } });
    return this.made;
  }
  setMusic(v) { this.d.music = v; if (this.ctx) this.music.gain.setTargetAtTime(v ? 1 : 0, this.now, 0.12); if (this.ctx) this.musSend.gain.setTargetAtTime(v ? 0.42 : 0, this.now, 0.12); }
  setSound(v) { this.d.sound = v; if (this.ctx) for (const b of [this.fxBus, this.amb]) b.gain.setTargetAtTime(v ? 1 : 0, this.now, 0.05); }
  pause(h) { this.hidden = h; if (!this.ctx) return; if (h) this.ctx.suspend?.(); else this.ctx.resume?.().catch?.(() => {}); }

  // one note of one instrument
  play(inst, m, at, v = 1, o = {}) {
    const S = this.bank[inst]; if (!S || !this.ctx) return; let s = S[0]; if (s.m != null) for (const x of S) if (Math.abs(x.m - m) < Math.abs(s.m - m)) s = x; const c = this.ctx, src = c.createBufferSource(), g = c.createGain(), t = Math.max(at, this.now); src.buffer = s.b; const rate = (s.m != null ? 2 ** ((m - s.m) / 12) : 1) * (o.rate || 1); src.playbackRate.value = rate; let tail = g;
    if (o.lp || o.hp || o.bp) { const f = c.createBiquadFilter(); f.type = o.lp ? 'lowpass' : o.hp ? 'highpass' : 'bandpass'; const w = o.lp || o.hp || o.bp; f.Q.value = o.q || 0.7; if (Array.isArray(w)) { f.frequency.setValueAtTime(w[0], t); f.frequency.exponentialRampToValueAtTime(w[1], t + (o.sweep || o.d || 0.4)); } else f.frequency.value = w; src.connect(f); f.connect(g); } else src.connect(g);
    if (o.pan) { const p = c.createStereoPanner?.(); if (p) { p.pan.value = o.pan; g.connect(p); tail = p; } } const to = o.to || this.fxBus; tail.connect(to); if (to === this.fxBus && o.wet !== 0) { const w = c.createGain(); w.gain.value = (o.wet ?? 0.35) * (this.d.sound ? 1 : 0); tail.connect(w); w.connect(this.revF); }
    if (s.loop) { src.loop = true; const d = o.d || 1, a = o.a ?? Math.min(0.09, d * 0.3), r = o.r ?? 0.22; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); if (o.swell) g.gain.linearRampToValueAtTime(v * o.swell, t + d); g.gain.setTargetAtTime(0.0001, t + d, r); src.start(t, R() * 1.5); src.stop(t + d + r * 6); } else { if (o.a) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + o.a); } else g.gain.setValueAtTime(v, t); if (o.d) g.gain.setTargetAtTime(0.0001, t + (o.a || 0) + o.d, o.r ?? 0.09); src.start(t); if (o.d) src.stop(t + (o.a || 0) + o.d + (o.r ?? 0.09) * 7); }
    return g;
  }

  // ── music ─────────────────────────────────────────────────────────────────
  scene(name, street = 0, level = 0) {
    this.log?.push([this.t0?.() ?? 0, 'scene', [name, street, level]]); this.want = [name, street, level]; if (!this.ctx) return; this.load();
    const id = name === 'play' ? 'street' + street : name === 'finale' ? 'finale' : 'theme'; if (this.id === id && this.decks.length) return; this.id = id; this.fadeAll(name === 'finale' ? 1.6 : 0.9); if (name === 'finale') { this.level = 0.2; this.setAmb(); return; }
    this.deck(name === 'play' ? PLAYLIST.streets[street] : PLAYLIST.theme || PLAYLIST.title, { verse: name === 'play' ? (level - 1) % 2 : 0, first: name === 'play' && (level - 1) % 5 >= 3 ? 1 : 0, delay: 0.55 });
  }
  fadeAll(s = 1) { const t = this.now; for (const d of this.decks) if (!d.end) { d.end = t + s; d.g.gain.cancelScheduledValues(t); d.g.gain.setTargetAtTime(0.0001, t, s / 3); } }
  deck(list, { verse = 0, first = 0, delay = 0.4, big = false, once = false, vol = 1, layers = null, bpm = 1 } = {}) {
    const c = this.ctx, g = c.createGain(); g.gain.value = vol; g.connect(this.duckG); const d = { g, list, i: first, verse, at: this.now + delay, ev: [], n: 0, big, once, bus: {}, bpm, fixed: layers }; for (const k in LAYERS) { const b = c.createGain(); b.gain.value = layers ? layers[k] ?? 0 : this.layerGain(k); b.connect(g); d.bus[k] = b; } this.decks.push(d); this.load().then(() => this.pump()); return d;
  }
  layerGain(k) { const [a, b, g] = LAYERS[k]; return g * cl((this.level - a) / (b - a)); }
  next(d) { if (d.once && d.n > 0) { d.done = true; return; } const s = SONGS[d.list[d.i % d.list.length]]; d.song = s; d.spb = 60 / (s.bpm * d.bpm); d.start = d.n ? d.start + d.len : d.at + 0.02 + ((s.pick || 0) * d.spb); d.len = s.beats * d.spb; d.ev = arrange(s, d.verse, { big: d.big }); d.p = 0; d.n++; d.verse++; d.i++; this.tune(s); }
  tune(s) { this.key = s.key; this.min = !!s.min; }
  // schedule a little ahead of the clock
  pump(ahead = 0.55) {
    if (!this.ctx || (this.clock == null && this.ctx.state !== 'running')) return; const t = this.now;
    this.decks = this.decks.filter((d) => { if (d.end && t > d.end) { setTimeout(() => d.g.disconnect(), 3000); return false; } return true; });
    if (!this.bank.harp) return; for (const d of this.decks) { if (d.end || d.done) continue; if (!d.n) { d.at = Math.max(d.at, t); this.next(d); } if (d.start + d.len < t - 2) { d.start = t + 0.1; }
      for (let guard = 0; guard < 900; guard++) { const e = d.ev[d.p]; if (!e) { if (d.start + d.len - (d.song.pick || 0) * d.spb < t + ahead + 0.5) { this.next(d); if (d.done) break; continue; } break; } const at = d.start + e.b * d.spb; if (at > t + ahead) break; d.p++; if (at < t - 0.08) continue; const human = (R() - 0.5) * 0.012; this.play(e.inst, e.m, at + (e.layer === 'perc' ? 0 : human), e.v * (0.94 + R() * 0.12), { to: d.bus[e.layer], d: e.d * d.spb, a: e.slow ? Math.min(0.5, e.d * d.spb * 0.4) : e.inst === 'horn' ? 0.07 : e.inst === 'flute' ? 0.06 : e.inst === 'strings' || e.inst === 'choir' ? 0.11 : undefined, r: e.slow ? 0.32 : ['felt', 'bass', 'harp'].includes(e.inst) ? 0.3 : ['music', 'glock', 'bell'].includes(e.inst) ? 0.7 : 0.14 }); }
    }
  }
  warmth(w) { this.level = w; if (!this.ctx) return; const t = this.now; if (t - (this.last.w || -9) < 0.2) return; this.last.w = t; for (const d of this.decks) if (!d.fixed && !d.end) for (const k in LAYERS) d.bus[k].gain.setTargetAtTime(this.layerGain(k), t, 0.8); this.setAmb(); }
  duck(a = 0.5, s = 0.6) { if (!this.ctx) return; const g = this.duckG.gain, t = this.now; g.cancelScheduledValues(t); g.setTargetAtTime(0.62 * a, t, 0.04); g.setTargetAtTime(0.62, t + s, 0.45); }
  ambience() { for (const n of ['wind', 'crackle']) if (this.bank[n] && !this['a' + n]) { const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), f = this.ctx.createBiquadFilter(); f.type = n === 'wind' ? 'bandpass' : 'lowpass'; f.frequency.value = n === 'wind' ? 520 : 5200; f.Q.value = 0.6; s.buffer = this.bank[n][0].b; s.loop = true; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(this.amb); s.start(this.now, R() * 4); this['a' + n] = { g, f }; } this.setAmb(); }
  setAmb(wind, fire, k = 0.9) { const t = this.now, w = this.level; this.awind?.g.gain.setTargetAtTime(wind ?? 0.025 + 0.095 * (1 - w), t, k); this.awind?.f.frequency.setTargetAtTime(380 + 420 * (1 - w), t, 1.4); this.acrackle?.g.gain.setTargetAtTime(fire ?? 0.03 + 0.10 * w, t, k); }

  // ── sound effects ─────────────────────────────────────────────────────────
  // n-th step of the pentatonic scale of the song now playing: always sits inside the harmony
  deg(n, base = 72) { const P = this.min ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9], r = base + ((this.key - base) % 12 + 12) % 12, k = Math.floor(n / 5); return r + P[n - k * 5] + 12 * k; }
  gate(name, gap) { const t = this.now; if (t - (this.last[name] ?? -9) < gap) return false; this.last[name] = t; return true; }
  sfx(name, o = {}) { this.log?.push([this.t0?.() ?? 0, 'sfx', [name, o]]); if (!this.ctx || (this.clock == null && this.ctx.state !== 'running') || !this.bank.glock) return; if (!this.d.sound && name !== 'fin') return; FX[name]?.call(this, o, this.now + 0.002); }
}

const FX = {
  tap(o, t) { this.play('pop', 0, t, 0.28, { rate: 1.5, wet: 0.1 }); this.play('glock', this.deg(5), t, 0.16); },
  pick(o, t) { if (this.gate('pick', 0.05)) this.play('music', this.deg(4), t, 0.20); },
  no(o, t) { this.play('felt', this.deg(0, 48), t, 0.42, { d: 0.12 }); this.play('felt', this.deg(-1, 48), t + 0.11, 0.38, { d: 0.14 }); },
  swap(o, t) { this.play('white', 0, t, 0.11, { bp: [900, 2600], q: 1.2, d: 0.05, a: 0.03, r: 0.03, wet: 0.1 }); this.play('harp', this.deg(2, 60), t, 0.16); },
  // cascades climb the scale, and the chord under them thickens
  match({ n = 0, size = 3 }, t) { const k = Math.min(n, 11), v = 0.40; for (let i = 0; i < Math.min(5, size); i++) this.play('glock', this.deg(k + i * (i > 2 ? 1.5 : 1) | 0, 72), t + i * 0.042, v * (0.9 - i * 0.09)); this.play('harp', this.deg(k, 60), t, 0.42); this.play('music', this.deg(k + 2, 72), t + 0.02, 0.24); if (n > 1) this.play('harp', this.deg(k - 3, 60), t, 0.3); if (n > 3) this.play('bell', this.deg(k - 5, 72), t, 0.16); this.play('white', 0, t, 0.15, { lp: [2600, 320], d: 0.05, a: 0.012, r: 0.07, wet: 0.2 }); this.play('thump', 0, t, 0.22, { rate: 1.5, wet: 0 }); },
  land({ d = 1 }, t) { if (this.gate('land', 0.045)) this.play('crunch', 0, t, 0.05 + 0.02 * Math.min(4, d), { rate: 0.75 + R() * 0.3, lp: 1500, d: 0.05, r: 0.03, wet: 0 }); },
  combo(o, t) { for (let i = 0; i < 4; i++) this.play('glock', this.deg(5 + i * 2, 72), t + i * 0.055, 0.26); },
  make({ s = 1 }, t) { const n = 5 + (s || 1); for (let i = 0; i < n; i++) this.play(i % 2 ? 'glock' : 'music', this.deg(i + 2, 72), t + i * 0.036, 0.2 + i * 0.022); this.play('white', 0, t, 0.09, { hp: [1500, 7000], a: 0.18, d: 0.05, r: 0.08 }); },
  feather(o, t) { this.play('white', 0, t, 0.30, { bp: [500, 5200], q: 0.9, a: 0.05, d: 0.16, r: 0.1, sweep: 0.32 }); for (let i = 0; i < 8; i++) this.play('harp', this.deg(i + 1, 72), t + i * 0.028, 0.30); this.play('fuse', 0, t, 0.35, { d: 0.25 }); },
  burst({ big }, t) { this.play('boom', 0, t, big ? 0.85 : 0.52, { rate: big ? 0.85 : 1.15 }); this.play('crackle', 0, t, 0.8, { d: 0.35, a: 0.01, r: 0.2 }); for (const i of [0, 2, 4, 5]) this.play('bell', this.deg(i, 60), t + 0.01, big ? 0.24 : 0.15); this.play('white', 0, t, big ? 0.5 : 0.36, { bp: [1500, 260], q: 0.8, d: 0.1, a: 0.006, r: 0.14 }); this.play('timp', 50, t, big ? 0.6 : 0.4); if (big) this.duck(0.55, 0.5); },
  flame({ n = 8 }, t) { this.duck(0.5, 0.9); this.play('white', 0, t, 0.26, { bp: [240, 3400], q: 0.8, a: 0.28, d: 0.2, r: 0.3, sweep: 0.6 }); for (let i = 0; i < Math.min(14, n); i++) this.play('music', this.deg(i, 72), t + 0.12 + i * 0.045, 0.26); for (const i of [0, 2, 3, 5]) this.play('choir', this.deg(i, 60), t, 0.34, { d: 0.8, a: 0.2, r: 0.4 }); this.play('crackle', 0, t, 0.8, { d: 0.9, a: 0.1, r: 0.3 }); },
  all(o, t) { this.duck(0.25, 1.8); this.play('boom', 0, t, 0.9, { rate: 0.75 }); this.play('cymbal', 0, t, 0.6); this.play('white', 0, t, 0.5, { bp: [1800, 240], q: 0.8, d: 0.2, a: 0.006, r: 0.25 }); for (const i of [0, 2, 3, 5, 7]) { this.play('choir', this.deg(i, 60), t, 0.5, { d: 1.5, a: 0.06, r: 0.6 }); this.play('bell', this.deg(i, 60), t, 0.32); } for (let i = 0; i < 18; i++) this.play('harp', this.deg(i, 60), t + i * 0.035, 0.36); },
  cheer({ n = 1 }, t) { const m = this.deg(4 + n, 84); for (let i = 0; i < 2 + (n > 2); i++) { this.play('flute', m + (i ? 4 : 0), t + i * 0.1, 0.17, { d: 0.05, a: 0.012, r: 0.03, pan: 0.1 }); this.play('flute', m + (i ? 7 : 3), t + i * 0.1 + 0.045, 0.13, { d: 0.03, a: 0.012, r: 0.03, pan: 0.1 }); } },
  ember({ lit }, t) { if (!this.gate('ember', lit ? 0.055 : 0.12)) return; this.play('music', this.deg((this.em = ((this.em || 0) + 2 + (R() * 2 | 0)) % 9) + 5, 72), t, lit ? 0.17 : 0.06, { pan: (R() - 0.5) * 0.9, wet: 0.7 }); },
  ice(o, t) { if (this.gate('ice', 0.03)) { this.play('glass', 0, t, 0.36, { rate: 0.85 + R() * 0.4, pan: (R() - 0.5) * 0.5 }); this.play('pop', 0, t, 0.2); } },
  dig(o, t) { if (this.gate('dig', 0.03)) { this.play('crunch', 0, t, 0.62, { rate: 0.8 + R() * 0.3, lp: 3800 }); this.play('thump', 0, t, 0.3, { wet: 0 }); } },
  pop({ n = 0 }, t) { this.play('pop', 0, t, 0.35, { rate: 0.9 + R() * 0.4 }); this.play('glock', this.deg(3 + n, 72), t, 0.2); },
  present(o, t) { [0, 2, 4, 5, 7].forEach((d, i) => this.play(i % 2 ? 'glock' : 'music', this.deg(d + 3, 72), t + i * 0.07, 0.34)); this.play('sleigh', 0, t, 0.5); this.play('sleigh', 0, t + 0.14, 0.4); this.play('crunch', 0, t, 0.24, { hp: 1800 }); },
  creep(o, t) { this.play('glass', 0, t, 0.14, { rate: 0.55, hp: 1400 }); this.play('flute', this.deg(2, 84) + 1, t, 0.06, { d: 0.4, a: 0.2 }); this.play('white', 0, t, 0.07, { bp: [4200, 1800], q: 4, a: 0.2, d: 0.2 }); },
  shuffle(o, t) { this.play('white', 0, t, 0.22, { bp: [500, 2600], a: 0.25, d: 0.3, r: 0.2 }); for (let i = 0; i < 12; i++) this.play('harp', this.deg((i * 5) % 9, 60), t + i * 0.04, 0.26); },
  train(o, t) { for (let i = 0; i < 4; i++) this.play('white', 0, t + i * 0.105, i % 2 ? 0.07 : 0.11, { lp: 1500, a: 0.012, d: 0.022, r: 0.026, wet: 0.1 }); if ((this.tn = (this.tn || 0) + 1) % 4 === 1) for (const m of [this.deg(1, 72), this.deg(3, 72)]) this.play('flute', m, t, 0.10, { d: 0.2, a: 0.03 }); },
  cracker(o, t) { this.play('pop', 0, t, 0.9, { rate: 0.7 }); this.play('pop', 0, t + 0.012, 0.6, { rate: 1.6 }); for (let i = 0; i < 6; i++) this.play('glock', this.deg((R() * 10) | 0, 72), t + 0.05 + i * 0.05, 0.2); },
  lamp({ n = 1 }, t) { this.play('bell', this.deg(n * 2, 72), t, 0.24); this.play('glass', 0, t, 0.12, { rate: 1.4 }); },
  lampgo(o, t) { [0, 2, 4, 7, 9].forEach((d, i) => this.play('bell', this.deg(d, 72), t + i * 0.06, 0.22)); this.play('fuse', 0, t, 0.5); this.play('white', 0, t, 0.16, { bp: [600, 4200], a: 0.05, d: 0.2, r: 0.15 }); },
  goal(o, t) { this.play('glock', this.deg(5, 72), t, 0.42); this.play('glock', this.deg(7, 72), t + 0.1, 0.46); this.play('bell', this.deg(5, 72), t + 0.1, 0.2); },
  // the five-note motif, in whatever key the carol was in
  win(o, t) { this.duck(0.22, 2.6); const r = this.key + 72 - (this.key > 7 ? 12 : 0), M = this.min ? [-5, 0, 2, 3, 7] : MOTIF; M.forEach((d, i) => { const at = t + [0, 0.15, 0.3, 0.45, 0.72][i], L = i === 4 ? 1.3 : 0.14; this.play('horn', r + d - 12, at, 0.52, { d: L, a: 0.03, r: 0.2 }); this.play('strings', r + d, at, 0.42, { d: L, a: 0.03, r: 0.3 }); this.play('bell', r + d, at, 0.4); this.play('glock', r + d + 12, at, 0.35); }); for (const d of [-12, -5, 0, this.min ? 3 : 4]) this.play('choir', r + d, t + 0.72, 0.4, { d: 1.4, a: 0.1, r: 0.5 }); this.play('cymbal', 0, t + 0.72, 0.4); this.play('timp', 43, t + 0.72, 0.6); for (let i = 0; i < 10; i++) this.play('harp', this.deg(i, 60), t + 0.72 + i * 0.04, 0.3); },
  rocket({ n = 1 }, t) { this.play('fuse', 0, t, 0.16, { rate: 1.3, d: 0.4 }); const m = 78 + ((n * 2) % 9); this.play('flute', m, t, 0.05, { d: 0.45, a: 0.1, pan: (R() - 0.5) }); this.play('white', 0, t, 0.05, { bp: [900, 3800], q: 5, a: 0.1, d: 0.35, sweep: 0.6 }); },
  firework(o, t) { if (!this.gate('fw', 0.05)) return; const p = (R() - 0.5) * 1.1; this.play('boom', 0, t, 0.26 + R() * 0.12, { rate: 1.1 + R() * 0.5, pan: p, wet: 0.8 }); this.play('crackle', 0, t + 0.12, 0.36, { hp: 1800, d: 0.5, a: 0.05, r: 0.3, pan: p }); this.play('glock', this.deg((R() * 8) | 0, 72), t, 0.14, { pan: p, wet: 0.8 }); },
  star({ n = 1 }, t) { for (const d of [0, 2, 4]) this.play('bell', this.deg(d + n * 2 - 2, 72), t, 0.26); this.play('glock', this.deg(n * 2 + 3, 84), t + 0.05, 0.3); for (let i = 0; i < 4; i++) this.play('music', this.deg(n * 2 + i + 3, 84), t + 0.08 + i * 0.05, 0.16); this.play('thump', 0, t, 0.5); },
  rest(o, t) { this.duck(0.5, 1.6); [4, 2, 1, 0].forEach((d, i) => this.play('felt', this.deg(d, 60), t + i * 0.26, 0.42)); this.play('strings', this.deg(0, 48), t + 0.78, 0.3, { d: 1.4, a: 0.3 }); this.play('strings', this.deg(3, 48), t + 0.78, 0.24, { d: 1.4, a: 0.3 }); },
  gift(o, t) { [0, 2, 3, 5, 7, 8, 10].forEach((d, i) => this.play('music', this.deg(d, 72), t + i * 0.06, 0.32)); this.play('sleigh', 0, t, 0.5); },
  relight(o, t) { this.play('white', 0, t, 0.2, { bp: [260, 3600], a: 0.35, d: 0.25, r: 0.3, sweep: 0.8 }); MOTIF.forEach((d, i) => this.play('bell', 74 + d, t + 0.1 + i * 0.11, 0.3)); for (const d of [0, 4, 7]) this.play('choir', 62 + d, t + 0.2, 0.3, { d: 1.2, a: 0.3, r: 0.5 }); this.play('crackle', 0, t + 0.1, 0.7, { d: 1 }); },
  fly(o, t) { for (let i = 0; i < 6; i++) this.play('white', 0, t + i * 0.21, 0.13, { lp: [700, 260], a: 0.05, d: 0.03, r: 0.05 }); for (let i = 0; i < 7; i++) this.play('harp', this.deg(i, 72), t + i * 0.09, 0.2); },
  fin(o, t) { FIN[o.cue]?.call(this, o, t); },
};

// The finale is scored in cues, so it stays with the picture whatever the frame rate.
const D = 74, LEND = ['harp', 'glock', 'felt', 'flute', 'music'];
const FIN = {
  home(o, t) { this.setAmb(0.05, 0.10); const q = 0.46, m = [[-5, 0, 1], [0, 1, 1], [2, 2, 1], [4, 3, 2], [7, 5, 1], [9, 6, 1], [7, 7, 1], [4, 8, 1], [2, 9, 3]]; for (const [d, b, L] of m) { this.play('flute', D + d, t + 0.4 + b * q, 0.5, { to: this.duckG, d: L * q * 0.95, a: 0.07, r: 0.14 }); this.play('music', D + d + 12, t + 0.4 + b * q, 0.22, { to: this.duckG }); } [[50, 57, 62, 66], [50, 57, 62, 66], [55, 59, 62, 67], [57, 61, 64, 69]].forEach((c, i) => { c.forEach((n, j) => { this.play('strings', n, t + 0.4 + i * 3 * q, 0.2, { to: this.duckG, d: 3 * q, a: 0.35, r: 0.35 }); this.play('harp', n + 12, t + 0.4 + (i * 3 + j * 0.5) * q, 0.4, { to: this.duckG }); }); }); },
  fade(o, t) { this.setAmb(0.26, 0.012, 1.6); const m = [[-5, 0], [0, 0.72], [2, 1.5], [4, 2.4], [0, 3.5]]; for (const [d, b] of m) this.play('music', D + d, t + b, 0.36 - b * 0.055, { to: this.duckG }); for (const n of [47, 54, 59]) this.play('strings', n, t, 0.26, { to: this.duckG, d: 3, a: 0.8, r: 0.9 }); for (const n of [43, 55, 59]) this.play('strings', n, t + 3, 0.16, { to: this.duckG, d: 1.2, a: 0.8, r: 0.8 }); },
  ash(o, t) { this.play('white', 0, t, 0.07, { hp: [5200, 900], a: 0.2, d: 1, r: 0.5, sweep: 1.4 }); this.play('music', D - 12, t + 0.2, 0.14, { to: this.duckG }); this.setAmb(0.34, 0, 1.2); },
  ember({ i }, t) { const m = D + MOTIF[i]; this.play(LEND[i], m + (i === 1 ? 12 : 0), t + 0.02, 0.62, { to: this.duckG, d: 1.1, r: 0.5 }); this.play('bell', m, t + 0.02, 0.34, { to: this.duckG }); this.play('choir', m - 12, t + 0.3, 0.20 + i * 0.035, { to: this.duckG, d: 1.36 * (5 - i) + 3.2, a: 0.7, r: 0.6, swell: 1.7 }); this.setAmb(0.30 - i * 0.045, 0.02 + i * 0.02); },
  land({ i }, t) { this.play('thump', 0, t, 0.4 + i * 0.06); this.play('fuse', 0, t, 0.22, { d: 0.2 }); this.play('glock', D + MOTIF[i] + 12, t, 0.18); },
  beat({ i }, t) { const v = 0.62 + i * 0.12; this.play('thump', 0, t, v, { wet: 0.5 }); this.play('thump', 0, t + 0.2, v * 0.7, { rate: 0.9, wet: 0.5 }); this.play('timp', 38, t, 0.18 + i * 0.1, { to: this.duckG }); for (const n of [45, 52, 57, 61, 64].slice(0, 2 + i)) this.play('strings', n, t, 0.16 + i * 0.05, { to: this.duckG, d: 0.7, a: 0.15, r: 0.3 }); },
  gather(o, t) { this.play('white', 0, t, 0.36, { bp: [180, 6500], q: 0.7, a: 1.45, d: 0.01, r: 0.03, sweep: 1.5 }); this.play('fuse', 0, t, 0.3, { d: 1.3, a: 0.6 }); for (let i = 0; i < 22; i++) { const u = i / 22; this.play('harp', this.deg(i, 60), t + 1.45 * (1 - (1 - u) ** 1.6), 0.14 + u * 0.3, { to: this.duckG }); } for (const n of [45, 57, 61, 64, 67, 69]) for (let i = 0; i < 12; i++) this.play('strings', n, t + i * 0.121, 0.05 + i * 0.022, { to: this.duckG, d: 0.07, a: 0.02, r: 0.03 }); this.play('timp', 45, t + 0.7, 0.3); this.play('timp', 45, t + 1.05, 0.4); this.play('timp', 45, t + 1.28, 0.5); },
  hush(o, t) { const g = this.duckG.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0.0001, t, 0.03); this.revOut.gain.setTargetAtTime(0.16, t, 0.05); this.setAmb(0.02, 0, 0.05); },
  burst(o, t) { const g = this.duckG.gain; g.cancelScheduledValues(t); g.setValueAtTime(0.8, t); this.revOut.gain.cancelScheduledValues(t); this.revOut.gain.setValueAtTime(0.7, t); this.key = 2; this.min = false; this.play('boom', 0, t, 1, { rate: 0.7, wet: 0.7 }); this.play('boom', 0, t + 0.03, 0.6, { rate: 1.2 }); this.play('cymbal', 0, t, 0.85); this.play('white', 0, t, 0.42, { lp: [9000, 240], d: 0.5, r: 0.55, sweep: 1.6 }); this.play('crackle', 0, t, 1.2, { d: 3, a: 0.02, r: 0.8 });
    for (const n of [38, 50, 57, 62, 66, 69, 74]) { this.play('strings', n, t, 0.34, { to: this.duckG, d: 2.0, a: 0.02, r: 0.6 }); this.play('choir', n + (n < 50 ? 12 : 0), t, 0.34, { to: this.duckG, d: 2.1, a: 0.04, r: 0.7 }); this.play('horn', Math.min(74, n), t, 0.3, { to: this.duckG, d: 1.9, a: 0.03, r: 0.5 }); this.play('bell', n + 12, t, 0.26, { to: this.duckG }); } this.play('timp', 38, t, 0.95, { to: this.duckG }); for (let i = 0; i < 26; i++) this.play('harp', this.deg(i % 13, 62 + (i > 12 ? 12 : 0)), t + 0.05 + i * 0.045, 0.34, { to: this.duckG }); this.setAmb(0.02, 0.22, 0.2);
    this.fadeAll(0.1); this.deck(['theme'], { big: true, delay: 2.02, bpm: 1.12, once: true, vol: 0.9, layers: { lead: 0.86, pad: 0.7, comp: 0.62, bass: 0.95, top: 0.55, perc: 0.62 } }); this.big = this.decks[this.decks.length - 1]; },
  soar(o, t) { this.play('cymbal', 0, t, 0.3); this.play('white', 0, t + 3.6, 0.22, { bp: [260, 1800], a: 0.7, d: 0.2, r: 0.5, sweep: 1.1 }); },
  skip(o, t) { this.duckG.gain.cancelScheduledValues(t); this.duckG.gain.setTargetAtTime(0.62, t, 0.1); this.revOut.gain.setTargetAtTime(0.55, t, 0.1); this.level = 0.75; this.setAmb(0.03, 0.1); if (!this.big || this.big.end) { this.fadeAll(0.3); this.deck(['theme'], { delay: 0.3, layers: { lead: 1, pad: 0.8, comp: 0.8, bass: 0.8, top: 0.7, perc: 0.5 } }); } },
  end(o, t) { this.level = 0.75; this.setAmb(0.03, 0.12); this.revOut.gain.setTargetAtTime(0.55, t, 1); const b = this.big; if (b && !b.end) { const left = (b.start || t) + (b.len || 20) - t; this.deck(['theme'], { delay: Math.max(1, left + 0.1), verse: 0, layers: { lead: 1, pad: 0.8, comp: 0.8, bass: 0.7, top: 0.6, perc: 0.4 } }); this.duckG.gain.setTargetAtTime(0.62, t + left, 1); } this.id = 'theme'; this.big = null; },
};

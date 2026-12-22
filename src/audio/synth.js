// Every instrument is built from arithmetic when the game starts. No recordings, no downloads.
export const SR = 44100;
const TAU = Math.PI * 2;
const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
export const hz = (m) => 440 * 2 ** ((m - 69) / 12);

function norm(a, peak = 0.9) { let m = 0; for (const c of a) for (let i = 0; i < c.length; i++) m = Math.max(m, Math.abs(c[i])); const g = m ? peak / m : 1; for (const c of a) for (let i = 0; i < c.length; i++) c[i] *= g; return a; }
// one decaying sine, by recurrence: two multiplies a sample
function ring(o, f, amp, decay, sr = SR, at = 0) { if (f > sr * 0.46) return; const w = (TAU * f) / sr, r = Math.exp(-1 / (decay * sr)), a = 2 * r * Math.cos(w), b = -r * r; let y1 = 0, y2 = -amp * Math.sin(w) / r; const end = Math.min(o.length, at + ((decay * sr * 10) | 0)); for (let i = at; i < end; i++) { const y = a * y1 + b * y2; o[i] += y; y2 = y1; y1 = y; } }
const fade = (o, sec, sr = SR) => { const n = Math.min(o.length, (sec * sr) | 0); for (let i = 0; i < n; i++) o[o.length - 1 - i] *= i / n; return o; };
function tick(o, amp, ms, seed, cut = 0.5, sr = SR) { const R = rng(seed), n = (ms / 1000) * sr; let l = 0; for (let i = 0; i < n; i++) { l += (R() * 2 - 1 - l) * cut; o[i] += l * amp * (1 - i / n) ** 2; } }

const mk = (sec, sr = SR) => new Float32Array((sec * sr) | 0);
const music = (f) => { const o = mk(2.6); for (const [r, a, d] of [[1, 1, 0.62], [1.003, 0.35, 0.5], [2.0, 0.16, 0.30], [3.01, 0.10, 0.16], [5.95, 0.13, 0.07], [9.4, 0.05, 0.03]]) ring(o, f * r, a, d * Math.min(1.5, 700 / f + 0.45)); tick(o, 0.12, 5, 7, 0.8); return [fade(o, 0.3)]; };
const glock = (f) => { const o = mk(2.4); for (const [r, a, d] of [[1, 1, 0.55], [2.756, 0.30, 0.22], [5.40, 0.16, 0.09], [8.93, 0.07, 0.04]]) ring(o, f * r, a, d); tick(o, 0.1, 3, 11, 0.9); return [fade(o, 0.3)]; };
const bell = (f) => { const o = mk(5); for (const [r, a, d] of [[0.5, 0.42, 1.9], [1, 0.8, 1.7], [1.002, 0.3, 1.5], [1.5, 0.22, 1.0], [2, 0.65, 1.1], [2.52, 0.12, 0.6], [3.01, 0.26, 0.6], [4.17, 0.16, 0.36], [5.43, 0.10, 0.2], [6.8, 0.05, 0.1]]) ring(o, f * r, a, d); tick(o, 0.2, 9, 13, 0.4); return [fade(o, 0.8)]; };
const felt = (f) => { const o = mk(3); for (let s = 0; s < 2; s++) for (let n = 1; n < 10; n++) ring(o, f * (s ? 1.0011 : 1) * n * Math.sqrt(1 + 0.0004 * n * n), 1 / n ** 1.75, (1.15 / (1 + 0.42 * n)) * Math.min(1.6, 330 / f + 0.45)); tick(o, 0.35, 16, 5, 0.09); for (let i = 0; i < 90; i++) o[i] *= i / 90; return [fade(o, 0.4)]; };
function pluck(f, sec, bright, damp, seed) { // Karplus-Strong string
  const o = mk(sec), N = SR / f - 0.5, L = Math.floor(N), fr = N - L, d = new Float32Array(L + 1), R = rng(seed); let l = 0; for (let i = 0; i <= L; i++) { l += (R() * 2 - 1 - l) * bright; d[i] = l; } const pp = Math.floor(L * 0.28), e = d.slice(); for (let i = 0; i <= L; i++) d[i] = e[i] - 0.7 * e[(i + pp) % (L + 1)]; let mean = 0; for (const v of d) mean += v / (L + 1); for (let i = 0; i <= L; i++) d[i] -= mean;
  let p = 0, prev = 0; const M = L + 1; for (let i = 0; i < o.length; i++) { const a = d[p], b = d[(p + 1) % M], y = a * (1 - fr) + b * fr; o[i] = y; const v = damp * (0.5 * y + 0.5 * prev); prev = y; d[p] = v; p = (p + 1) % M; } return o; }
const harp = (f) => [fade(pluck(f, 2.6, 0.5, 0.9975, 3), 0.5)];
const bass = (f) => { const o = pluck(f, 1.8, 0.16, 0.992, 9); ring(o, f, 0.35, 0.5); return [fade(o, 0.4)]; };

// Held sounds loop without a seam: every partial completes a whole number of cycles in the loop.
function held(f, spec, voices, spread, seed, { vib = 0, noise = 0, len = 2, sr = 24000 } = {}) {
  const n = len * sr, R = rng(seed), ch = [new Float32Array(n), new Float32Array(n)], q = (x) => Math.round(x * len) / len; const T = new Float32Array(4096); for (let i = 0; i < 4096; i++) T[i] = Math.sin((i / 4096) * TAU);
  for (let v = 0; v < voices; v++) { const f0 = q(f + (voices > 1 ? (v / (voices - 1) - 0.5) * spread * f * 0.012 : 0)), pan = voices > 1 ? v / (voices - 1) : 0.5, vf = q(4.6 + R() * 0.9), vp = R() * TAU, vd = vib * f0 * 0.0058 / vf; const gl = Math.cos(pan * 1.57), gr = Math.sin(pan * 1.57); for (let h = 1; h < 40; h++) { const fh = f0 * h; if (fh > sr * 0.45) break; const a = spec(h, fh); if (a < 0.0015) continue; const ph = R(); for (let i = 0; i < n; i++) { const t = i / sr, y = T[((((fh * t + ph + (vd ? h * vd * T[((((vf * t) % 1) + vp / TAU) * 4096) & 4095] : 0)) % 1) + 1) * 4096) & 4095] * a; ch[0][i] += y * gl; ch[1][i] += y * gr; } } }
  if (noise) { let l = 0; for (let i = 0; i < n; i++) { l += (R() * 2 - 1 - l) * 0.2; const w = Math.min(1, i / 1200, (n - i) / 1200); ch[0][i] += l * noise * w; ch[1][i] += l * noise * w; } }
  const o = norm(ch, 0.8); o.sr = sr; o.loop = true; return o;
}
const form = (F) => (h, f) => { let a = 0; for (const [c, w, g] of F) a += g / (1 + ((f - c) / w) ** 2); return a / h ** 0.55; };
const strings = (f) => held(f, (h, x) => (1 / h ** 1.05) / (1 + (x / 2300) ** 2), 5, 0.9, 21, { vib: 0.7 });
const choir = (f) => held(f, form([[420, 130, 1], [900, 160, 0.42], [2500, 300, 0.09]]), 6, 1.2, 33, { vib: 1.1, noise: 0.02 });
const horn = (f) => held(f, (h, x) => (h === 1 ? 0.8 : 1 / h ** 1.1) / (1 + (x / 1500) ** 2.4), 3, 0.5, 45, { vib: 0.25 });
const flute = (f) => held(f, (h) => [0, 1, 0.30, 0.14, 0.05, 0.02][h] || 0, 1, 0, 57, { vib: 1.5, noise: 0.045 });

function noise(sec, fn, seed = 77) { const o = mk(sec), R = rng(seed), n = o.length; let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / SR, w = R() * 2 - 1, [lp, hp, g] = fn(t); a += (w - a) * lp; b += (a - b) * hp; o[i] = (a - b) * g; } return [o]; }
const sleigh = () => { const o = mk(0.42), R = rng(4); for (let k = 0; k < 9; k++) { const at = (R() * 0.05 * SR) | 0; for (let j = 0; j < 4; j++) ring(o, 4300 + R() * 5200, 0.2 * (1 - k * 0.06), 0.03 + R() * 0.045, SR, at); } return [fade(o, 0.1)]; };
const cymbal = () => { const [o] = noise(3.4, (t) => [0.95, 0.35, Math.exp(-t * 1.5) * (1 - Math.exp(-t * 600))], 88), R = rng(8); for (let i = 0; i < 26; i++) ring(o, 2200 + R() * 8000, 0.03, 0.3 + R() * 0.6); return [fade(o, 1)]; };
const boom = () => { const o = mk(1.9); let p = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; p += (36 + 74 * Math.exp(-t * 15)) / SR; o[i] = Math.sin(p * TAU) * Math.exp(-t * 2.7) * Math.min(1, t * 400); } const [n] = noise(1.9, (t) => [0.05 + 0.28 * Math.exp(-t * 9), 0.004, Math.exp(-t * 5) * 1.4], 91); for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * 1.5 + n[i]); return [fade(o, 0.4)]; };
const thump = () => { const o = mk(0.5); let p = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; p += (47 + 46 * Math.exp(-t * 32)) / SR; o[i] = Math.sin(p * TAU) * Math.exp(-t * 11) * Math.min(1, t * 300); } return [fade(o, 0.1)]; };
const timp = (f) => { const o = mk(1.8); for (const [r, a, d] of [[1, 1, 0.55], [1.5, 0.5, 0.35], [1.99, 0.3, 0.25], [2.44, 0.14, 0.16]]) ring(o, f * r, a, d); tick(o, 0.5, 14, 6, 0.12); return [fade(o, 0.4)]; };
const crackle = () => { const o = mk(6), R = rng(19); for (let k = 0; k < 150; k++) { const at = (R() ** 1 * (o.length - 3000)) | 0, a = 0.1 + R() ** 4 * 0.9; ring(o, 700 + R() * 3600, a, 0.0012 + R() * 0.004, SR, at); } let l = 0; for (let i = 0; i < o.length; i++) { l += ((R() * 2 - 1) - l) * 0.035; o[i] += l * 0.12 * Math.min(1, i / 4000, (o.length - i) / 4000); } const r = [o]; r.loop = true; return r; };
const wind = () => { const n = 8 * SR, o = mk(8), R = rng(29); let a = 0, b = 0; const x = 20000; const raw = new Float32Array(n + x); for (let i = 0; i < n + x; i++) { a += ((R() * 2 - 1) - a) * 0.06; b += (a - b) * 0.008; raw[i] = a - b; } for (let i = 0; i < n; i++) { const w = i < x ? i / x : 1; o[i] = raw[i] * Math.sqrt(w) + (i < x ? raw[n + i] * Math.sqrt(1 - w) : 0); } const r = [o]; r.loop = true; return r; };
const white = () => noise(1.5, () => [1, 0, 1], 31);
const pop = () => { const [o] = noise(0.16, (t) => [0.75 * Math.exp(-t * 30) + 0.1, 0.05, Math.exp(-t * 60)], 12); ring(o, 210, 0.5, 0.02); return [o]; };
const glass = () => { const o = mk(0.7), R = rng(41); for (let k = 0; k < 16; k++) ring(o, 2300 + R() * 6500, 0.3 * (0.4 + R()), 0.02 + R() * 0.07, SR, ((R() ** 2) * 0.12 * SR) | 0); tick(o, 0.8, 26, 3, 0.95); return [fade(o, 0.2)]; };
const crunch = () => { const o = mk(0.34), R = rng(52); for (let k = 0; k < 9; k++) { const at = ((k * 0.021 + R() * 0.014) * SR) | 0; let l = 0, g = 1; for (let i = at; i < o.length && g > 0.01; i++) { l += ((R() * 2 - 1) - l) * 0.38; o[i] += l * g * (0.4 + R() * 0.1) * (1 - k * 0.07); g *= 0.9972; } } return [fade(o, 0.05)]; };
const fuse = () => { const [o] = noise(1.0, (t) => [0.5, 0.2, (0.3 + 0.7 * Math.abs(Math.sin(t * 90))) * Math.min(1, t * 9)], 66); return [fade(o, 0.25)]; };

// name: [maker, loudness, notes to sample (null = unpitched)]
const span = (a, b, s) => Array.from({ length: Math.floor((b - a) / s) + 1 }, (_, i) => a + i * s);
export const KIT = { music: [music, 0.55, span(60, 100, 5)], harp: [harp, 0.6, span(43, 91, 6)], felt: [felt, 0.6, span(45, 87, 6)], bass: [bass, 0.8, span(28, 52, 6)], strings: [strings, 0.42, span(50, 86, 6)], glock: [glock, 0.42, span(72, 104, 8)], flute: [flute, 0.42, span(60, 90, 5)], sleigh: [sleigh, 0.5], thump: [thump, 1], boom: [boom, 1], pop: [pop, 0.9], glass: [glass, 0.6], crunch: [crunch, 0.8], white: [white, 0.6], crackle: [crackle, 0.7], wind: [wind, 0.9], fuse: [fuse, 0.4], bell: [bell, 0.55, span(50, 86, 9)], choir: [choir, 0.42, span(50, 82, 6)], horn: [horn, 0.45, span(45, 75, 6)], cymbal: [cymbal, 0.5], timp: [timp, 0.9, span(38, 50, 6)] };
export function build(name) { const [f, g, notes] = KIT[name], pack = (r) => { const sr = r.sr || SR, loop = r.loop; norm(r, g); return { ch: r, sr, loop }; }; return notes ? notes.map((m) => ({ m, ...pack(f(hz(m))) })) : [{ m: null, ...pack(f()) }]; }

// a small warm hall
export function hall(sr, sec = 2.3) { const n = (sec * sr) | 0, ch = [new Float32Array(n), new Float32Array(n)]; ch.forEach((o, c) => { const R = rng(100 + c * 37); let l = 0; for (let i = 0; i < n; i++) { const t = i / sr; l += ((R() * 2 - 1) - l) * (0.62 * Math.exp(-t * 1.5) + 0.05); o[i] = l * Math.exp(-t * 2.9) * Math.min(1, t * 90); } for (const [t, g] of [[0.011, 0.5], [0.019, 0.42], [0.031, 0.36], [0.047, 0.28], [0.063, 0.2]]) o[((t + c * 0.0037) * sr) | 0] += g * 0.5; }); return ch; }

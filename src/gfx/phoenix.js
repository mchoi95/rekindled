// The phoenix. An original bird built from painted feathers on a small skeleton, so it can grow
// a little with every street you light: coal-dark chick (0) to full flame (1).
// Two poses share one tail: 'perch' (side on, sitting) and 'fly' (wings spread, any heading).
import { GL } from './gl.js';
import { TAU, rnd, lin, rad, fill, stroke, clip, glow, ell, blend, mix } from './paint.js';
import { plume } from './pieces.js';

const DK = '#4a0f22';
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const col = GL.col;

export function paintPhoenix(A) {
  // downy silhouette: a round core edged with soft overlapping tufts
  const fluffy = (r0, seed, n = 30, len = 8, lean = 0.5) => { const R = rnd(seed), T = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + (R() - 0.5) * 0.1; T.push([a, len * (0.65 + R() * 0.7), lean * (Math.cos(a) > 0 ? 1 : -1) * (0.55 + 0.45 * Math.abs(Math.cos(a))), (TAU * r0 / n) * 0.95]); } return (g) => { g.moveTo(r0, 0); g.arc(0, 0, r0, 0, TAU); for (const [a, l, k, w] of T) { const cx = Math.cos(a), cy = Math.sin(a), tx = -cy, ty = cx, bx = cx * (r0 - 2.5), by = cy * (r0 - 2.5), ex = cx * (r0 + l) + tx * k * l, ey = cy * (r0 + l) + ty * k * l; g.moveTo(bx - tx * w, by - ty * w); g.quadraticCurveTo(cx * (r0 + l * 0.75) - tx * w * 0.6, cy * (r0 + l * 0.75) - ty * w * 0.6, ex, ey); g.quadraticCurveTo(cx * (r0 + l * 0.35) + tx * w * 0.9, cy * (r0 + l * 0.35) + ty * w * 0.9, bx + tx * w, by + ty * w); g.closePath(); } }; };
  const scallops = (c, r, cols, seed) => { const R = rnd(seed); for (let y = r; y > -r; y -= 8) for (let x = -r; x < r; x += 11) { const xx = x + ((Math.round((r - y) / 8) % 2) * 5.5), d = Math.hypot(xx, y) / r; if (d > 1) continue; c.strokeStyle = cols[(R() * cols.length) | 0]; c.lineWidth = 1.5; c.beginPath(); c.arc(xx, y - 4, 6, 0.25, Math.PI - 0.25); c.stroke(); } };
  // body and head: coal version and fire version
  A.add('bodyE', 120, 120, (c) => { const p = fluffy(43, 3, 28, 8); stroke(c, p, 'rgba(255,120,40,.55)', 9); stroke(c, p, '#1c0814', 6); fill(c, p, rad(c, 0, 0, 56, [[0, '#ff9a3a'], [0.34, '#c4502a'], [0.7, '#6d2430'], [1, '#3c1428']], 8, 6)); clip(c, p, () => { glow(c, 10, 10, 36, '#ff8a2e', 0.55); const R = rnd(8); c.lineCap = 'round'; for (let k = 0; k < 13; k++) { let x = (R() - 0.35) * 70, y = (R() - 0.35) * 80; c.strokeStyle = k % 3 ? '#ff8a2c' : '#ffd36b'; c.lineWidth = 1.4 + R() * 1.8; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (R() - 0.5) * 20; y += (R() - 0.3) * 14; c.lineTo(x, y); } c.stroke(); } scallops(c, 48, ['rgba(20,4,16,.5)', 'rgba(255,140,70,.28)'], 2); }); });
  A.add('bodyF', 120, 120, (c) => { const p = fluffy(44, 5, 30, 7); stroke(c, p, DK, 5.6); fill(c, p, rad(c, 0, 0, 62, [[0, '#ffe39a'], [0.3, '#ffab38'], [0.6, '#ee631d'], [1, '#a81a2a']], 15, 9)); clip(c, p, () => { scallops(c, 52, ['rgba(160,30,20,.36)', 'rgba(255,240,180,.5)', 'rgba(190,60,20,.3)'], 6); c.fillStyle = lin(c, -50, 0, 10, 0, ['rgba(120,10,40,.5)', 'rgba(120,10,40,0)']); c.fillRect(-60, -60, 80, 120); glow(c, 16, 10, 26, '#fff0b8', 0.4); }); });
  A.add('headE', 96, 96, (c) => { const p = fluffy(34, 9, 26, 6.5); stroke(c, p, 'rgba(255,120,40,.5)', 9); stroke(c, p, '#1c0814', 6); fill(c, p, rad(c, 0, 0, 44, [[0, '#ff9c44'], [0.36, '#c9552e'], [0.72, '#742a34'], [1, '#43172b']], 10, 9)); clip(c, p, () => { glow(c, 12, 12, 24, '#ff9a40', 0.45); const R = rnd(4); for (let k = 0; k < 7; k++) { let x = (R() - 0.6) * 50, y = (R() - 0.5) * 60; c.strokeStyle = '#ff9a3c'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 3; j++) { x += (R() - 0.5) * 16; y += (R() - 0.3) * 12; c.lineTo(x, y); } c.stroke(); } }); });
  A.add('headF', 96, 96, (c) => { const p = fluffy(34.5, 12, 26, 5); stroke(c, p, DK, 5.6); fill(c, p, rad(c, 0, 0, 46, [[0, '#ffe6a0'], [0.32, '#ffb23e'], [0.68, '#f26a20'], [1, '#b8222a']], 13, 9)); clip(c, p, () => { scallops(c, 38, ['rgba(190,60,20,.22)', 'rgba(255,245,200,.35)'], 3); glow(c, 13, 14, 15, '#ff8a5a', 0.65); }); });
  A.add('beak', 40, 32, (c) => { const p = (g) => { g.moveTo(-13, -9); g.bezierCurveTo(0, -11, 13, -5, 15, 7); g.bezierCurveTo(8, 4, 2, 6, -3, 8); g.quadraticCurveTo(-10, 8, -13, 5); g.closePath(); }; stroke(c, p, DK, 5); fill(c, p, lin(c, 0, -10, 0, 9, ['#ffe08a', '#e79a2a', '#a85a14'])); stroke(c, (g) => { g.moveTo(-12, 0); g.quadraticCurveTo(0, -2, 10, 3); }, 'rgba(80,20,20,.6)', 1.6); }, { ax: 0.2 });
  A.add('eye', 40, 40, (c) => { fill(c, ell(0, 0, 16, 17), DK); fill(c, ell(0, 0, 14.6, 15.6), rad(c, 0, 6, 18, ['#8a2c14', '#3a0d1c', '#1c0614'])); fill(c, ell(-4.6, -5.6, 5.2, 5.8), '#ffffff'); fill(c, ell(5, 5.4, 2.6), 'rgba(255,214,150,.9)'); });
  A.add('lid', 44, 26, (c) => { stroke(c, (g) => { g.moveTo(-14, -2); g.quadraticCurveTo(0, 10, 14, -2); }, DK, 5); });
  A.add('foot', 30, 26, (c) => { const p = (g) => { g.moveTo(0, -11); g.lineTo(0, 3); g.moveTo(0, 3); g.lineTo(-9, 8); g.moveTo(0, 3); g.lineTo(1, 9); g.moveTo(0, 3); g.lineTo(10, 7); }; stroke(c, p, DK, 7); stroke(c, p, '#f0a032', 3.6); }, { ay: 0.15 });
  A.add('neck', 128, 60, (c) => { const p = (g) => { g.moveTo(-64, -27); g.lineTo(64, -27); g.lineTo(64, 27); g.lineTo(-64, 27); g.closePath(); }; fill(c, p, lin(c, 0, -28, 0, 28, [[0, DK], [0.09, DK], [0.1, '#c93222'], [0.42, '#f98a2a'], [0.72, '#ffc956'], [0.9, '#ffe79a'], [0.91, DK], [1, DK]])); const R = rnd(3); for (let x = -60; x < 64; x += 8) for (let y = -19; y < 22; y += 9) stroke(c, (g) => g.arc(x + (y % 2) * 3, y, 5.4, -1.3, 1.3), R() < 0.5 ? 'rgba(160,30,20,.28)' : 'rgba(255,244,190,.4)', 1.4); });
  // feathers
  A.add('quill', 132, 34, (c) => plume(c, 128, 13, { top: '#ffc24c', mid: '#f7741c', tip: '#c21a24', edge: DK, ew: 3, rib: 2.2, seed: 3 }));
  A.add('quillG', 132, 34, (c) => plume(c, 128, 13, { top: '#fff0b4', mid: '#ffc658', tip: '#ff8a2a', edge: '#9a3416', ew: 2.4, rib: 2.4, seed: 4 }));
  A.add('covert', 76, 40, (c) => { const p = (g) => { g.moveTo(-36, 0); g.bezierCurveTo(-24, -19, 14, -21, 33, -7); g.quadraticCurveTo(38, 0, 33, 7); g.bezierCurveTo(14, 21, -24, 19, -36, 0); }; stroke(c, p, DK, 3.4); fill(c, p, lin(c, -36, 0, 36, 0, ['#ff9a2e', '#ef641d', '#c42c22'])); clip(c, p, () => { for (let i = 0; i < 12; i++) for (const s of [-1, 1]) stroke(c, (g) => { g.moveTo(-32 + i * 5.4, 0); g.quadraticCurveTo(-24 + i * 5.4, s * 8, -14 + i * 5.4, s * 17); }, i % 2 ? 'rgba(255,240,170,.42)' : 'rgba(150,20,20,.26)', 1.4); }); stroke(c, (g) => { g.moveTo(-34, 0); g.lineTo(24, 0); }, '#ffeeb0', 2); });
  A.add('ribbon', 256, 40, (c) => { const p = (g) => { g.moveTo(-126, 0); g.bezierCurveTo(-80, -13, 40, -19, 126, -7); g.lineTo(126, 7); g.bezierCurveTo(40, 19, -80, 13, -126, 0); }; stroke(c, p, DK, 3); fill(c, p, lin(c, -126, 0, 126, 0, ['#ffb23c', '#f8761e', '#dc3720', '#a5182e'])); clip(c, p, () => { for (let i = 0; i < 46; i++) for (const s of [-1, 1]) stroke(c, (g) => { g.moveTo(-124 + i * 5.6, 0); g.quadraticCurveTo(-116 + i * 5.6, s * 7, -104 + i * 5.6, s * 17); }, i % 3 ? 'rgba(255,230,150,.34)' : 'rgba(120,10,30,.35)', 1.5); }); stroke(c, (g) => { g.moveTo(-126, 0); g.lineTo(126, 0); }, '#fff2bd', 2.6); });
  A.add('tailEye', 76, 60, (c) => { const p = (g) => { g.moveTo(-34, 0); g.bezierCurveTo(-26, -24, 4, -30, 20, -16); g.quadraticCurveTo(28, -9, 36, 0); g.quadraticCurveTo(28, 9, 20, 16); g.bezierCurveTo(4, 30, -26, 24, -34, 0); }; stroke(c, p, DK, 3.4); fill(c, p, lin(c, -34, 0, 36, 0, ['#c93020', '#f4741f', '#ffb640'])); clip(c, p, () => { for (let i = 0; i < 13; i++) for (const s of [-1, 1]) stroke(c, (g) => { g.moveTo(-32 + i * 5, 0); g.quadraticCurveTo(-26 + i * 5, s * 12, -14 + i * 5, s * 26); }, 'rgba(255,240,180,.42)', 1.4); }); const h = (g) => { g.moveTo(17, 0); g.bezierCurveTo(8, -14, -12, -13, -12, 0); g.bezierCurveTo(-12, 13, 8, 14, 17, 0); }; fill(c, h, '#a51c34'); c.save(); c.translate(-1, 0); c.scale(0.66, 0.66); fill(c, h, '#ffd45e'); c.scale(0.5, 0.5); fill(c, h, '#fffbe2'); c.restore(); });
  A.add('heart', 56, 56, (c) => { glow(c, 0, 0, 28, '#ffffff', 0.7); const h = (g) => { g.moveTo(0, 13); g.bezierCurveTo(-12, 4, -13, -7, -6, -9); g.quadraticCurveTo(-1, -10, 0, -4); g.quadraticCurveTo(1, -10, 6, -9); g.bezierCurveTo(13, -7, 12, 4, 0, 13); }; fill(c, h, '#ffffff'); });
}

const N_TAIL = 15;
export class Phoenix {
  constructor(sprites, fx) {
    this.S = sprites; this.fx = fx; this.x = 0; this.y = 0; this.s = 1; this.rot = 0; this.dir = 1; this.g = 0; this.burn = 0; this.pose = 'perch';
    this.t = Math.random() * 9; this.flap = 0; this.flapV = 0; this.flapRate = 5.4; this.spread = 1; this.look = 0; this.lookY = 0; this.blink = 0; this.nextBlink = 2; this.happy = 0; this.alpha = 1; this.hop = 0; this.squash = 0; this.dim = 0; this.glow = 1;
    this.tail = Array.from({ length: 7 }, () => null); this.wind = 0; this.ground = 1e9; this.emitAcc = 0;
  }
  cheer(a = 1) { this.hop = Math.max(this.hop, a); this.happy = 1.1; }
  resetTail() { this.tail.fill(null); }

  // sizes at the current age
  shape() {
    const g = this.g, k = ss(0, 1, g);
    return {
      k, sc: this.s * mix(0.74, 1.12, k), headR: mix(29, 16, k), bx: mix(27, 28, k), by: mix(21, 38, k), tilt: mix(0.05, 0.42, k), neck: mix(-4, 34, ss(0.1, 1, g)), crest: mix(13, 44, k), crestN: 3 + Math.round(k * 3),
      wing: mix(15, 74, ss(0.05, 1, g)), tailL: mix(16, 215, ss(0.12, 1, g)), tailN: g < 0.12 ? 3 : g < 0.45 ? 3 : g < 0.75 ? 5 : 7, eye: mix(0.5, 0.29, ss(0, 0.9, k)), fire: ss(0.04, 0.36, g), span: mix(0.34, 1, ss(0.05, 1, g)),
    };
  }

  update(dt) {
    this.t += dt;
    const k = this.shape();
    this.nextBlink -= dt; if (this.nextBlink < 0) { this.blink = 0.16; this.nextBlink = 1.8 + Math.random() * 3.4; }
    this.blink = Math.max(0, this.blink - dt); this.happy = Math.max(0, this.happy - dt); this.hop = Math.max(0, this.hop - dt * 2.1);
    const ph = this.t * this.flapRate, f0 = this.flap; this.flap = Math.sin(ph) * 0.9 + Math.sin(ph * 2 + 0.6) * 0.16; this.flapV = (this.flap - f0) / Math.max(dt, 1e-3);
    // tail: loose chains that follow the body
    const base = this.tailBase(k), seg = (k.tailL * k.sc) / (N_TAIL - 1), steps = Math.max(1, Math.min(4, Math.round(dt / 0.0085))), h = dt / steps, perch = this.pose === 'perch';
    const bvx = this.lb && dt > 0 ? (base.x - this.lb.x) / dt : 0, bvy = this.lb && dt > 0 ? (base.y - this.lb.y) / dt : 0, sp = Math.hypot(bvx, bvy) / k.sc, wind = Math.min(1, sp / 420), aw = Math.atan2(-bvy, -bvx); this.lb = { x: base.x, y: base.y };
    for (let n = 0; n < k.tailN; n++) {
      let c = this.tail[n]; const o = k.tailN > 1 ? n / (k.tailN - 1) - 0.5 : 0, a0 = base.a + o * (perch ? 0.85 : 1.15);
      if (!c || Math.hypot(c[0].x - base.x, c[0].y - base.y) > 600 * k.sc) { c = this.tail[n] = Array.from({ length: N_TAIL }, (_, i) => ({ x: base.x + Math.cos(a0) * seg * i, y: base.y + Math.sin(a0) * seg * i, vx: 0, vy: 0 })); }
      if (!perch) { // in flight each segment eases toward the airflow, slower near the tip, so it streams and never knots
        const g = c.ang || (c.ang = c.map((p, i) => (i ? Math.atan2(p.y - c[i - 1].y, p.x - c[i - 1].x) : a0))), wr = (q) => Math.atan2(Math.sin(q), Math.cos(q)), a1 = base.a + o * mix(1.2, 0.72, wind), turn = wr(aw - a1) * wind * 0.8; c[0].x = base.x; c[0].y = base.y;
        for (let i = 1; i < N_TAIL; i++) { const u = i / (N_TAIL - 1), to = a1 + turn * u + o * 0.7 * Math.sin(u * 2.6) + Math.sin(this.t * 2.9 + n * 1.1 - i * 0.40) * (0.10 + 0.24 * u); g[i] += wr(to - g[i]) * (1 - Math.exp(-dt * mix(15, 4.2, u))); c[i].x = c[i - 1].x + Math.cos(g[i]) * seg; c[i].y = c[i - 1].y + Math.sin(g[i]) * seg; c[i].vx = c[i].vy = 0; }
        continue;
      }
      c.ang = null;
      for (let q = 0; q < steps; q++) {
        c[0].x = base.x; c[0].y = base.y;
        for (let i = 1; i < N_TAIL; i++) {
          const p = c[i], u = i / (N_TAIL - 1), sway = Math.sin(this.t * (perch ? 1.5 : 3.1) + n * 1.25 - i * 0.42) * 26 * k.sc * u;
          const gx = Math.cos(a0), gy = Math.sin(a0), pull = (1 - u) * 560 * k.sc;
          p.vx += (gx * pull - gy * sway + this.wind * k.sc) * h; p.vy += (gy * pull + gx * sway + (perch ? 210 : 46) * k.sc) * h;
          const d = Math.exp(-h * (perch ? 4.2 : 3.4)); p.vx *= d; p.vy *= d;
          const ox = p.x, oy = p.y; p.x += p.vx * h; p.y += p.vy * h;
          const e = c[i - 1]; let dx = p.x - e.x, dy = p.y - e.y; const L = Math.hypot(dx, dy) || 1; p.x = e.x + (dx / L) * seg; p.y = e.y + (dy / L) * seg;
          if (p.y > this.ground) p.y = this.ground;
          p.vx = mix(p.vx, (p.x - ox) / h, 0.5); p.vy = mix(p.vy, (p.y - oy) / h, 0.5);
        }
      }
    }
    // embers drifting off
    if (this.fx && this.alpha > 0.3) {
      this.emitAcc += dt * (3 + this.g * 12 + this.burn * 150) * (1 - this.dim);
      while (this.emitAcc > 1) { this.emitAcc--; this.shed(k); }
    }
  }
  shed(k) {
    const R = Math.random; let x = this.x + (R() - 0.5) * 50 * k.sc, y = this.y - R() * 60 * k.sc;
    if (this.pose === 'fly') { const s = (R() - 0.5) * 2, c = Math.cos(this.rot), n = Math.sin(this.rot), lx = s * 125 * k.span * k.sc, ly = (R() * 46 - 14) * k.sc; x = this.x + lx * c - ly * n; y = this.y + lx * n + ly * c; }
    if (R() < 0.45 && this.tail[0]) { const c = this.tail[(R() * k.tailN) | 0]; if (c) { const p = c[(R() * N_TAIL) | 0]; x = p.x; y = p.y; } }
    this.fx.ember(x, y, k.sc * (0.55 + this.burn * 0.75), this.burn);
  }
  tailBase(k) {
    if (this.pose === 'perch') { const b = this.bodyAt(k); return { x: b.x - this.dir * (k.bx * 0.72 + k.k * 4) * k.sc, y: b.y + k.by * 0.42 * k.sc, a: this.dir > 0 ? Math.PI - mix(0.5, -0.12, k.k) - (k.k > 0.2 ? 0.55 : 0) : mix(0.5, -0.12, k.k) + (k.k > 0.2 ? 0.55 : 0) }; }
    const c = Math.cos(this.rot), n = Math.sin(this.rot), ly = 36 * k.sc * mix(0.6, 1, k.k); return { x: this.x - ly * n, y: this.y + ly * c, a: this.rot + Math.PI / 2 };
  }
  bodyAt(k) { const breath = Math.sin(this.t * 2.1) * 0.8, h = Math.abs(Math.sin(this.hop * Math.PI * 1.5)) * this.hop * 26; return { x: this.x, y: this.y - (k.by * 0.94 + 7 + h - breath * 0.2) * k.sc }; }

  draw(gl) {
    const k = this.shape(); if (this.alpha <= 0.01) return;
    const live = 1 - this.dim;
    // light it throws around itself
    const pulse = 0.92 + 0.08 * Math.sin(this.t * 3.3) + 0.04 * Math.sin(this.t * 11), R = (120 + 150 * k.k + this.burn * 200) * k.sc, b = this.pose === 'perch' ? this.bodyAt(k) : this;
    gl.spr(this.S.glow, b.x, b.y, (R * 2) / 128, (R * 2) / 128, 0, col(1, 0.52, 0.18, (0.30 + 0.04 * k.k + 0.22 * this.burn) * pulse * live * this.alpha * this.glow, 1));
    if (this.pose === 'perch') this.drawPerch(gl, k); else this.drawFly(gl, k);
  }
  tint(m = 1, a = 1) { const d = this.dim; return col(m * mix(1, 0.34, d), m * mix(1, 0.30, d), m * mix(1, 0.38, d), a * this.alpha); }

  drawTail(gl, k) {
    const S = this.S, sc = k.sc, order = [0, 6, 1, 5, 2, 4, 3].filter((n) => n < k.tailN);
    for (const n of order) {
      const c = this.tail[n]; if (!c) continue;
      const w = mix(8.5, 11, k.k) * sc * (k.tailN === 7 && (n === 0 || n === 6) ? 0.85 : 1), pts = c.map((p, i) => { const u = i / (N_TAIL - 1); return { x: p.x, y: p.y, w: w * (0.55 + 0.75 * Math.sin(Math.min(1, u * 1.1) * Math.PI * 0.62)) }; });
      if (this.burn > 0.02) gl.strip(null, pts.map((p, i) => ({ x: p.x, y: p.y, w: p.w * (2.1 + this.burn * 2.2) * (0.8 + i * 0.03) })), col(1, 1, 1, this.burn * this.alpha * (1 - this.dim) * 0.95, 0.75), GL.fx(n * 0.13 + 0.05, 0.35 * this.burn, 0.5), true);
      gl.strip(S.ribbon, pts, (u) => this.tint(mix(1, 0.92, u)), 0);
      if (k.g !== 0 && this.g > 0.2) { const e = c[N_TAIL - 1], d = c[N_TAIL - 3], a = Math.atan2(e.y - d.y, e.x - d.x), es = sc * mix(0.24, 0.62, ss(0.2, 1, this.g)); gl.spr(S.tailEye, e.x, e.y, es, es, a, this.tint()); gl.spr(S.glow, e.x, e.y, es * 0.8, es * 0.8, 0, col(1, 0.6, 0.2, 0.3 * (1 - this.dim) * this.alpha, 1)); }
    }
  }
  feather(gl, spr, x, y, a, L, w, bend, tint) {
    const n = 5, pts = []; let px = x, py = y; for (let i = 0; i < n; i++) { const u = i / (n - 1), t = a + bend * u * u; if (i) { px += (Math.cos(t) * L) / (n - 1); py += (Math.sin(t) * L) / (n - 1); } pts.push({ x: px, y: py, w }); } gl.strip(spr, pts, tint);
  }
  face(gl, k, hx, hy, r, a, dir) {
    const S = this.S, q = (r * k.sc) / 37, c = Math.cos(a), n = Math.sin(a), at = (x, y) => [hx + (x * dir * c - y * n) * k.sc * (r / 23), hy + (x * dir * n + y * c) * k.sc * (r / 23)];
    // crest
    for (let i = 0; i < k.crestN; i++) { const u = k.crestN > 1 ? i / (k.crestN - 1) : 0, aa = -Math.PI / 2 - dir * mix(-0.15, 1.05, u) + a + Math.sin(this.t * 2.6 + i) * 0.06, L = k.crest * (1 - Math.abs(u - 0.4) * 0.5) * k.sc, [x, y] = at(-3 - u * 9, -13 + u * 5); this.feather(gl, i % 2 && this.g > 0.6 ? S.quillG : S.quill, x, y, aa, L, L * 0.17 + 1.2 * k.sc, -dir * 0.55, this.tint(1, 1)); }
    gl.spr(S.headE, hx, hy, q * dir, q, a, this.tint(1, 1 - ss(0.4, 1, k.fire))); if (k.fire > 0) gl.spr(S.headF, hx, hy, q * dir, q, a, this.tint(1, k.fire));
    const yb = 1 - ss(0.14, 0.32, this.g), [bx, by] = at(mix(mix(17.5, 15.5, k.k), 1.4, yb), mix(3.5, 7, yb)), bs = k.sc * (r / 23) * mix(0.5, 0.98, k.k); gl.spr(S.beak, bx, by, bs * dir * mix(1, 0.72, yb), bs, a + dir * yb * 0.55, this.tint());
    const [ex, ey] = at(mix(10.5, 5.6, ss(0.14, 0.32, this.g)) + this.look * 1.6, mix(-0.5, -2.4, k.k) + this.lookY), es = k.sc * k.eye; const shut = this.blink > 0 || this.happy > 0.25 || this.dim > 0.55;
    const young = 1 - ss(0.14, 0.32, this.g);
    if (young > 0.01) { // still facing us: two eyes and warm cheeks
      const [e2, f2] = at(-9.5 + this.look * 1.6, -0.5 + this.lookY), [c1, d1] = at(16, 7.5), [c2, d2] = at(-14, 7.5), t2 = this.tint(1, young);
      for (const [x, y] of [[c1, d1], [c2, d2]]) gl.spr(S.glow, x, y, k.sc * 0.2, k.sc * 0.16, 0, col(1, 0.42, 0.2, 0.75 * young * (1 - this.dim) * this.alpha, 0.7));
      if (shut) gl.spr(S.lid, e2, f2, es * dir * 0.88, es * (this.happy > 0.25 && this.dim < 0.5 ? -0.88 : 0.84), a, t2); else gl.spr(S.eye, e2, f2, es * dir * 0.92, es * 0.96, a, t2);
    }
    if (shut) gl.spr(S.lid, ex, ey, es * dir * 0.95, es * (this.happy > 0.25 && this.dim < 0.5 ? -0.95 : 0.9), a, this.tint()); else gl.spr(S.eye, ex, ey, es * dir, es, a, this.tint());
  }
  drawPerch(gl, k) {
    const S = this.S, sc = k.sc, b = this.bodyAt(k), d = this.dir, sq = 1 + this.squash;
    this.drawTail(gl, k);
    // little fire at the rear for the chick, whose tail is only a tuft
    if (this.g < 0.25 && this.dim < 0.9) gl.flame(b.x - d * k.bx * 0.95 * sc, b.y + 10 * sc, 22 * sc, 34 * sc, 0.31, 0.9 * (1 - this.dim) * this.alpha, 0.2, -d * 0.6);
    for (const o of [-8, 7]) gl.spr(S.foot, b.x + o * sc * d, b.y + k.by * 0.86 * sc, sc * 0.72 * d, sc * 0.72, 0, this.tint());
    const tl = k.tilt * d, bw = (k.bx * 2 * sc) / 100, bh = (k.by * 2 * sc) / 100;
    gl.spr(S.bodyE, b.x, b.y, bw * 1.05 * d * sq, bh * 1.05 / sq, tl, this.tint(1, 1 - ss(0.4, 1, k.fire))); if (k.fire > 0) gl.spr(S.bodyF, b.x, b.y, bw * 1.05 * d * sq, (bh * 1.05) / sq, tl, this.tint(1, k.fire));
    // neck
    const nx = b.x + d * (Math.sin(k.tilt) * k.by * 0.74 + 3) * sc, ny = b.y - Math.cos(k.tilt) * k.by * 0.66 * sc, bob = Math.sin(this.t * 2.1 + 0.7) * 1.1;
    const hx = nx + d * mix(1, 11, k.k) * sc, hy = ny - (k.neck + k.headR * 0.62 + bob) * sc;
    if (this.g > 0.2) { const pts = []; for (let i = 0; i <= 7; i++) { const u = i / 7, cx = nx + d * mix(-1, 17, k.k) * sc * Math.sin(u * Math.PI) * 0.7; pts.push({ x: mix(nx - d * 3 * sc, hx - d * 2 * sc, u) + (cx - nx) * 0.9, y: mix(ny + 11 * sc, hy + 4 * sc, u), w: mix(17, 10.5, Math.min(1, u * 1.15)) * mix(1.15, 1, k.k) * sc }); } if (d < 0) for (const p of pts) p.w = -p.w; gl.strip(S.neck, pts, this.tint(1, ss(0.2, 0.36, this.g))); }
    // heart-light in the chest
    const beat = 0.75 + 0.25 * Math.pow(Math.max(0, Math.sin(this.t * 3.1)), 6), hs = sc * mix(0.42, 0.62, k.k); gl.spr(S.heart, b.x + d * k.bx * 0.36 * sc, b.y - k.by * 0.05 * sc, hs, hs, tl * 0.5, col(1, 0.88, 0.55, beat * mix(0.9, 0.6, k.k) * (1 - this.dim * 0.8) * this.alpha, 0.8));
    // folded wing, long feathers under short ones
    const wx = b.x - d * k.bx * 0.18 * sc, wy = b.y - k.by * 0.42 * sc, open = this.hop * 0.75 + this.spread * 0 + Math.max(0, Math.sin(this.t * 0.7) - 0.96) * 4, base = (d > 0 ? Math.PI * 0.67 : Math.PI * 0.33) - d * 0.02;
    const m = this.g < 0.2 ? 3 : 6, L = k.wing * sc;
    for (let i = 0; i < m; i++) { const u = i / (m - 1); this.feather(gl, S.quill, wx - d * u * 3 * sc, wy + u * 8 * sc, base + d * (mix(-0.1, 0.42, u) + open * (0.5 + u)), L * mix(1.05, 0.72, u), L * 0.105 + 1.4 * sc, d * 0.18, this.tint(1 - u * 0.08)); }
    for (let r = 0; r < (this.g < 0.2 ? 1 : 2); r++) for (let i = 0; i < 5; i++) { const u = i / 4; this.feather(gl, S.covert, wx + d * (6 - u * 10 - r * 1) * sc, wy + (u * 12 - 5 - r * 4) * sc, base + d * (mix(-0.28, 0.5, u) + open * (0.4 + u)), L * (0.52 - r * 0.16), L * 0.105 + 1.6 * sc, d * 0.1, this.tint(1)); }
    this.face(gl, k, hx, hy, k.headR, d * (0.03 + this.lookY * 0.03) + Math.sin(this.t * 1.1) * 0.03, d);
    { const w = (1 - ss(0.18, 0.42, this.g)) * (1 - this.dim); if (w > 0.02) { gl.flame(hx, hy - k.headR * 0.86 * sc, 25 * sc, 40 * sc * w, 0.62, w * this.alpha, 0.35); gl.spr(S.glow, hx, hy - k.headR * 1.35 * sc, sc * 0.6, sc * 0.6, 0, col(1, 0.6, 0.2, 0.5 * w * this.alpha, 1)); } } // a candle flame for a crest
    if (this.burn > 0.02) for (let i = 0; i < 5; i++) gl.flame(b.x + (i - 2) * 15 * sc, b.y + 26 * sc, 56 * sc, (90 + 40 * Math.sin(i * 2.2)) * sc, i * 0.19, this.burn * 0.55 * this.alpha, 0.4);
    this.head = { x: hx, y: hy };
  }

  drawFly(gl, k) {
    const S = this.S, sc = k.sc, C = Math.cos(this.rot), N = Math.sin(this.rot), P = (x, y) => [this.x + (x * C - y * N) * sc, this.y + (x * N + y * C) * sc];
    this.drawTail(gl, k);
    const f = this.flap, sp = this.spread, lag = Math.max(-0.5, Math.min(0.5, -this.flapV * 0.032)), fold = 1 - Math.max(0, -f) * 0.10;
    for (const s of [-1, 1]) {
      const L = k.span, lift = mix(-0.62, 0.34, (1 - f) / 2);
      const a1 = lift - 0.12 + (1 - sp) * 1.7, a2 = a1 * 0.62 + 0.20 + (1 - sp) * 0.5, a3 = a1 * 0.55 - 0.16 - f * 0.26 + (1 - sp) * 1.1;
      const J = [[12, -13]]; const seg = [36 * L * fold, 48 * L * fold, 42 * L], an = [a1, a2, a3]; for (let i = 0; i < 3; i++) { const p = J[i]; J.push([p[0] + Math.cos(an[i]) * seg[i], p[1] + Math.sin(an[i]) * seg[i]]); }
      const F = (spr, x, y, a, len, w, bend, tint) => { const [px, py] = P(x * s, y); this.feather(gl, spr, px, py, this.rot + (s > 0 ? a : Math.PI - a), len * sc, w * sc, s * bend, tint); };
      const lerpJ = (i, u) => [mix(J[i][0], J[i + 1][0], u), mix(J[i][1], J[i + 1][1], u)];
      if (this.burn > 0.02) { // sheets of flame behind the feathers
        for (let i = 0; i < 9; i++) { const u = i / 8, [x, y] = u < 0.5 ? lerpJ(1, u * 2) : lerpJ(2, (u - 0.5) * 2), a = mix(1.55, a3 + 0.1, u * u), len = mix(74, 128, u) * L; const pts = []; for (let q = 0; q < 7; q++) { const v = q / 6, aa = a + lag * v, [px, py] = P((x + Math.cos(aa) * len * v) * s, y + Math.sin(aa) * len * v); pts.push({ x: px, y: py, w: (17 + 9 * Math.sin(v * 2.6)) * sc }); } gl.strip(null, pts, col(1, 1, 1, this.burn * this.alpha * 0.85, 0.75), GL.fx(i * 0.11 + (s > 0 ? 0.5 : 0), 0.3 * this.burn, 0.5), true); }
      }
      for (let i = 0; i < 4; i++) { const u = i / 3, [x, y] = lerpJ(0, u); F(S.quill, x, y, mix(1.75, 1.5, u) + lag * 0.4, mix(38, 52, u) * L, 9.5 * L + 1.5, 0.1 + lag * 0.4, this.tint(0.9)); }
      for (let i = 0; i < 8; i++) { const u = i / 7, [x, y] = lerpJ(1, u); F(S.quill, x, y, mix(1.5, 1.16, u) + a2 * 0.25 + lag * 0.5, mix(56, 74, u) * L, 9.4 * L + 1.4, 0.06 + lag * 0.5, this.tint(0.94 + (i % 2) * 0.06)); }
      for (let i = 0; i < 9; i++) { const u = i / 8, [x, y] = lerpJ(2, u); F(S.quill, x, y, mix(1.12, 0.02, Math.pow(u, 0.85)) + a3 * mix(0.4, 0.95, u) + lag * 0.7, mix(80, 98, Math.sin(u * 2.4)) * L, 9.2 * L + 1.4, -0.12 + lag * 0.6, this.tint(1)); }
      for (let r = 0; r < 2; r++) for (let i = 0; i < 13; i++) { const u = i / 12, z = u * 2.98, j = Math.min(2, z | 0), [x, y] = lerpJ(j, z - j); F(r ? S.covert : S.covert, x, y + 1 - r * 1.5, mix(1.68, 0.24, Math.pow(u, 1.4)) + an[j] * 0.5 + lag * 0.3, mix(36, 42, Math.sin(u * 3)) * (r ? 0.62 : 1) * L, (r ? 7.4 : 9.2) * L + 1.4, 0, this.tint(1)); }
      const lead = []; for (let i = 0; i < 3; i++) for (let q = 0; q < 3; q++) { const [x, y] = lerpJ(i, q / 3), [px, py] = P(x * s, y); lead.push({ x: px, y: py, w: mix(6.4, 3, (i * 3 + q) / 9) * L * sc + 0.6 * sc }); } { const [px, py] = P(J[3][0] * s, J[3][1]); lead.push({ x: px, y: py, w: 1.8 * L * sc }); }
      gl.strip(S.quillG, lead, this.tint(1));
    }
    // body along the heading, head at the front
    const [bx, by] = P(0, 6), bw = (mix(40, 46, k.k) * sc) / 100, bh = (mix(48, 86, k.k) * sc) / 100;
    gl.spr(S.bodyE, bx, by, bw, bh, this.rot, this.tint(1, 1 - ss(0.4, 1, k.fire))); if (k.fire > 0) gl.spr(S.bodyF, bx, by, bw, bh, this.rot, this.tint(1, k.fire));
    const [hx0, hy0] = P(0, 0), [cx, cy] = P(0, 2), beat = 0.8 + 0.2 * Math.sin(this.t * 6); void hx0; void hy0; gl.spr(S.heart, cx, cy, sc * 0.66, sc * 0.66, this.rot, col(1, 0.92, 0.62, beat * 0.6 * (1 - this.dim) * this.alpha, 0.8));
    const nl = mix(18, 40, k.k), [n0x, n0y] = P(0, -14), sway = Math.sin(this.t * 2.2) * 2, [n1x, n1y] = P(sway, -nl); if (this.g > 0.2) gl.strip(S.neck, [{ x: n0x, y: n0y, w: 13 * sc }, { x: (n0x + n1x) / 2, y: (n0y + n1y) / 2, w: 10.5 * sc }, { x: n1x, y: n1y, w: 9 * sc }], this.tint(1, ss(0.2, 0.36, this.g)));
    // the head turns so the face reads the right way up
    const h = this.rot, up = Math.cos(h), dir = Math.sin(h) >= -0.12 ? 1 : -1, tilt = dir > 0 ? (up > 0.6 ? h * 0.4 - 0.25 : h - Math.PI / 2) : (up > 0.6 ? h * 0.4 + 0.25 : h + Math.PI / 2), [hx, hy] = P(sway * 1.3, -nl - k.headR * 0.55);
    this.face(gl, k, hx, hy, k.headR * 1.02, tilt, dir);
    this.head = { x: hx, y: hy };
    if (this.burn > 0.4) { gl.spr(S.glow, bx, by, sc * 1.8, sc * 1.8, 0, col(1, 0.6, 0.22, (this.burn - 0.4) * 0.38 * this.alpha, 1)); }
  }
}

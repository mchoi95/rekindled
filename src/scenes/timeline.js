// Waiting, tweening and scheduling on scene time, so a slowed or stepped clock slows everything together.
import { ease } from '../gfx/particles.js';
export class Timeline {
  constructor() { this.t = 0; this.jobs = []; this.tw = []; }
  wait(s) { return new Promise((r) => this.jobs.push({ t: this.t + s, f: r })); }
  at(s, f) { this.jobs.push({ t: this.t + s, f }); }
  tween(o, to, d, e = 'out', delay = 0) { const k = { o, to, from: null, t0: this.t + delay, d: Math.max(d, 1e-4), e: ease[e] || ease.out }; this.tw.push(k); return this.wait(d + delay); }
  stop(o) { this.tw = this.tw.filter((k) => k.o !== o); }
  update(dt) {
    this.t += dt;
    this.tw = this.tw.filter((k) => { if (this.t < k.t0) return true; if (!k.from) { k.from = {}; for (const p in k.to) k.from[p] = k.o[p]; } const u = Math.min(1, (this.t - k.t0) / k.d), e = k.e(u); for (const p in k.to) k.o[p] = k.from[p] + (k.to[p] - k.from[p]) * e; return u < 1; });
    if (this.jobs.length) { const due = this.jobs.filter((j) => j.t <= this.t).sort((a, b) => a.t - b.t); if (due.length) { this.jobs = this.jobs.filter((j) => j.t > this.t); for (const j of due) j.f(); } }
  }
}

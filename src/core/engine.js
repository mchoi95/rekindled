// The match-three rules. No drawing, no DOM: the game and the simulator run this same file.
//
// Every turn returns a list of steps ('swap', 'clear', 'fall', 'deliver', 'train',
// 'creep', 'shuffle'). Clear steps carry timed events, so the view can play a feather
// streaking outwards or a chain of bursts exactly as the rules resolved it.
import { Rng } from './rng.js';
import { SCORE, SPAWN, RULES } from './balance.js';

export const GEM = 0, PRESENT = 1, CRACKER = 2;
export const PLAIN = 0, ROW = 1, COL = 2, BURST = 3, FLAME = 4;

let nextId = 1;
const mkPiece = (k, c, s = PLAIN, lk = 0) => ({ id: nextId++, k, c, s, lk, v: 0 });

const COLOR_CHARS = 'abcdef';

export class Board {
  constructor(level, seed) {
    this.level = level;
    this.rng = new Rng(seed);
    this.H = level.grid.length;
    this.W = level.grid[0].length;
    const n = (this.n = this.W * this.H);
    this.colors = level.colors;
    this.open = new Uint8Array(n);          // 1 = part of the board
    this.piece = new Array(n).fill(null);
    this.block = new Array(n).fill(null);   // { t:'drift'|'frost'|'lamp', hp }
    this.ice = new Uint8Array(n);
    this.exit = new Uint8Array(n);
    this.up = new Int16Array(n).fill(-1);   // next board cell above (skips gaps)
    this.train = (level.train || []).map(([r, c]) => r * this.W + c);
    this.movesLeft = level.moves;
    this.movesUsed = 0;
    this.score = 0;
    this.quiet = 0;
    this.got = { ice: 0, drift: 0, present: 0, frost: 0, lock: 0 };
    this.need = { score: 0, ice: 0, drift: 0, present: 0, frost: 0, lock: 0 };
    this.stats = { cascades: 0, specials: 0, shuffles: 0, maxCascade: 0, combos: 0 };
    this.creepHit = false;
    this.setup();
  }

  // ── set-up ────────────────────────────────────────────────────────────────
  setup() {
    const { level, W, H } = this;
    const fixed = [];
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      const i = r * W + c, ch = level.grid[r][c];
      if (ch === '_') continue;
      this.open[i] = 1;
      const col = COLOR_CHARS.indexOf(ch);
      if (ch >= '1' && ch <= '3') this.block[i] = { t: 'drift', hp: +ch };
      else if (ch === 'X') this.block[i] = { t: 'frost', hp: 1 };
      else if (ch === 'T') this.block[i] = { t: 'lamp', hp: 0, lit: false };
      else if (ch === 'P') { this.piece[i] = mkPiece(PRESENT, -1); this.piece[i].v = fixed.length % 4; fixed.push(i); }
      else if (ch === 'C') this.piece[i] = mkPiece(CRACKER, -1);
      else if (ch === 'L') this.piece[i] = mkPiece(GEM, -2, PLAIN, 1);
      else if (ch === 'M') this.piece[i] = mkPiece(GEM, -2, PLAIN, 2);
      else if (ch === '-') this.piece[i] = mkPiece(GEM, -2, ROW);
      else if (ch === '|') this.piece[i] = mkPiece(GEM, -2, COL);
      else if (ch === '*') this.piece[i] = mkPiece(GEM, -2, BURST);
      else if (ch === '@') this.piece[i] = mkPiece(GEM, -1, FLAME);
      else if (col >= 0) this.piece[i] = mkPiece(GEM, col);
      if (level.ice && level.ice[r][c] > '0') this.ice[i] = +level.ice[r][c];
    }
    for (let i = 0; i < this.n; i++) {
      if (!this.open[i]) continue;
      for (let j = i - W; j >= 0; j -= W) if (this.open[j]) { this.up[i] = j; break; }
      if (this.ice[i]) this.need.ice += this.ice[i];
      const b = this.block[i];
      if (b?.t === 'drift') this.need.drift += b.hp;
      if (this.piece[i]?.lk) this.need.lock += this.piece[i].lk;
    }
    const g = level.goal;
    if (!g.ice) this.need.ice = 0;
    if (!g.drift) this.need.drift = 0;
    if (!g.lock) this.need.lock = 0;
    this.need.present = g.present || 0;
    this.need.score = g.score || 0;
    this.need.frost = 0;
    this.presentsSpawned = this.piece.filter((p) => p?.k === PRESENT).length;
    if (g.present) {
      for (let c = 0; c < W; c++) {
        if (level.exits && level.exits[c] !== 'v') continue;
        for (let r = H - 1; r >= 0; r--) if (this.open[r * W + c]) { this.exit[r * W + c] = 1; break; }
      }
    }
    const start = this.piece.slice();
    for (let tries = 0; tries < 200; tries++) {
      for (let i = 0; i < this.n; i++) {
        if (!this.open[i] || this.block[i]) continue;
        const p = start[i];
        if (p && p.c !== -2) { this.piece[i] = p; continue; }
        const c = this.freeColor(i, start);
        this.piece[i] = p ? Object.assign({}, p, { c }) : mkPiece(GEM, c);
      }
      if (!this.findGroups().length && this.moves().length >= 3) break;
    }
  }

  // A colour that does not complete a run with cells already placed left/above (or fixed ones).
  freeColor(i, start) {
    const { W } = this, x = i % W;
    const at = (j) => { const p = this.piece[j]; return p && p.k === GEM ? p.c : -9; };
    for (let t = 0; t < 40; t++) {
      const c = this.rng.int(this.colors);
      if (x >= 2 && at(i - 1) === c && at(i - 2) === c) continue;
      if (i >= 2 * W && at(i - W) === c && at(i - 2 * W) === c) continue;
      return c;
    }
    return this.rng.int(this.colors);
  }

  clone() {
    const b = Object.create(Board.prototype);
    Object.assign(b, this);
    b.piece = this.piece.map((p) => p && { ...p });
    b.block = this.block.map((p) => p && { ...p });
    b.ice = this.ice.slice();
    b.got = { ...this.got };
    b.stats = { ...this.stats };
    b.rng = new Rng(this.rng.s);
    return b;
  }

  // ── queries ───────────────────────────────────────────────────────────────
  colorAt(i) { const p = this.piece[i]; return p && p.k === GEM && p.s !== FLAME ? p.c : -9; }
  canSwap(i) { const p = this.piece[i]; return !!p && !p.lk && !this.block[i]; }
  canFall(i) { return this.canSwap(i); }
  adjacent(a, b) {
    const W = this.W;
    return (Math.abs(a - b) === W) || (Math.abs(a - b) === 1 && ((a / W) | 0) === ((b / W) | 0));
  }

  lineAt(i, c) { // would colour c at i make a run?
    const { W, H } = this, x = i % W, y = (i / W) | 0;
    let l = 0, r = 0, u = 0, d = 0;
    while (x - l - 1 >= 0 && this.colorAt(i - l - 1) === c) l++;
    while (x + r + 1 < W && this.colorAt(i + r + 1) === c) r++;
    if (l + r >= 2) return true;
    while (y - u - 1 >= 0 && this.colorAt(i - (u + 1) * W) === c) u++;
    while (y + d + 1 < H && this.colorAt(i + (d + 1) * W) === c) d++;
    return u + d >= 2;
  }

  isValid(a, b) {
    if (!this.adjacent(a, b) || !this.canSwap(a) || !this.canSwap(b)) return false;
    const p = this.piece[a], q = this.piece[b];
    if (this.comboOf(p, q)) return true;
    if (p.k !== GEM && q.k !== GEM) return false;
    if (p.k === GEM && q.k === GEM && p.c === q.c) return false;
    this.piece[a] = q; this.piece[b] = p;
    const ok = (p.k === GEM && this.lineAt(b, p.c)) || (q.k === GEM && this.lineAt(a, q.c));
    this.piece[a] = p; this.piece[b] = q;
    return ok;
  }

  comboOf(p, q) {
    if (p.k !== GEM || q.k !== GEM) return null;
    if (p.s === FLAME && q.s === FLAME) return 'all';
    if (p.s === FLAME || q.s === FLAME) {
      const o = p.s === FLAME ? q : p;
      return o.s === BURST ? 'flame-burst' : o.s ? 'flame-feather' : 'flame';
    }
    if (p.s && q.s) {
      const bursts = (p.s === BURST) + (q.s === BURST);
      return bursts === 2 ? 'big-burst' : bursts === 1 ? 'cross3' : 'cross';
    }
    return null;
  }

  moves() {
    const { W, H } = this, out = [];
    for (let i = 0; i < this.n; i++) {
      if (!this.piece[i]) continue;
      if (i % W < W - 1 && this.isValid(i, i + 1)) out.push([i, i + 1]);
      if (i + W < W * H && this.isValid(i, i + W)) out.push([i, i + W]);
    }
    return out;
  }

  goalsLeft() {
    const n = this.need, g = this.got, L = this.level.goal;
    const out = {};
    if (n.score) out.score = Math.max(0, n.score - this.score);
    if (n.ice) out.ice = n.ice - g.ice;
    if (n.drift) out.drift = n.drift - g.drift;
    if (n.lock) out.lock = n.lock - g.lock;
    if (n.present) out.present = n.present - g.present;
    if (L.frost) out.frost = this.block.reduce((s, b) => s + (b?.t === 'frost' ? 1 : 0), 0);
    return out;
  }
  won() { if (this.level.endless) return false; const g = this.goalsLeft(); for (const k in g) if (g[k] > 0) return false; return true; }
  progress() { // 0..1, how warm the street is
    const g = this.goalsLeft(), n = this.need;
    let s = 0, m = 0;
    for (const k in g) {
      m++;
      if (k === 'frost') { const start = this.frostStart || (this.frostStart = Math.max(1, g.frost)); s += 1 - Math.min(1, g.frost / Math.max(start, g.frost)); }
      else s += 1 - g[k] / n[k];
    }
    return m ? s / m : 0;
  }

  // ── matching ──────────────────────────────────────────────────────────────
  findGroups() {
    const { W, H } = this, runs = [];
    const scan = (start, step, len) => {
      let s = 0;
      while (s < len) {
        const c = this.colorAt(start + s * step);
        let e = s + 1;
        if (c >= 0) while (e < len && this.colorAt(start + e * step) === c) e++;
        if (c >= 0 && e - s >= 3) {
          const cells = [];
          for (let k = s; k < e; k++) cells.push(start + k * step);
          runs.push({ c, cells, dir: step === 1 ? 'h' : 'v' });
        }
        s = e;
      }
    };
    for (let r = 0; r < H; r++) scan(r * W, 1, W);
    for (let c = 0; c < W; c++) scan(c, W, H);
    // merge runs that share a cell
    const groups = [];
    const owner = new Map();
    for (const run of runs) {
      let g = null;
      for (const i of run.cells) {
        const o = owner.get(i);
        if (o && o !== g) {
          if (!g) g = o;
          else { // join two groups through this run
            g.runs.push(...o.runs);
            for (const x of o.cells) { g.cells.add(x); owner.set(x, g); }
            groups.splice(groups.indexOf(o), 1);
          }
        }
      }
      if (!g) { g = { c: run.c, runs: [], cells: new Set() }; groups.push(g); }
      g.runs.push(run);
      for (const i of run.cells) { g.cells.add(i); owner.set(i, g); }
    }
    return groups;
  }

  // What a group makes, and where.
  award(g, prefer) {
    const long = g.runs.reduce((a, b) => (b.cells.length > a.cells.length ? b : a));
    const h = g.runs.some((r) => r.dir === 'h'), v = g.runs.some((r) => r.dir === 'v');
    let s = PLAIN;
    if (long.cells.length >= 5) s = FLAME;
    else if (h && v) s = BURST;
    else if (long.cells.length === 4) s = long.dir === 'h' ? ROW : COL;
    if (!s) return { s, at: -1 };
    let at = -1;
    if (prefer) for (const i of prefer) if (g.cells.has(i)) at = i;
    if (at < 0 && s === BURST) {
      const seen = new Set();
      for (const r of g.runs) for (const i of r.cells) { if (seen.has(i)) at = i; seen.add(i); }
    }
    if (at < 0) at = long.cells[long.cells.length >> 1];
    if (this.piece[at]?.lk) { // a frostbound piece stays put, so make the special beside it
      const free = [...g.cells].filter((i) => !this.piece[i].lk);
      if (!free.length) return { s: PLAIN, at: -1 };
      at = free[free.length >> 1];
    }
    return { s, at };
  }

  // ── one clear step: matches and activations spread through a time-ordered queue ──
  clearStep(groups, acts, cascade, prefer) {
    const { W, H } = this;
    const ev = [], creates = [], cleared = new Map(), hitBy = new Map(), queue = [];
    const mult = Math.min(SCORE.cascadeMax, 1 + (cascade - 1) * SCORE.cascadeStep);
    let src = 0, dur = 0;
    const add = (n, t, i) => { this.score += n * mult; ev.push({ t, e: 'score', i, n: n * mult }); };
    const once = (i, s) => { let set = hitBy.get(i); if (!set) hitBy.set(i, (set = new Set())); if (set.has(s)) return false; set.add(s); return true; };
    const post = (t, fn) => { queue.push({ t, fn }); };

    const hit = (i, t, s, cause) => {
      if (i < 0 || !this.open[i]) return;
      if (t > dur) dur = t;
      const b = this.block[i];
      if (b) {
        if (!once(i, s)) return;
        if (b.t === 'lamp') {
          b.hp++;
          ev.push({ t, e: 'lamp', i, hp: Math.min(b.hp, RULES.lampCharge) });
          if (b.hp === RULES.lampCharge) { b.lit = true; post(t + 220, (tt) => fire('lamp', i, tt)); }
          return;
        }
        b.hp--;
        ev.push({ t, e: 'block', i, bt: b.t, left: b.hp });
        if (b.t === 'drift') { this.got.drift++; add(SCORE.drift, t, i); }
        if (b.t === 'frost') { this.creepHit = true; this.got.frost++; add(SCORE.frost, t, i); }
        if (b.hp <= 0) this.block[i] = null;
        return;
      }
      const p = this.piece[i];
      if (!p || p.k === PRESENT || cleared.has(i)) return;
      if (p.lk) {
        if (!once(i, s)) return;
        p.lk--; this.got.lock++;
        ev.push({ t, e: 'lock', i, id: p.id, left: p.lk });
        add(SCORE.lock, t, i);
        return;
      }
      cleared.set(i, t);
      ev.push({ t, e: 'gem', i, id: p.id, c: p.c, s: p.s, k: p.k, cause });
      if (this.ice[i]) {
        this.ice[i]--; this.got.ice++;
        ev.push({ t: t + 30, e: 'ice', i, left: this.ice[i] });
        add(SCORE.ice, t, i);
      }
      if (p.k === CRACKER) {
        add(SCORE.cracker, t, i);
        const s2 = this.rng.chance(0.5) ? BURST : this.rng.chance(0.5) ? ROW : COL;
        creates.push({ i, t, piece: mkPiece(GEM, this.rng.int(this.colors), s2), from: [i], cracker: true });
        return;
      }
      if (cause !== 'match') add(SCORE.blastPiece, t, i);
      if (p.s && cause !== 'spent') {
        const kind = p.s === ROW ? 'row' : p.s === COL ? 'col' : p.s === BURST ? 'burst' : 'flame';
        post(t + 70, (tt) => fire(kind, i, tt, -1));
      }
    };

    const fire = (kind, i, t, color = -1) => {
      const s = ++src, x = i % W, y = (i / W) | 0;
      const rec = { t, e: 'fire', kind, i, c: color, targets: [] };
      ev.push(rec);
      const at = (cx, cy, tt) => { if (cx >= 0 && cy >= 0 && cx < W && cy < H) { const j = cy * W + cx; post(tt, (q) => hit(j, q, s, kind)); } };
      const row = (yy, lag) => { for (let d = 0; d < W; d++) { at(x - d, yy, t + lag + d * 34); if (d) at(x + d, yy, t + lag + d * 34); } };
      const col = (xx, lag) => { for (let d = 0; d < H; d++) { at(xx, y - d, t + lag + d * 34); if (d) at(xx, y + d, t + lag + d * 34); } };
      const diamond = (R) => { for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const d = Math.abs(dx) + Math.abs(dy); if (d <= R) at(x + dx, y + dy, t + d * 38); } };
      const seek = (c) => {
        const list = [];
        for (let j = 0; j < this.n; j++) if (this.colorAt(j) === c && !cleared.has(j)) list.push(j);
        return this.rng.shuffle(list);
      };
      if (kind === 'row') row(y, 0);
      else if (kind === 'col') col(x, 0);
      else if (kind === 'burst') diamond(RULES.burstRadius);
      else if (kind === 'big-burst') diamond(RULES.bigBurstRadius);
      else if (kind === 'cross') { row(y, 0); col(x, 0); }
      else if (kind === 'cross3') for (const k of [0, -1, 1]) { if (y + k >= 0 && y + k < H) row(y + k, Math.abs(k) * 60); if (x + k >= 0 && x + k < W) col(x + k, Math.abs(k) * 60); }
      else if (kind === 'flame' || kind === 'flame-feather' || kind === 'flame-burst') {
        if (color < 0) { // set off by another blast: take the most common colour
          const n = new Array(6).fill(0);
          for (let j = 0; j < this.n; j++) { const c = this.colorAt(j); if (c >= 0 && !cleared.has(j)) n[c]++; }
          color = n.indexOf(Math.max(...n)); rec.c = color;
        }
        const list = seek(color);
        rec.targets = list.map((j, k) => ({ i: j, t: t + 160 + k * 42 }));
        if (kind === 'flame') for (const g of rec.targets) post(g.t, (q) => hit(g.i, q, s, 'flame'));
        else {
          const end = t + 160 + list.length * 42 + 180;
          list.forEach((j, k) => {
            const p = this.piece[j];
            const ns = kind === 'flame-burst' ? BURST : this.rng.chance(0.5) ? ROW : COL;
            post(rec.targets[k].t, (q) => { if (p.s === PLAIN) p.s = ns; ev.push({ t: q, e: 'convert', i: j, id: p.id, s: p.s }); });
            post(end + k * 85, (q) => hit(j, q, s, 'flame'));
          });
        }
      } else if (kind === 'all') {
        const s2 = ++src;
        for (let j = 0; j < this.n; j++) {
          const jx = j % W, jy = (j / W) | 0, tt = t + 420 + Math.hypot(jx - x, jy - y) * 70;
          post(tt, (q) => { hit(j, q, s, 'all'); });
          if (this.block[j] || this.piece[j]?.lk || this.ice[j] > 1) post(tt + 160, (q) => {
            if (this.block[j] || this.piece[j]?.lk) hit(j, q, s2, 'all');
            else if (this.ice[j]) { this.ice[j]--; this.got.ice++; ev.push({ t: q, e: 'ice', i: j, left: this.ice[j] }); add(SCORE.ice, q, j); }
          });
        }
      } else if (kind === 'lamp') {
        const list = this.lampTargets(cleared);
        rec.targets = list.map((j, k) => ({ i: j, t: t + 380 + k * 70 }));
        for (const g of rec.targets) post(g.t, (q) => hit(g.i, q, s, 'lamp'));
        const b = this.block[i];
        post(t + 400, () => { if (b) b.hp = 0; ev.push({ t: t + 400, e: 'lamp', i, hp: 0 }); });
      }
    };

    // matches
    for (const g of groups) {
      const s = ++src, a = this.award(g, prefer), cells = [...g.cells];
      const pts = a.s === FLAME ? SCORE.match5 : a.s === BURST ? SCORE.matchLT : a.s ? SCORE.match4 : SCORE.match3;
      add(pts, 0, a.at >= 0 ? a.at : cells[cells.length >> 1]);
      ev.push({ t: 0, e: 'match', cells, c: g.c, s: a.s, at: a.at });
      const near = new Set();
      for (const i of cells) {
        const locked = this.piece[i].lk;
        hit(i, 0, s, 'match');
        if (locked) continue;
        const x = i % W;
        for (const j of [i - W, i + W, x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1])
          if (j >= 0 && j < this.n && !g.cells.has(j) && (this.block[j] || this.piece[j]?.k === CRACKER)) near.add(j);
      }
      for (const j of near) hit(j, 60, s, 'near');
      if (a.s) {
        const p = mkPiece(GEM, a.s === FLAME ? -1 : g.c, a.s);
        creates.push({ i: a.at, t: 0, piece: p, from: cells });
        this.stats.specials++;
      }
    }
    // direct activations (combos and the firework finale)
    for (const a of acts) {
      if (a.spend) for (const i of a.spend) hit(i, a.t || 0, ++src, 'spent');
      if (a.kind === 'touch') post(a.t, (q) => hit(a.i, q, ++src, 'finale'));
      else post(a.t || 0, (q) => fire(a.kind, a.i, q, a.c ?? -1));
    }
    while (queue.length) {
      let k = 0;
      for (let j = 1; j < queue.length; j++) if (queue[j].t < queue[k].t) k = j;
      const q = queue[k];
      queue[k] = queue[queue.length - 1]; queue.pop();
      q.fn(q.t);
    }
    for (const i of cleared.keys()) this.piece[i] = null;
    for (const c of creates) if (!this.piece[c.i] && !this.block[c.i]) this.piece[c.i] = c.piece; else c.dead = true;
    ev.sort((a, b) => a.t - b.t);
    return { type: 'clear', cascade, events: ev, creates: creates.filter((c) => !c.dead), dur, count: cleared.size };
  }

  lampTargets(cleared) {
    const goal = [], plain = [];
    for (let j = 0; j < this.n; j++) {
      if (!this.open[j]) continue;
      const b = this.block[j], p = this.piece[j];
      if (b) { if (b.t !== 'lamp') goal.push(j); continue; }
      if (!p || cleared.has(j) || p.k === PRESENT) continue;
      if (p.lk || this.ice[j]) goal.push(j);
      else if (p.k === GEM && p.s !== FLAME) {
        // clearing directly under a present also helps
        const u = this.up[j];
        if (u >= 0 && this.piece[u]?.k === PRESENT) goal.push(j); else plain.push(j);
      }
    }
    this.rng.shuffle(goal); this.rng.shuffle(plain);
    return goal.concat(plain).slice(0, RULES.lampSparks);
  }

  // ── gravity ───────────────────────────────────────────────────────────────
  spawnPiece(i) {
    const onBoard = this.piece.reduce((s, p) => s + (p?.k === PRESENT ? 1 : 0), 0);
    const left = this.need.present - this.presentsSpawned;
    const max = this.level.presentsAtOnce || 2;
    if (left > 0 && onBoard < max && (this.level.anyColumn || this.columnReaches(i)) && (onBoard === 0 || this.rng.chance(SPAWN.presentChance))) {
      const p = mkPiece(PRESENT, -1); p.v = this.presentsSpawned++ % 4;
      return p;
    }
    if (this.level.crackers && this.rng.chance(SPAWN.crackerChance)
      && this.piece.reduce((s, p) => s + (p?.k === CRACKER ? 1 : 0), 0) < SPAWN.crackerMax) return mkPiece(CRACKER, -1);
    if (this.rng.chance(SPAWN.cascadeKindness)) {
      const { W } = this, x = i % W, near = [];
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1]) if (j >= 0) { const c = this.colorAt(j); if (c >= 0) near.push(c); }
      if (near.length) return mkPiece(GEM, this.rng.pick(near));
    }
    return mkPiece(GEM, this.rng.int(this.colors));
  }
  columnReaches(i) {
    const c = i % this.W;
    for (let j = c; j < this.n; j += this.W) if (this.exit[j]) return true;
    return false;
  }

  shadowed(i) { // nothing can ever drop straight into this cell
    let j = this.up[i];
    while (j >= 0) {
      if (this.block[j] || this.piece[j]?.lk) return true;
      if (this.piece[j]) return false;
      j = this.up[j];
    }
    return false;
  }

  fallStep() {
    const { W, H } = this, paths = new Map(), spawned = [];
    let tick = 0;
    const go = (p, from, to) => {
      let path = paths.get(p.id);
      if (!path) paths.set(p.id, (path = [[tick, from % W, (from / W) | 0]]));
      const last = path[path.length - 1];
      if (last[0] < tick) path.push([tick, last[1], last[2]]);
      path.push([tick + 1, to % W, (to / W) | 0]);
      this.piece[to] = p; this.piece[from] = null;
    };
    for (; tick < 120; tick++) {
      let any = false;
      const moved = new Set();
      for (let i = this.n - 1; i >= 0; i--) {
        if (!this.open[i] || this.piece[i] || this.block[i]) continue;
        const u = this.up[i];
        if (u < 0) {
          const p = this.spawnPiece(i), y = (i / W) | 0;
          paths.set(p.id, [[0, i % W, y - 1 - tick], [tick + 1, i % W, y]]);
          this.piece[i] = p; moved.add(p.id); spawned.push(p); any = true;
        } else if (this.piece[u] && this.canFall(u) && !moved.has(this.piece[u].id)) {
          const p = this.piece[u];
          go(p, u, i); moved.add(p.id); any = true;
        }
      }
      for (let i = this.n - 1; i >= W; i--) {
        if (!this.open[i] || this.piece[i] || this.block[i] || !this.shadowed(i)) continue;
        const x = i % W, opts = [];
        for (const d of [-1, 1]) {
          if (x + d < 0 || x + d >= W) continue;
          const j = i - W + d;
          if (!this.open[j] || !this.piece[j] || !this.canFall(j) || moved.has(this.piece[j].id)) continue;
          const below = i + d; // the donor must be resting
          if (this.open[below] && !this.piece[below] && !this.block[below]) continue;
          opts.push(j);
        }
        if (opts.length) {
          const j = opts.length > 1 ? this.rng.pick(opts) : opts[0], p = this.piece[j];
          go(p, j, i); moved.add(p.id); any = true;
        }
      }
      if (!any) break;
    }
    if (!paths.size) return null;
    return { type: 'fall', paths: [...paths].map(([id, path]) => ({ id, path })), spawned: spawned.map((p) => ({ ...p })), ticks: tick };
  }

  deliverStep() {
    if (!this.need.present) return null;
    const list = [];
    for (let i = 0; i < this.n; i++) if (this.exit[i] && this.piece[i]?.k === PRESENT) {
      const p = this.piece[i];
      list.push({ i, id: p.id, v: p.v });
      this.piece[i] = null; this.got.present++; this.score += SCORE.present;
    }
    return list.length ? { type: 'deliver', list, n: SCORE.present } : null;
  }

  // Fall, deliver, match, repeat until the board is still.
  settle(steps, cascade) {
    for (let guard = 0; guard < 60; guard++) {
      for (;;) {
        const f = this.fallStep(); if (f) steps.push(f);
        const d = this.deliverStep(); if (d) steps.push(d); else break;
      }
      const groups = this.findGroups();
      if (!groups.length) break;
      cascade++;
      this.stats.cascades++;
      this.stats.maxCascade = Math.max(this.stats.maxCascade, cascade);
      steps.push(this.clearStep(groups, [], cascade, null));
    }
    return cascade;
  }

  // ── a player's turn ───────────────────────────────────────────────────────
  play(a, b) {
    if (!this.isValid(a, b)) return { ok: false, steps: [{ type: 'swap', a, b, ok: false }] };
    const steps = [{ type: 'swap', a, b, ok: true }];
    this.movesLeft--; this.movesUsed++;
    this.creepHit = false;
    const first = this.openMove(a, b);
    steps.push(first);
    let cascade = this.settle(steps, 1);
    if (!this.won()) this.endOfTurn(steps, cascade);
    return { ok: true, steps };
  }

  openMove(a, b) { // swap and resolve the first clear
    const p = this.piece[a], q = this.piece[b], combo = this.comboOf(p, q);
    this.piece[a] = q; this.piece[b] = p; // p now sits at b, where the finger went
    if (!combo) return this.clearStep(this.findGroups(), [], 1, [a, b]);
    this.stats.combos++;
    let act;
    if (combo === 'flame') {
      const other = p.s === FLAME ? q : p, at = p.s === FLAME ? b : a;
      act = { kind: 'flame', i: at, c: other.c, spend: [at] };
    } else if (combo === 'flame-feather' || combo === 'flame-burst') {
      const other = p.s === FLAME ? q : p, at = p.s === FLAME ? b : a, oi = at === b ? a : b;
      other.s = PLAIN; // it is spent as the seed; converted with the rest
      act = { kind: combo, i: at, c: other.c, spend: [at] };
      void oi;
    } else act = { kind: combo, i: b, c: p.c, spend: [a, b] };
    act.combo = true;
    const step = this.clearStep([], [act], 1, null);
    step.combo = combo; step.at = b;
    return step;
  }

  endOfTurn(steps, cascade) {
    if (this.train.length) {
      const t = this.trainStep();
      if (t) { steps.push(t); cascade = this.settle(steps, cascade); }
    }
    if (this.won()) return;
    const c = this.creepStep(); if (c) steps.push(c);
    if (!this.moves().length) { const s = this.shuffleStep(); if (s) steps.push(s); }
  }

  trainStep() {
    const T = this.train, ps = T.map((i) => this.piece[i]);
    if (ps.some((p, k) => (p && p.lk) || this.block[T[k]])) return null;
    const moves = [];
    for (let k = 0; k < T.length; k++) {
      const to = T[(k + 1) % T.length];
      this.piece[to] = ps[k];
      if (ps[k]) moves.push({ id: ps[k].id, from: T[k], to, wrap: k === T.length - 1 && !this.adjacent(T[k], to) });
    }
    return { type: 'train', moves };
  }

  creepStep() {
    const cells = [];
    for (let i = 0; i < this.n; i++) if (this.block[i]?.t === 'frost') cells.push(i);
    if (!cells.length) return null;
    if (this.creepHit) { this.quiet = 0; return null; }
    if (++this.quiet < RULES.creepEvery || cells.length >= RULES.creepCap) return null;
    this.quiet = 0;
    const { W } = this, opts = [];
    for (const i of cells) {
      const x = i % W;
      for (const j of [i - W, i + W, x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1]) {
        if (j < 0 || j >= this.n || !this.open[j] || this.block[j] || this.train.includes(j)) continue;
        const p = this.piece[j];
        if (p && p.k === GEM && !p.s && !p.lk) opts.push([i, j]);
      }
    }
    if (!opts.length) return null;
    const [from, to] = this.rng.pick(opts), p = this.piece[to];
    this.piece[to] = null;
    this.block[to] = { t: 'frost', hp: 1 };
    return { type: 'creep', from, to, id: p.id };
  }

  shuffleStep() {
    this.stats.shuffles++;
    const idx = [];
    for (let i = 0; i < this.n; i++) { const p = this.piece[i]; if (p && p.k === GEM && !p.lk) idx.push(i); }
    const orig = idx.map((i) => this.piece[i]);
    let recolor = false;
    for (let t = 0; t < 400; t++) {
      const list = this.rng.shuffle(orig.slice());
      if (t > 150) { recolor = true; for (const p of list) if (p.s !== FLAME) p.c = this.rng.int(this.colors); }
      idx.forEach((i, k) => { this.piece[i] = list[k]; });
      if (!this.findGroups().length && this.moves().length) break;
    }
    return { type: 'shuffle', recolor, moves: idx.map((i) => ({ id: this.piece[i].id, to: i, c: this.piece[i].c })) };
  }

  giveMoves(n) { this.movesLeft += n; this.gifted = true; }

  // ── firework finale: every leftover move becomes a special, then they all go off ──
  finaleArm() {
    const plain = [];
    for (let i = 0; i < this.n; i++) { const p = this.piece[i]; if (p && p.k === GEM && !p.s && !p.lk) plain.push(i); }
    this.rng.shuffle(plain);
    const list = [];
    const count = this.movesLeft;
    for (let k = 0; k < count; k++) {
      this.score += SCORE.leftoverMove;
      const i = plain[k];
      if (i == null) { list.push({ i: -1 }); continue; }
      const s = this.rng.chance(SPAWN.finaleBurst) ? BURST : this.rng.chance(0.5) ? ROW : COL;
      this.piece[i].s = s;
      list.push({ i, id: this.piece[i].id, s });
    }
    this.movesLeft = 0;
    return { type: 'arm', list, n: SCORE.leftoverMove };
  }
  finaleBoom() { // returns steps, or null when nothing is left to set off
    const sp = [];
    for (let i = 0; i < this.n; i++) if (this.piece[i]?.s) sp.push(i);
    if (!sp.length) return null;
    this.rng.shuffle(sp);
    const steps = [this.clearStep([], sp.map((i, k) => ({ kind: 'touch', i, t: k * 110 })), 1, null)];
    this.settle(steps, 1);
    return steps;
  }

  stars() {
    if (!this.won()) return 0;
    return this.score >= this.level.stars[1] ? 3 : this.score >= this.level.stars[0] ? 2 : 1;
  }
}

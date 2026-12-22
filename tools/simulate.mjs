// node tools/simulate.mjs [--games 500] [--levels 1-30] [--bots random,casual,keen] [--json out.json] [--moves N]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Board } from '../src/core/engine.js';
import { LEVELS } from '../src/core/levels.js';
import { BOTS } from '../src/core/bots.js';
import { RULES } from '../src/core/balance.js';
import { Rng } from '../src/core/rng.js';

function game(level, bot, seed, cap) {
  const L = cap ? { ...level, moves: cap } : level;
  const b = new Board(L, seed), rng = new Rng(seed ^ 0x9e3779b9);
  let choice = 0, turns = 0, deadTurns = 0;
  while (b.movesLeft > 0 && !b.won()) {
    const m = b.moves();
    if (!m.length) return { stuck: true };
    choice += m.length; turns++;
    const p0 = b.progress();
    const r = b.play(...BOTS[bot](b, m, rng));
    if (!r.ok) throw new Error('bot chose an illegal move');
    if (b.progress() <= p0) deadTurns++;
  }
  const won = b.won(), used = b.movesUsed, left = b.movesLeft, progress = b.progress(), raw = b.score;
  const stats = { ...b.stats }; let gift = won; // would the phoenix's free moves have rescued this one?
  if (!won) { b.giveMoves(RULES.giftMoves); while (b.movesLeft > 0 && !b.won()) { const m = b.moves(); if (!m.length) return { stuck: true }; b.play(...BOTS[bot](b, m, rng)); } gift = b.won(); return { won, gift, used, left, progress, raw, score: raw, stars: 0, choice: choice / turns, dead: deadTurns / turns, ...stats }; }
  if (won) { b.finaleArm(); for (let k = 0; k < 40 && b.finaleBoom(); k++); }
  return { won, gift, used, left, progress, raw, score: b.score, stars: b.stars(), choice: choice / turns, dead: deadTurns / turns, ...stats };
}

const q = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);

if (!isMainThread) {
  parentPort.on('message', ({ id, bot, games, cap }) => {
    const L = LEVELS[id - 1], rs = [];
    let stuck = 0, first = null;
    for (let k = 0; k < games; k++) {
      try { const r = game(L, bot, id * 100003 + k * 7919 + 17, cap); if (r.stuck) stuck++; else rs.push(r); }
      catch (e) { first = first || `seed ${k}: ${e.stack}`; }
    }
    const w = rs.filter((r) => r.won);
    parentPort.postMessage({
      id, bot, games, stuck, error: first, win: w.length / games, gift: rs.filter((r) => r.gift).length / games,
      used: mean(w.map((r) => r.used)), u50: q(w.map((r) => r.used), 0.5), u80: q(w.map((r) => r.used), 0.8), u95: q(w.map((r) => r.used), 0.95), left: mean(w.map((r) => r.left)),
      failAt: mean(rs.filter((r) => !r.won).map((r) => r.progress)),
      near: rs.filter((r) => !r.won && r.progress > 0.85).length / Math.max(1, rs.length - w.length),
      s25: q(w.map((r) => r.score), 0.25), s50: q(w.map((r) => r.score), 0.5), s75: q(w.map((r) => r.score), 0.75),
      star2: w.filter((r) => r.stars >= 2).length / Math.max(1, w.length), star3: w.filter((r) => r.stars === 3).length / Math.max(1, w.length),
      cascades: mean(rs.map((r) => r.cascades / r.used)), specials: mean(rs.map((r) => r.specials)), combos: mean(rs.map((r) => r.combos)),
      shuffles: mean(rs.map((r) => r.shuffles)), choice: mean(rs.map((r) => r.choice)), dead: mean(rs.map((r) => r.dead)), maxC: mean(rs.map((r) => r.maxCascade)),
    });
  });
} else {
  const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
  const games = +arg('games', 500), cap = +arg('moves', 0), bots = arg('bots', 'random,casual,keen').split(',');
  const ids = arg('levels', '1-30').split(',').flatMap((s) => { const [a, b] = s.split('-').map(Number); return Array.from({ length: (b || a) - a + 1 }, (_, k) => a + k); });
  const jobs = ids.flatMap((id) => bots.map((bot) => ({ id, bot, games, cap }))), out = [], total = jobs.length;
  const t0 = Date.now();
  await Promise.all(Array.from({ length: Math.min(cpus().length, total) }, () => new Promise((res, rej) => {
    const w = new Worker(fileURLToPath(import.meta.url));
    const next = () => { const j = jobs.shift(); if (j) w.postMessage(j); else { w.terminate(); res(); } };
    w.on('message', (r) => { out.push(r); next(); });
    w.on('error', rej); next();
  })));
  out.sort((a, b) => a.id - b.id || bots.indexOf(a.bot) - bots.indexOf(b.bot));
  const pc = (x) => (x * 100).toFixed(0).padStart(4) + '%';
  console.log('lvl bot      win  +gift  used 50/80/95  left  fail@ near  2*   3*    s25/s50/s75            casc  spec comb shuf choice dead');
  for (const r of out) console.log(
    String(r.id).padStart(2), r.bot.padEnd(7), pc(r.win), pc(r.gift), r.used.toFixed(1).padStart(6), `${r.u50}/${r.u80}/${r.u95}`.padStart(9), r.left.toFixed(1).padStart(5), pc(r.failAt), pc(r.near), pc(r.star2), pc(r.star3),
    `${r.s25}/${r.s50}/${r.s75}`.padStart(22), r.cascades.toFixed(2).padStart(5), r.specials.toFixed(1).padStart(5), r.combos.toFixed(1).padStart(4), r.shuffles.toFixed(2).padStart(4), r.choice.toFixed(1).padStart(5), pc(r.dead), r.stuck ? 'STUCK ' + r.stuck : '', r.error || '');
  console.log(`${total * games} games in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  const o = arg('json'); if (o) writeFileSync(o, JSON.stringify(out, null, 1));
}

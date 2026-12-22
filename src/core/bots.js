// Stand-in players for the simulator (and for the hint system, which borrows the scorer).
import { FLAME, BURST, PRESENT } from './engine.js';

// How good does a move look right now? Only the first clear is simulated, on a copy,
// because that is roughly what a person can see before letting go of the piece.
export function appraise(board, [a, b]) {
  const g0 = board.goalsLeft(), c = board.clone();
  const presents = [];
  if (g0.present) for (let i = 0; i < board.n; i++) if (board.piece[i]?.k === PRESENT) presents.push(i);
  const step = c.openMove(a, b), g1 = c.goalsLeft();
  let v = step.count;
  for (const k of ['ice', 'drift', 'lock']) if (g0[k]) v += (g0[k] - g1[k]) * (g0[k] < 8 ? 9 : 6);
  if (g0.frost != null) v += (g0.frost - g1.frost) * 14;
  if (g0.score) v += (g0.score - g1.score) / 160;
  for (const m of step.creates) v += m.piece.s === FLAME ? 16 : m.piece.s === BURST ? 9 : 6;
  if (g0.present) {
    const W = board.W;
    for (const i of presents) {
      const x = i % W;
      let opened = 0;
      for (let j = i + W; j < board.n; j += W) {
        if (board.piece[j] && !c.piece[j]) opened++;
        if (board.block[j] && !c.block[j]) opened += 1.2;
      }
      v += opened * (board.columnReaches(i) ? 6 : 1.5);
      // sliding a present sideways towards a doorstep is worth something
      const to = a === i ? b : b === i ? a : -1;
      if (to >= 0 && to % W !== x) {
        const dist = (col) => { let d = 99; for (let j = 0; j < board.n; j++) if (board.exit[j]) d = Math.min(d, Math.abs((j % W) - col)); return d; };
        v += (dist(x) - dist(to % W)) * 9;
      }
      if (to >= 0 && to > i && to % W === x) v += 6;
    }
  }
  // a match that only burns a special early is a little wasteful
  const pa = board.piece[a], pb = board.piece[b];
  if (step.count <= 8 && (pa.s || pb.s)) v -= 2;
  return v;
}

export const BOTS = {
  // Any legal move, no thought at all.
  random: (b, moves, rng) => rng.pick(moves),
  // A relaxed person: notices a handful of moves, likes the look of the best, sometimes just swipes.
  casual: (b, moves, rng) => {
    if (rng.chance(0.12)) return rng.pick(moves);
    return best(b, rng.shuffle(moves.slice()).slice(0, 7));
  },
  // Someone paying attention: sees every move on the board, still no planning ahead.
  keen: (b, moves) => best(b, moves),
};

export function best(b, moves) {
  let top = null, v = -1e9;
  for (const m of moves) { const s = appraise(b, m); if (s > v) { v = s; top = m; } }
  return top;
}

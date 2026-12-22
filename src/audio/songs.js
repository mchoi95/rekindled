// The music. "Rekindled" is original; the carols are old enough to belong to everyone.
// Melodies are written note/beats. Bars are only for the reader.
const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (s) => { let p = N[s[0]], i = 1; if (s[i] === '#') { p++; i++; } else if (s[i] === 'b') { p--; i++; } return p + 12 * (+s.slice(i) + 1); };
const tune = (s, pick = 0) => { const o = []; let b = -pick; for (const k of s.split(/[\s|]+/).filter(Boolean)) { const [n, d] = k.split('/'), L = +d; if (n !== 'R') o.push({ m: midi(n), b, d: L }); b += L; } o.end = b; return o; };
const chord = (s) => { const [c, bs] = s.split('\\'), acc = c[1] === '#' ? 1 : c[1] === 'b' ? -1 : 0, r = (N[c[0]] + acc + 12) % 12, q = c.slice(acc ? 2 : 1); const iv = q === 'm' ? [0, 3, 7] : q === '7' ? [0, 4, 7, 10] : q === 'm7' ? [0, 3, 7, 10] : q === 'sus' ? [0, 5, 7] : q === 'add9' ? [0, 2, 4, 7] : [0, 4, 7]; return { r, iv, bass: bs ? (N[bs[0]] + (bs[1] === '#' ? 1 : bs[1] === 'b' ? -1 : 0) + 12) % 12 : r }; };
const bars = (s, m) => { const o = []; s.trim().split(/[\s|]+/).forEach((k, i) => k.split(',').forEach((c, j, a) => o.push({ b: i * m + (j * m) / a.length, d: m / a.length, ...chord(c) }))); o.end = s.trim().split(/[\s|]+/).length * m; return o; };
const song = (o) => { o.mel = tune(o.t, o.pick || 0); o.ch = bars(o.c, o.m); o.beats = o.ch.end; if (Math.abs(o.mel.end + (o.pick || 0) - o.beats) > 0.01) console.warn(o.name, 'melody', o.mel.end, 'chords', o.beats); return o; };

export const SONGS = {
  theme: song({ name: 'Rekindled', key: 2, m: 3, bpm: 104, style: 'waltz', t: `A4/1 D5/1 E5/1 | F#5/2 A5/1 | B5/1 A5/1 F#5/1 | E5/3 | A4/1 D5/1 E5/1 | F#5/2 D5/1 | G5/1 F#5/1 E5/1 | D5/3 |
    B4/1 D5/1 G5/1 | F#5/2 D5/1 | E5/1 F#5/1 G5/1 | A5/3 | B5/1.5 A5/.5 G5/1 | F#5/2 D5/1 | E5/1 G5/1 C#5/1 | D5/3`, c: 'D D\\F# G A | D Bm Em,A7 D | G D\\F# Em A | G Bm A7 D' }),
  silent: song({ name: 'Silent Night', key: 0, m: 3, bpm: 84, style: 'rock', t: `G4/1.5 A4/.5 G4/1 | E4/3 | G4/1.5 A4/.5 G4/1 | E4/3 | D5/2 D5/1 | B4/3 | C5/2 C5/1 | G4/3 | A4/2 A4/1 | C5/1.5 B4/.5 A4/1 | G4/1.5 A4/.5 G4/1 | E4/3 | A4/2 A4/1 | C5/1.5 B4/.5 A4/1 | G4/1.5 A4/.5 G4/1 | E4/3 |
    D5/2 D5/1 | F5/1.5 D5/.5 B4/1 | C5/3 | E5/3 | C5/1.5 G4/.5 E4/1 | G4/1.5 F4/.5 D4/1 | C4/3 | R/3`, c: 'C C C C G G7 C C F F C C F F C C G7 G7 C C C G7 C C' }),
  wences: song({ name: 'Good King Wenceslas', key: 7, m: 4, bpm: 116, style: 'step', t: `G4/1 G4/1 G4/1 A4/1 | G4/1 G4/1 D4/2 | E4/1 D4/1 E4/1 F#4/1 | G4/2 G4/2 | G4/1 G4/1 G4/1 A4/1 | G4/1 G4/1 D4/2 | E4/1 D4/1 E4/1 F#4/1 | G4/2 G4/2 | D5/1 C5/1 B4/1 A4/1 | B4/1 A4/1 G4/2 | E4/1 D4/1 E4/1 F#4/1 | G4/2 G4/2 |
    D4/1 D4/1 E4/1 F#4/1 | G4/1 G4/1 A4/2 | D5/1 C5/1 B4/1 A4/1 | G4/2 C5/2 | G4/4 | R/4`, c: 'G,D G C,D G G,D G C,D G G,D G,Em C,D G D G,D G,D Em,C G G' }),
  noel: song({ name: 'The First Noel', key: 2, m: 3, bpm: 100, style: 'waltz', pick: 1, t: `F#4/.5 E4/.5 | D4/1.5 E4/.5 F#4/.5 G4/.5 | A4/2 B4/.5 C#5/.5 | D5/1 C#5/1 B4/1 | A4/2 B4/.5 C#5/.5 | D5/1 C#5/1 B4/1 | A4/1 B4/1 C#5/1 | D5/1 A4/1 G4/1 | F#4/2 F#4/.5 E4/.5 |
    D4/1.5 E4/.5 F#4/.5 G4/.5 | A4/2 D5/.5 C#5/.5 | B4/2 B4/1 | A4/3 | D5/1 C#5/1 B4/1 | A4/1 B4/1 C#5/1 | D5/1 A4/1 G4/1 | F#4/2`, c: 'D D G D Bm D,A D,G D D D G D Bm D,A D,G D' }),
  jingle: song({ name: 'Jingle Bells', key: 0, m: 4, bpm: 138, style: 'oom', t: `G4/1 E5/1 D5/1 C5/1 | G4/3 G4/.5 G4/.5 | G4/1 E5/1 D5/1 C5/1 | A4/4 | A4/1 F5/1 E5/1 D5/1 | B4/4 | G5/1 G5/1 F5/1 D5/1 | E5/4 | G4/1 E5/1 D5/1 C5/1 | G4/4 | G4/1 E5/1 D5/1 C5/1 | A4/3 A4/1 | A4/1 F5/1 E5/1 D5/1 | G5/1 G5/1 G5/1 G5/1 | A5/1 G5/1 F5/1 D5/1 | C5/2 G5/2 |
    E5/1 E5/1 E5/2 | E5/1 E5/1 E5/2 | E5/1 G5/1 C5/1.5 D5/.5 | E5/4 | F5/1 F5/1 F5/1.5 F5/.5 | F5/1 E5/1 E5/1 E5/.5 E5/.5 | E5/1 D5/1 D5/1 E5/1 | D5/2 G5/2 | E5/1 E5/1 E5/2 | E5/1 E5/1 E5/2 | E5/1 G5/1 C5/1.5 D5/.5 | E5/4 | F5/1 F5/1 F5/1.5 F5/.5 | F5/1 E5/1 E5/1 E5/.5 E5/.5 | G5/1 G5/1 F5/1 D5/1 | C5/4`,
    c: 'C C C F F G G7 C C C C F F G G7 C | C C C C F C D7 G C C C C F C G7 C' }),
  deck: song({ name: 'Deck the Halls', key: 5, m: 4, bpm: 132, style: 'oom', t: `C5/1.5 Bb4/.5 A4/1 G4/1 | F4/1 G4/1 A4/1 F4/1 | G4/.5 A4/.5 Bb4/.5 G4/.5 A4/1.5 G4/.5 | F4/1 E4/1 F4/2 | C5/1.5 Bb4/.5 A4/1 G4/1 | F4/1 G4/1 A4/1 F4/1 | G4/.5 A4/.5 Bb4/.5 G4/.5 A4/1.5 G4/.5 | F4/1 E4/1 F4/2 |
    G4/1.5 A4/.5 Bb4/1 G4/1 | A4/1.5 Bb4/.5 C5/1 G4/1 | A4/.5 B4/.5 C5/1 D5/.5 E5/.5 F5/1 | E5/1 D5/1 C5/2 | C5/1.5 Bb4/.5 A4/1 G4/1 | F4/1 G4/1 A4/1 F4/1 | D5/.5 D5/.5 D5/.5 D5/.5 C5/1.5 Bb4/.5 | A4/1 G4/1 F4/2`, c: 'F F C7,F C7,F F F C7,F C7,F C7 F,C F,Dm C,C F F Bb,F C7,F' }),
  godrest: song({ name: 'God Rest Ye Merry', key: 4, min: 1, m: 4, bpm: 126, style: 'step', pick: 1, t: `E4/1 | E4/1 B4/1 B4/1 A4/1 | G4/1 F#4/1 E4/1 D4/1 | E4/1 F#4/1 G4/1 A4/1 | B4/3 E4/1 | E4/1 B4/1 B4/1 A4/1 | G4/1 F#4/1 E4/1 D4/1 | E4/1 F#4/1 G4/1 A4/1 | B4/3 B4/1 |
    C5/1 A4/1 B4/1 C5/1 | D5/1 E5/1 B4/1 A4/1 | G4/1 E4/1 F#4/1 G4/1 | A4/2 G4/1 A4/1 | B4/2 C5/1 B4/1 | B4/1 A4/1 G4/1 F#4/1 | E4/2 G4/.5 F#4/.5 E4/1 | A4/2 G4/1 A4/1 | B4/1 C5/1 D5/1 E5/1 | B4/1 A4/1 G4/1 F#4/1 | E4/3`, c: 'Em Em,D Em,Am B7 Em Em,D Em,Am B7 | Am G,Em C,D D7 G,Em Em,B7 Em Am G,C Em,B7 Em' }),
  greens: song({ name: 'What Child Is This', key: 4, min: 1, m: 6, bpm: 152, style: 'six', pick: 1, t: `E4/1 | G4/2 A4/1 B4/1.5 C5/.5 B4/1 | A4/2 F#4/1 D4/1.5 E4/.5 F#4/1 | G4/2 E4/1 E4/1.5 D#4/.5 E4/1 | F#4/2 D#4/1 B3/2 E4/1 | G4/2 A4/1 B4/1.5 C5/.5 B4/1 | A4/2 F#4/1 D4/1.5 E4/.5 F#4/1 | G4/1.5 F#4/.5 E4/1 D#4/1.5 C#4/.5 D#4/1 | E4/6 |
    D5/3 D5/1.5 C#5/.5 B4/1 | A4/2 F#4/1 D4/1.5 E4/.5 F#4/1 | G4/2 E4/1 E4/1.5 D#4/.5 E4/1 | F#4/2 D#4/1 B3/3 | D5/3 D5/1.5 C#5/.5 B4/1 | A4/2 F#4/1 D4/1.5 E4/.5 F#4/1 | G4/1.5 F#4/.5 E4/1 D#4/1.5 C#4/.5 D#4/1 | E4/5`, c: 'Em,G D C,Am B Em,G D C,B7 Em | G D,Bm C,Am B G D,Bm C,B7 Em' }),
  tannen: song({ name: 'O Christmas Tree', key: 5, m: 3, bpm: 92, style: 'waltz', pick: 0.5, t: `C4/.5 | F4/.75 F4/.25 F4/1.5 G4/.5 | A4/.75 A4/.25 A4/1.5 A4/.5 | G4/.5 A4/.5 Bb4/1 E4/1 | G4/1 F4/1.5 C4/.5 | F4/.75 F4/.25 F4/1.5 G4/.5 | A4/.75 A4/.25 A4/1.5 A4/.5 | G4/.5 A4/.5 Bb4/1 E4/1 | G4/1 F4/1.5 C5/.5 |
    C5/.5 A4/.5 D5/1.5 C5/.5 | C5/.5 Bb4/.5 Bb4/1.5 Bb4/.5 | Bb4/.5 G4/.5 C5/1.5 Bb4/.5 | Bb4/.5 A4/.5 A4/1.5 C4/.5 | F4/.75 F4/.25 F4/1.5 G4/.5 | A4/.75 A4/.25 A4/1.5 A4/.5 | G4/.5 A4/.5 Bb4/1 E4/1 | G4/1 F4/1.5`, c: 'F F C7 C7,F F F C7 C7,F F Gm C7 F F F C7 C7,F' }),
  joy: song({ name: 'Joy to the World', key: 2, m: 4, bpm: 120, style: 'step', t: `D5/2 C#5/1.5 B4/.5 | A4/3 G4/1 | F#4/2 E4/2 | D4/3 A4/1 | B4/3 B4/1 | C#5/3 C#5/1 | D5/3 D5/1 | D5/1 C#5/1 B4/1 A4/1 | A4/1.5 G4/.5 F#4/1 D5/1 | D5/1 C#5/1 B4/1 A4/1 | A4/1.5 G4/.5 F#4/1 F#4/1 | F#4/1 F#4/1 F#4/1 F#4/.5 G4/.5 | A4/3 G4/.5 F#4/.5 | E4/1 E4/1 E4/1 E4/.5 F#4/.5 | G4/3 F#4/.5 E4/.5 | D4/1 D5/2 B4/1 | A4/1.5 G4/.5 F#4/1 G4/1 | F#4/2 E4/2 | D4/4 | R/4`, c: 'D D D,A7 D G A D D D D D D D A7 A7 D,G D D,A7 D D' }),
};
// what plays where: each street has its own pair
export const PLAYLIST = { title: ['theme'], map: ['theme'], streets: [['silent', 'theme'], ['wences', 'noel'], ['jingle', 'deck'], ['deck', 'godrest'], ['greens', 'noel'], ['tannen', 'joy']] };

// Turn a song into timed notes. Each layer can be brought in on its own as a street warms.
export function arrange(s, verse, { big = false } = {}) {
  const ev = [], add = (layer, inst, m, b, d, v, o) => ev.push({ layer, inst, m, b, d, v, ...o }), M = s.m, odd = verse % 2 === 1, near = (pc, c) => { let n = c - ((((c - pc) % 12) + 12) % 12); if (c - n > 6) n += 12; return n; };
  const lift = s.mel.reduce((a, n) => a + n.m, 0) / s.mel.length < 67 ? 12 : 0;
  for (const n of s.mel) { const g = Math.max(0.12, n.d * 0.96), acc = n.b % M === 0 ? 1 : 0.86;
    if (big) { add('lead', 'horn', n.m + lift - 12, n.b, g, 0.62 * acc); add('lead', 'strings', n.m + lift, n.b, g, 0.72 * acc); add('lead', 'glock', n.m + lift + 12, n.b, g, 0.5 * acc); add('top', 'choir', n.m + lift, n.b, g, 0.6 * acc); }
    else { add('lead', odd ? 'felt' : 'music', n.m + (odd ? lift : lift + (lift ? 0 : 12)), n.b, g, (odd ? 0.62 : 0.6) * acc); if (odd) add('lead', 'music', n.m + lift + 12, n.b, g, 0.17 * acc); add('top', odd ? 'flute' : 'strings', n.m + lift, n.b, g, (odd ? 0.42 : 0.3) * acc); if (n.d >= 2) add('top', 'glock', n.m + lift + 12, n.b + (M === 3 ? 1 : 1), 1, 0.2); } }
  let v = [55, 59, 62];
  for (const c of s.ch) {
    const pcs = c.iv.map((i) => (c.r + i) % 12), bs = near(c.bass, 40); v = v.map((x, i) => near(pcs[i % 3], x)); if (new Set(v).size < 3) v = pcs.slice(0, 3).map((p) => near(p, 59)); v = v.map((x) => (x > 69 ? x - 12 : x < 50 ? x + 12 : x));
    for (const x of v) add('pad', 'strings', x, c.b, c.d * 1.02, big ? 0.44 : 0.30, { slow: 1 }); if (big) for (const x of v) add('top', 'choir', x + 12, c.b, c.d * 1.02, 0.34, { slow: 1 });
    add('bass', 'bass', bs, c.b, c.d * 0.9, 0.8); if (c.d >= 4 && s.style !== 'rock') add('bass', 'bass', near((c.r + 7) % 12, bs - 2), c.b + c.d / 2, 1.6, 0.62);
    const lo = near(c.r, 52), tri = [lo, near(pcs[2], lo + 7), near(pcs[1], lo + 16), near(pcs[2], lo + 19), near(c.r, lo + 24), near(pcs[1], lo + 28)];
    const pat = { waltz: [[0, 0], [1, 1], [1.5, 2], [2, 3], [2.5, 2]], rock: [[0, 0], [0.5, 1], [1, 2], [1.5, 3], [2, 2], [2.5, 1]], six: [[0, 0], [1, 1], [2, 2], [3, 4], [4, 3], [5, 2]], step: [[0, 0], [0.5, 1], [1, 2], [1.5, 1], [2, 3], [2.5, 2], [3, 1], [3.5, 2]], oom: [[1, 1], [1, 2], [1, 3], [3, 1], [3, 2], [3, 3]] }[s.style];
    if (big) for (let i = 0; i < c.d * 4; i++) add('comp', 'harp', tri[[0, 1, 2, 3, 4, 5, 4, 3, 2, 3, 4, 3][i % 12]] + 12, c.b + i / 4, 0.8, i % 4 ? 0.34 : 0.5); else for (const [b, k] of pat) if (b < c.d) add('comp', s.style === 'oom' ? 'felt' : 'harp', tri[k], c.b + b, 1.4, (b === 0 ? 0.52 : 0.4) * (s.style === 'oom' ? 0.62 : 1));
    if (big) { add('perc', 'bell', near(c.r, 74), c.b, 3, 0.4); add('perc', 'timp', near(c.bass, 43), c.b, 1.4, 0.55); }
  }
  for (let b = 0; b < s.beats; b += 1) { const on = b % M === 0; add('perc', 'sleigh', 0, b, 0.3, on ? 0.34 : 0.22); if (s.style === 'oom' || big) add('perc', 'sleigh', 0, b + 0.5, 0.3, 0.15); }
  ev.sort((a, b) => a.b - b.b); return ev;
}

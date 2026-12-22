// Thirty hand-laid boards. Moves and star scores live in balance.js.
//
// grid:  .  piece        _  gap           1 2 3  snowdrift (layers)
//        X  creeping frost   T  street lamp    P  present    C  Christmas cracker
//        L M  frostbound piece (one or two shells)
//        a-f fixed colour   - |  feather    *  ember burst   @  phoenix flame
// ice:   0 1 2 layers of ice under the piece
// exits: v marks the columns where presents can leave the board
// train: [row, col] cells the toy train carries, one step along after every move
import { FREE, LEVEL_BALANCE } from './balance.js';

const loop = (r0, c0, r1, c1) => { // clockwise ring of track
  const t = [];
  for (let c = c0; c <= c1; c++) t.push([r0, c]);
  for (let r = r0 + 1; r <= r1; r++) t.push([r, c1]);
  for (let c = c1 - 1; c >= c0; c--) t.push([r1, c]);
  for (let r = r1 - 1; r > r0; r--) t.push([r, c0]);
  return t;
};
const line = (r, c0, c1) => { const t = [], d = Math.sign(c1 - c0); for (let c = c0; c !== c1 + d; c += d) t.push([r, c]); return t; };

export const STREETS = [
  { name: 'Lantern Lane', from: 1, to: 5 },
  { name: 'Snowdrift Row', from: 6, to: 10 },
  { name: 'Sleighbell Hill', from: 11, to: 15 },
  { name: 'Tinker’s Yard', from: 16, to: 20 },
  { name: 'The Millpond', from: 21, to: 25 },
  { name: 'Christmas Square', from: 26, to: 30 },
];

const RAW = [
  // ── Lantern Lane ─────────────────────────────────────────────────────────
  { name: 'The Old Gate', colors: 5, goal: { score: 2400 },
    teach: { move: [[2, 3], [3, 3]], title: 'Three makes warmth', text: 'Swap two neighbors to line up three. Every match sends embers into the village.' },
    grid: ['.......', '.......', '...a...', '.aa....', '.......', '.......', '.......'] },
  { name: 'Woodcutter’s Cottage', colors: 5, goal: { score: 3600 },
    teach: { move: [[2, 4], [3, 4]], title: 'Four makes a phoenix feather', text: 'Line up four. Match the feather later and it streaks along the way you lined it up, across a row or down a column.' },
    grid: ['.......', '.......', '....a..', '..aa.a.', '.......', '.......', '.......', '.......'] },
  { name: 'The Candle Shop', colors: 5, goal: { score: 5200 },
    teach: { move: [[2, 3], [3, 3]], title: 'A corner makes an ember burst', text: 'Match in an L or a T. The burst warms everything around it.' },
    grid: ['_......_', '........', '...a....', '.aa.....', '...a....', '...a....', '........', '_......_'] },
  { name: 'The Wishing Well', colors: 5, goal: { ice: true },
    teach: { title: 'Melt the ice', text: 'Make matches on top of the ice to melt it. Clear every icy tile.' },
    grid: ['..___..', '.......', '.......', '.......', '.......', '.......', '..___..'],
    ice: ['0000000', '0000000', '0111110', '0111110', '0011100', '0000000', '0000000'] },
  { name: 'April’s Bakery', colors: 5, goal: { ice: true },
    teach: { move: [[3, 4], [4, 4]], title: 'Five makes a phoenix flame', text: 'Five in a row. Swap the flame with any piece and it clears that whole colour.' },
    grid: ['.........', '.........', '.........', '....a....', '..aa.aa..', '.........', '.........', '.........'],
    ice: ['000000000', '010000010', '011000110', '011000110', '011000110', '010000010', '000000000', '000000000'] },

  // ── Snowdrift Row ────────────────────────────────────────────────────────
  { name: 'The Post Office', colors: 5, goal: { drift: true },
    teach: { title: 'Dig out the snowdrifts', text: 'Make a match beside a snowdrift to dig away a layer.' },
    grid: ['.......', '.......', '.......', '.......', '.1...1.', '.11.11.', '1111111', '.......'] },
  { name: 'The Knitting Nook', colors: 5, goal: { drift: true },
    grid: ['...__...', '........', '........', '..1111..', '..1221..', '..1221..', '..1111..', '........', '...__...'] },
  { name: 'Chimney Sweep’s', colors: 5, goal: { ice: true },
    teach: { title: 'Thick ice', text: 'Frosted white ice needs two matches. Blasts melt it too.' },
    grid: ['_......_', '........', '........', '........', '........', '........', '........', '_......_'],
    ice: ['00000000', '02000020', '01200210', '00122100', '00122100', '01200210', '02000020', '00000000'] },
  { name: 'The Drowsy Fox Inn', colors: 5, goal: { ice: true, drift: true },
    grid: ['........', '........', '........', '........', '1..11..1', '1..11..1', '22....22', '........'],
    ice: ['00000000', '00000000', '00000000', '00100100', '00100100', '00100100', '00000000', '01111110'] },
  { name: 'Shuai’s Toy Shop', colors: 5, goal: { score: 11000 },
    teach: { move: [[4, 3], [4, 4]], title: 'Swap two specials together', text: 'Feathers, bursts and flames are far stronger as a pair. Try every combination.' },
    grid: ['..._...', '.......', '.......', '.......', '.@.-*.@', '.......', '.......', '.......', '..._...'] },

  // ── Sleighbell Hill ──────────────────────────────────────────────────────
  { name: 'The Sleigh House', colors: 5, goal: { present: 2 }, presentsAtOnce: 2, exits: 'vvvvvvv',
    teach: { title: 'Deliver the presents', text: 'Clear pieces underneath to bring each present down to the glowing doorsteps.' },
    grid: ['..P.P..', '.......', '.......', '.......', '.......', '.......'] },
  { name: 'The Parcel Depot', colors: 5, goal: { present: 2 }, presentsAtOnce: 2, exits: 'vvvvvvvv',
    grid: ['..P..P..', '........', '........', '1......1', '11....11', '.11..11.', '........'] },
  { name: 'The Schoolhouse', colors: 5, goal: { ice: true },
    grid: ['...___...', '...___...', '.........', '.........', '.........', '...___...', '...___...', '.........', '.........'],
    ice: ['000000000', '000000000', '000000000', '000111000', '000000000', '000000000', '000000000', '111000111', '000000000'] },
  { name: 'The Carol Steps', colors: 5, goal: { present: 2, ice: true }, presentsAtOnce: 2, exits: 'vvvvvvvv',
    grid: ['P...____', '....____', '......__', '......P_', '........', '__......', '__......'],
    ice: ['00000000', '00000000', '00000000', '00000000', '11000000', '00000000', '00111100'] },
  { name: 'Sameer’s Clock Tower', colors: 5, goal: { drift: true, present: 2 }, presentsAtOnce: 2, exits: '__vvvvv__',
    grid: ['___P.P___', '__.....__', '_...1..._', '....1....', '....11...', '.........', '_......._', '_1.....1_', '__.....__'] },

  // ── Tinker's Yard ────────────────────────────────────────────────────────
  { name: 'The Glasshouse', colors: 5, goal: { lock: true },
    teach: { title: 'Free the frostbound', text: 'Frozen pieces cannot move, but they still match. Line them up to crack the shell.' },
    grid: ['........', '........', '..L..L..', '........', '.L.LL.L.', '........', '..L..L..', '........'] },
  { name: 'The Tinker’s Forge', colors: 5, goal: { ice: true, lock: true },
    grid: ['_......_', '........', '........', '.L.LL.L.', '........', '.L.LL.L.', '........', '_......_'],
    ice: ['00000000', '00000000', '00000000', '11011011', '00000000', '11011011', '00000000', '00000000'] },
  { name: 'The Toy Train Station', colors: 5, goal: { score: 18000 },
    teach: { title: 'All aboard', text: 'After every move the toy train carries its pieces one stop along the track.' },
    grid: ['........', '........', '........', '........', '........', '........', '........', '........'],
    train: loop(2, 1, 5, 6) },
  { name: 'The Signal Box', colors: 5, goal: { present: 3 }, presentsAtOnce: 2, exits: 'v_______', anyColumn: true,
    grid: ['...P..P.', '........', '........', '........', '.1....1.', '.1....1.', '........'],
    train: line(6, 7, 0) },
  { name: 'Chris’s Bookshop', colors: 5, goal: { ice: true, drift: true },
    grid: ['.........', '.........', '1111_1111', '.........', '.........', '1111_1111', '.........', '.........'],
    ice: ['000000000', '000000000', '000000000', '110000011', '110000011', '000000000', '011000110', '000000000'] },

  // ── The Millpond ─────────────────────────────────────────────────────────
  { name: 'The Lamplighter’s', colors: 5, goal: { ice: true },
    teach: { title: 'Light the street lamps', text: 'Match beside a lamp three times. It lights and throws sparks where you need them most.' },
    grid: ['........', '........', '........', '..T..T..', '........', '........', '........', '........'],
    ice: ['00000000', '00000000', '00000000', '00000000', '01100110', '01100110', '11222211', '11222211'] },
  { name: 'The Boathouse', colors: 5, goal: { drift: true },
    grid: ['........', '........', '...T....', '........', '33.11.33', '32....23', '2..T...2', '2.1111.2', '........'] },
  { name: 'The Skaters’ Pavilion', colors: 6, goal: { present: 2, ice: true }, presentsAtOnce: 1, exits: 'vvvvvvvvv',
    grid: ['__.....__', '_...P..._', '.........', '..T...T..', '.........', '.........', '_......._', '__.....__', '___...___'],
    ice: ['000000000', '000000000', '000000000', '000000000', '000010000', '000111000', '000111000', '000111000', '000000000'] },
  { name: 'The Cracker Works', colors: 6, goal: { drift: true, ice: true }, crackers: true,
    teach: { title: 'Pull a Christmas cracker', text: 'Match beside a cracker to pop it. There is always a feather or a burst inside.' },
    grid: ['........', '...C....', '........', '.C....C.', '........', '1.1..1.1', '11111111', '........'],
    ice: ['00000000', '00000000', '00000000', '00000000', '00011000', '00011000', '00000000', '00011000'] },
  { name: 'The Watermill', colors: 6, goal: { ice: true }, crackers: true,
    grid: ['_........', '_........', '.........', '.........', '.........', '.........', '.........', '_........', '_........'],
    ice: ['000000000', '000000000', '012222210', '012000210', '012020210', '012000210', '012222210', '000000000', '000000000'],
    train: loop(2, 2, 6, 6) },

  // ── Christmas Square ─────────────────────────────────────────────────────
  { name: 'The North Arch', colors: 5, goal: { frost: true, score: 6500 },
    teach: { title: 'Creeping frost', text: 'Thaw it with matches alongside. Leave it alone for two moves and it spreads one tile.' },
    grid: ['........', '........', '........', '...__...', '..X__X..', '..X__X..', '........', '........', '........'] },
  { name: 'The Town Hall', colors: 5, goal: { present: 4, frost: true }, presentsAtOnce: 2, exits: 'vv.....vv',
    grid: ['.P.....P.', '.........', '.........', '...T.T...', '.........', '.........', '..XX_XX..', '...___...', '...___...'] },
  { name: 'The Playhouse', colors: 6, goal: { ice: true, lock: true }, crackers: true,
    grid: ['.........', '.........', 'L.......L', 'L...C...L', 'L.......L', '.........', '.........', '..L...L..'],
    ice: ['000000000', '000000000', '000000000', '000111000', '001111100', '001111100', '000000000', '110000011'],
    train: line(6, 0, 8) },
  { name: 'The Observatory', colors: 5, goal: { ice: true, drift: true, frost: true },
    grid: ['__.....__', '_......._', '.........', '..21.12..', '..1.T.1..', '..21.12..', '.........', '_X.....X_', '__.....__'],
    ice: ['000000000', '000000000', '011000110', '000020000', '110101011', '000020000', '011222110', '001222100', '000111000'] },
  { name: 'The Great Tree', colors: 5, goal: { present: 4, ice: true }, presentsAtOnce: 2, exits: 'vvvvvvvvv', crackers: true,
    grid: ['____.____', '___.P.___', '___...___', '__.....__', '__.....__', '_T.....T_', '_.L...L._', '.........', '..L...L..', '___...___'],
    ice: ['000000000', '000000000', '000000000', '001000100', '001000100', '001000100', '011000110', '010111010', '000111000', '000000000'] },
];

export const LEVELS = RAW.map((l, k) => {
  const id = k + 1, [moves, two, three] = LEVEL_BALANCE[id] || [25, 8000, 14000];
  return { ...l, id, moves, stars: [two, three], street: STREETS.findIndex((s) => id >= s.from && id <= s.to) };
});

// Free play: one open board that never ends, and an order to visit the streets in. The Great Tree
// is left out, so it stays a surprise for anyone who goes on to the story.
export const FREE_BOARD = { name: 'Free play', colors: FREE.colors, goal: {}, endless: true, moves: Infinity, crackers: true, grid: Array(8).fill('........') };
export const FREE_ROUND = [5, 3, 10, 25, 15, 9, 20, 13, 6, 24, 17, 28, 14, 11, 22, 2, 18, 27, 7, 16, 29, 4, 12, 23, 8, 19, 26, 1, 21];

// ─────────────────────────────────────────────────────────────────────────────
//  BALANCE.  Every number a player can feel lives in this file.
//
//  All of them are PLACEHOLDERS TO TUNE. They were set by simulation (see
//  EASY_VS_HARD.md), not by watching real people play, so treat them as a good
//  first guess. After changing one, run:  node tools/simulate.mjs
// ─────────────────────────────────────────────────────────────────────────────

export const SCORE = {
  match3: 60,            // PLACEHOLDER: tune. Points for a plain match of three
  match4: 120,           // PLACEHOLDER: tune. Match of four (makes a feather)
  matchLT: 200,          // PLACEHOLDER: tune. L or T shape (makes an ember burst)
  match5: 250,           // PLACEHOLDER: tune. Five in a row (makes a phoenix flame)
  blastPiece: 30,        // PLACEHOLDER: tune. Each piece cleared by a special
  ice: 80,               // PLACEHOLDER: tune. Each layer of ice melted
  drift: 60,             // PLACEHOLDER: tune. Each layer of snowdrift dug out
  lock: 60,              // PLACEHOLDER: tune. Each frostbound shell cracked
  frost: 60,             // PLACEHOLDER: tune. Each creeping frost thawed
  cracker: 100,          // PLACEHOLDER: tune. Each Christmas cracker popped
  present: 1500,         // PLACEHOLDER: tune. Each present delivered
  leftoverMove: 400,     // PLACEHOLDER: tune. Flat bonus per unused move in the firework finale
  cascadeStep: 1,        // PLACEHOLDER: tune. Added to the score multiplier for each cascade
  cascadeMax: 8,         // PLACEHOLDER: tune. Highest cascade multiplier
};

export const SPAWN = {
  cascadeKindness: 0.07, // PLACEHOLDER: tune. Chance a new piece copies a neighbour, so cascades chain more often
  presentChance: 0.10,   // PLACEHOLDER: tune. Chance per new piece that a waiting present arrives
  crackerChance: 0.018,  // PLACEHOLDER: tune. Chance per new piece on levels where crackers rain in
  crackerMax: 3,         // PLACEHOLDER: tune. Most crackers allowed on the board at once
  finaleBurst: 0.35,     // PLACEHOLDER: tune. Share of firework finale specials that are bursts, not feathers
};

export const RULES = {
  burstRadius: 2,        // PLACEHOLDER: tune. Ember burst reach (diamond shape)
  bigBurstRadius: 4,     // PLACEHOLDER: tune. Burst + burst reach
  lampCharge: 3,         // PLACEHOLDER: tune. Matches needed to light a street lamp
  lampSparks: 4,         // PLACEHOLDER: tune. Sparks a lit street lamp throws
  creepEvery: 2,         // PLACEHOLDER: tune. Quiet moves before creeping frost grows (higher is gentler)
  creepCap: 10,          // PLACEHOLDER: tune. Creeping frost never grows past this many tiles
  giftMoves: 5,          // PLACEHOLDER: tune. Free moves the phoenix offers when you run out
  hintAfterMs: 6500,     // PLACEHOLDER: tune. Idle time before a gentle hint
};

// Free play: no goal and no move limit. Points warm the street; a warm street makes way for the next.
export const FREE = {
  colors: 5,             // PLACEHOLDER: tune. Kinds of piece on the board (fewer means more cascades)
  street: 20000,         // PLACEHOLDER: tune. Points that light one street
  growth: 1.5,           // PLACEHOLDER: tune. How fast the phoenix grows: story streets' worth per free street
};

// Per level: [moves, two-star score, three-star score].
// One star is always earned by finishing the goal.
export const LEVEL_BALANCE = {
  1: [20, 9500, 11500],     // PLACEHOLDER: tune moves, two stars, three stars
  2: [19, 11500, 14500],    // PLACEHOLDER: tune moves, two stars, three stars
  3: [23, 14000, 17000],    // PLACEHOLDER: tune moves, two stars, three stars
  4: [15, 8000, 10000],     // PLACEHOLDER: tune moves, two stars, three stars
  5: [21, 17000, 22500],    // PLACEHOLDER: tune moves, two stars, three stars
  6: [28, 15500, 19000],    // PLACEHOLDER: tune moves, two stars, three stars
  7: [20, 12500, 16000],    // PLACEHOLDER: tune moves, two stars, three stars
  8: [27, 19500, 25000],    // PLACEHOLDER: tune moves, two stars, three stars
  9: [31, 21000, 27000],    // PLACEHOLDER: tune moves, two stars, three stars
  10: [31, 20000, 23500],   // PLACEHOLDER: tune moves, two stars, three stars
  11: [33, 17500, 20000],   // PLACEHOLDER: tune moves, two stars, three stars
  12: [34, 22000, 25500],   // PLACEHOLDER: tune moves, two stars, three stars
  13: [31, 15500, 18000],   // PLACEHOLDER: tune moves, two stars, three stars
  14: [36, 17500, 20500],   // PLACEHOLDER: tune moves, two stars, three stars
  15: [31, 20000, 24500],   // PLACEHOLDER: tune moves, two stars, three stars
  16: [24, 14500, 19500],   // PLACEHOLDER: tune moves, two stars, three stars
  17: [29, 17000, 22500],   // PLACEHOLDER: tune moves, two stars, three stars
  18: [19, 24500, 27500],   // PLACEHOLDER: tune moves, two stars, three stars
  19: [33, 24000, 29000],   // PLACEHOLDER: tune moves, two stars, three stars
  20: [29, 18000, 22000],   // PLACEHOLDER: tune moves, two stars, three stars
  21: [13, 14000, 20000],   // PLACEHOLDER: tune moves, two stars, three stars
  22: [18, 15500, 21500],   // PLACEHOLDER: tune moves, two stars, three stars
  23: [22, 13000, 16000],   // PLACEHOLDER: tune moves, two stars, three stars
  24: [31, 17500, 20500],   // PLACEHOLDER: tune moves, two stars, three stars
  25: [18, 22500, 29500],   // PLACEHOLDER: tune moves, two stars, three stars
  26: [28, 14500, 18000],   // PLACEHOLDER: tune moves, two stars, three stars
  27: [29, 26000, 32500],   // PLACEHOLDER: tune moves, two stars, three stars
  28: [31, 23000, 28000],   // PLACEHOLDER: tune moves, two stars, three stars
  29: [15, 18000, 24500],   // PLACEHOLDER: tune moves, two stars, three stars
  30: [24, 21000, 25000],   // PLACEHOLDER: tune moves, two stars, three stars
};

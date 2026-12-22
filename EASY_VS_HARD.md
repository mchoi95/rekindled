# Easy vs hard

A log of how hard each street is, what had to change to get it there, and which parts of the game came easily and which fought back.

**Every number marked with an asterisk is a placeholder to tune.** They all live in `src/core/balance.js`, and each line there carries the comment `PLACEHOLDER: tune`. They were set by simulated players, not people. Treat them as a careful first guess.

## The curve

500 games per street for each of three simulated players: 45,000 games, on boards the tuning never saw.

- **Swiper** makes any legal move, with no thought at all.
- **Relaxed** notices a handful of moves, picks the one it likes best, and sometimes just swipes. The curve is tuned to this one.
- **Focused** sees every move on the board, but never plans ahead.
- **Relaxed + gift** is how often the relaxed player finishes once the phoenix has offered its five free moves*. Losing costs nothing, so this is closer to how the game feels.
- **Usual moves** is how many moves half of the winning games needed. **3 stars** is the share of wins that earn all three.

<!-- table -->
| # | Street | What is new | Moves* | 2 stars* | 3 stars* | Swiper | Relaxed | Focused | Relaxed + gift | Usual moves | 3 stars | Feels |
|--:|---|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|---|
| 1 | The Old Gate | matching three | 20 | 9,500 | 11,500 | 98% | **>99%** | >99% | 100% | 7 | 42% | easy |
| 2 | Woodcutter’s Cottage | feathers | 19 | 11,500 | 14,500 | 89% | **98%** | 99% | 100% | 8 | 18% | easy |
| 3 | The Candle Shop | ember bursts | 23 | 14,000 | 17,000 | 85% | **99%** | 99% | >99% | 10 | 26% | easy |
| 4 | The Wishing Well | ice | 15 | 8,000 | 10,000 | 50% | **96%** | 96% | >99% | 7 | 19% | easy |
| 5 | April’s Bakery | phoenix flames | 21 | 17,000 | 22,500 | 36% | **94%** | 99% | 98% | 10 | 21% | easy |
| 6 | The Post Office | snowdrifts | 28 | 15,500 | 19,000 | 44% | **97%** | 94% | 99% | 12 | 24% | easy |
| 7 | The Knitting Nook |  | 20 | 12,500 | 16,000 | 17% | **93%** | 94% | 99% | 12 | 24% | gentle |
| 8 | Chimney Sweep’s | thick ice | 27 | 19,500 | 25,000 | 25% | **90%** | 93% | 95% | 18 | 18% | gentle |
| 9 | The Drowsy Fox Inn | ice and snow together | 31 | 21,000 | 27,000 | 19% | **87%** | 90% | 93% | 18 | 23% | gentle |
| 10 | Shuai’s Toy Shop | pairs of specials | 31 | 20,000 | 23,500 | 73% | **95%** | 94% | 98% | 18 | 19% | easy |
| 11 | The Sleigh House | presents | 33 | 17,500 | 20,000 | 54% | **92%** | 89% | 94% | 13 | 21% | gentle |
| 12 | The Parcel Depot |  | 34 | 22,000 | 25,500 | 42% | **87%** | 89% | 91% | 17 | 16% | gentle |
| 13 | The Schoolhouse |  | 31 | 15,500 | 18,000 | 42% | **84%** | 81% | 89% | 12 | 23% | medium |
| 14 | The Carol Steps | presents and ice | 36 | 17,500 | 20,500 | 31% | **82%** | 73% | 88% | 19 | 19% | medium |
| 15 | Sameer’s Clock Tower | presents and snow | 31 | 20,000 | 24,500 | 23% | **80%** | 87% | 87% | 15 | 16% | medium |
| 16 | The Glasshouse | frostbound pieces | 24 | 14,500 | 19,500 | 55% | **93%** | 88% | 97% | 12 | 20% | gentle |
| 17 | The Tinker’s Forge | frostbound and ice | 29 | 17,000 | 22,500 | 26% | **84%** | 89% | 91% | 17 | 21% | medium |
| 18 | The Toy Train Station | toy train | 19 | 24,500 | 27,500 | 69% | **91%** | 98% | 98% | 13 | 30% | gentle |
| 19 | The Signal Box | train carries presents | 33 | 24,000 | 29,000 | 18% | **80%** | 90% | 89% | 24 | 23% | medium |
| 20 | Chris’s Bookshop |  | 29 | 18,000 | 22,000 | 19% | **81%** | 86% | 89% | 18 | 19% | medium |
| 21 | The Lamplighter’s | street lamps | 13 | 14,000 | 20,000 | 40% | **89%** | 94% | 99% | 9 | 26% | gentle |
| 22 | The Boathouse |  | 18 | 15,500 | 21,500 | 36% | **86%** | 89% | 97% | 13 | 18% | medium |
| 23 | The Skaters’ Pavilion | sixth colour | 22 | 13,000 | 16,000 | 28% | **79%** | 75% | 93% | 16 | 24% | medium |
| 24 | The Cracker Works | crackers | 31 | 17,500 | 20,500 | 42% | **88%** | 85% | 94% | 14 | 26% | gentle |
| 25 | The Watermill | train and crackers | 18 | 22,500 | 29,500 | 25% | **78%** | 95% | 95% | 14 | 24% | hard |
| 26 | The North Arch | creeping frost | 28 | 14,500 | 18,000 | 33% | **87%** | 78% | 94% | 18 | 17% | gentle |
| 27 | The Town Hall | presents and frost | 29 | 26,000 | 32,500 | 19% | **81%** | 88% | 89% | 21 | 22% | medium |
| 28 | The Playhouse |  | 31 | 23,000 | 28,000 | 24% | **78%** | 91% | 88% | 20 | 18% | hard |
| 29 | The Observatory | three goals at once | 15 | 18,000 | 24,500 | 12% | **70%** | 85% | 92% | 11 | 16% | hard |
| 30 | The Great Tree | everything | 24 | 21,000 | 25,000 | 18% | **74%** | 75% | 89% | 18 | 22% | hard |
<!-- /table -->

The shape is a staircase. A new idea arrives on an easier street (1, 4, 6, 10, 16, 18, 21, 24, 26), then the next few streets mix it with older ones and get harder. The hardest is 29, just before the finale. Street 30 is a little kinder on purpose, because it leads to the ending and nobody should be stuck outside that door on Christmas Day.

## What was too hard, too easy or dull

Win rates are for the relaxed player.

| Street | Before | What was wrong | What changed | After |
|---|--:|---|---|--:|
| 1 The Old Gate | 100% in 4 moves | Four colours set off five cascades a turn. The board played itself. | A fifth colour | over 99% in 7 moves |
| 11 The Sleigh House | 53% | Three presents down seven rows is a lot for a first try at a new goal. | Two presents, six rows, both on the board from the start | 92% |
| 12 The Parcel Depot | 13% | Four presents and only four doorsteps, all in the middle. | Two presents, every column has a doorstep, corners opened up | 87% |
| 13 The Schoolhouse | 33% | Ice across the whole narrow bottom, including corners that few matches reach. | Seven fewer icy tiles | 84% |
| 14 The Carol Steps | 0% | Presents started at the far left; the only doorsteps were at the far right. | Steps redrawn, two presents, every column has a doorstep | 82% |
| 15 Sameer’s Clock Tower | 45% | One present too many on top of the digging. | Two presents instead of three | 80% |
| 18 The Toy Train Station | 100% | Nobody could lose. The train sets off about three cascades every turn. | Higher score goal, 19 moves | 91% |
| 19 The Signal Box | 3% | Four presents started above a gap, with doorsteps only at the two ends. | Three presents, and the train now runs along the bottom and carries them to one door | 80% |
| 25 The Watermill | 100% in 6 moves | Crackers and train together cleared the board alone. | A sixth colour, thicker ice, 18 moves | 78% |
| 30 The Great Tree | 7% | Five presents, three doorsteps, and a street lamp that could trap a present above it for ever. | Four presents, lamps moved to the sides, every column has a doorstep | 74% |

The trapped present on street 30 is the kind of bug that playing by hand can miss for weeks: no number of extra moves would have helped, but only some boards showed it.

Fixed by playing it with real touches in a real browser, because no simulation would notice:

- The first swipe after closing a card did nothing. The fading card was still catching touches.
- Long chains dragged. They now speed up step by step after the second cascade. Half of all turns settle in one to three seconds; the longest, an eight-step chain full of specials, takes about seven.
- Goals said "Deliver" and "Melt" with no number or object. They now say what to do.

## Free play

No goal and no move limit, so there is no win rate to tune. The only question is how long one street should last before the scenery changes.

| Simulated player | Turns to light a street, typical | Range (middle 80%) |
|---|---|---|
| Swipes at random | 36 | 21 to 51 |
| Relaxed | 24 | 12 to 38 |
| Focused | 20 | 11 to 33 |

That is 20,000 points a street\*. At 15,000 a relaxed player needed 18 turns, about a minute, which felt hurried for the mode meant for unwinding. It is roughly a minute and a half now, by estimate and not by watching anyone.

Over 30,000 simulated turns the board never ran out of moves. If it ever does, it reshuffles itself; that was tested by forcing it. The numbers are `FREE` in `src/core/balance.js`, all placeholders. To measure again:

```bash
node tools/free.mjs
```

## Weak spots to watch

- **Presents are the luckiest goal.** On streets 11, 12, 14, 15, 19 and 23 most wins are comfortable, but the losses are not close: a present is still far from the door when the moves run out. More moves barely helps. If friends complain about one kind of street, it will be this one. Try `presentChance` or extra doorsteps before adding moves.
- **Street 14 punishes the focused player** more than the relaxed one. Grabbing the biggest match is the wrong habit there. That may read as clever or as unfair, and only people can say.
- **Hints use the same judgement as the simulated players**, so a hint is a good move, never a brilliant one.
- **Nobody has played this yet.** Simulated players do not get confused, bored or delighted. Watching two people play streets 1 to 8 without helping them will teach more than another 45,000 games.

## Easy to build, hard to build

| Came easily | Fought back |
|---|---|
| Matching, falling and refilling | Specials that set off other specials, without counting anything twice |
| Drawing houses, trees and pieces in code | The phoenix. Its tail tied itself in knots in flight until each feather followed an angle instead of a chain |
| Carols: the tunes are centuries old | Making them sound cosy from nothing but arithmetic, and keeping every chime in tune with the song playing |
| Stars, moves and saving | Fire that glows without washing out to white. The rebirth was a blank white screen for a while |
| The map | The silence just before the rebirth. It took longer to place than the explosion |

## How to tune it

1. Change a number in `src/core/balance.js`.
2. See what it does. About 45 seconds for everything, or add `--levels 12-14` for a few streets:

   ```bash
   node tools/simulate.mjs --json tools/results.json
   ```

3. Refresh the table above:

   ```bash
   node tools/table.mjs
   ```

To have moves and star scores suggested for you, `node tools/tune.mjs 400` plays each street with far too many moves and reads off where the target win rate falls.

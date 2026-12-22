# Rekindled

**[Play it](https://mchoi95.github.io/rekindled/)** · **[Watch the trailer](https://mchoi95.github.io/rekindled/trailer/)** (45 seconds, shows the ending)

A cozy Christmas match-three. The village has gone dark and frozen, and the last ember has hatched into a very small phoenix. Swap ornaments, candles, bells and stars, send warmth into the houses, and relight thirty streets before Christmas night.

There is a story, and there is **free play** for anyone who would rather just match: no goals, no move limit, no losing. Points add up for ever, and each street that fills with light gives way to another. It is on the title screen, on the card after the first street, and in the village settings, and it never touches story progress.

No lives, no timers, no waiting, no shop. It runs in a phone or desktop browser, works offline after the first visit, and keeps progress on the device.

## Play it on this computer

It needs a small local server, because browsers do not load game files straight from a folder:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Put it online

The folder is the website. There is nothing to build.

**GitHub Pages:** put these files at the top of a repository, then Settings → Pages → Deploy from a branch → `main`, `/ (root)`. The link appears on the same page a minute later.

If you host it at a different address, update the `og:image` address near the top of `index.html` and `trailer/index.html`, so the picture still appears when the link is pasted into a chat.

On a phone, "Add to Home Screen" makes it open full screen like an app.

Anyone with the link can play. The page asks search engines not to list it, but the first names are visible to anyone who opens it.

## Change the words

Everything written to the group is in `src/dedication.js`: the title-screen dedication, the closing lines, and the five names that float up in the finale.

The four shops with names on them (April's Bakery, Shuai's Toy Shop, Sameer's Clock Tower, Chris's Bookshop) are in `src/core/levels.js` and `src/gfx/buildings.js`.

The trailer is a finished video, so new words or signs do not appear in it by themselves.

After changing anything once it is online, raise `VERSION` at the top of `sw.js`. Phones that already have the game keep the old copy until you do.

## Tune the difficulty

Every number a player can feel is in `src/core/balance.js`, and every one is marked `PLACEHOLDER: tune`. [EASY_VS_HARD.md](EASY_VS_HARD.md) has the win rates, what was changed and why, and how to re-run the simulated players.

## Good to know

- **iPhone sound:** the side silent switch mutes the game, as it does most web games.
- **Progress lives in that browser.** Clearing browsing data clears the village. An iPhone home-screen copy keeps its own progress, separate from Safari, so pick one before starting.
- **Calmer motion** in Settings turns down shaking and flashes. It is on automatically if the phone asks for reduced motion.
- **Keyboard:** arrow keys to move, space to pick up a piece, an arrow to swap, Esc to pause.

## What is inside

| Folder | What it holds |
|---|---|
| `src/core` | The rules, the thirty streets, the balance numbers, the simulated players |
| `src/gfx` | All artwork, painted by code when the game opens. There are no picture files |
| `src/scenes` | Title, village map, a street, free play, the finale |
| `src/audio` | Every instrument, sound and song, made by code. There are no sound files |
| `trailer` | The trailer and its page. The game does not need it, and phones do not store it |
| `tools` | Simulator, tests, trailer maker. The game does not need them |

Checks, about a minute each:

```bash
node tools/check.mjs
```

```bash
node tools/play.mjs 1-5
```

They need Node and Playwright, and expect Playwright where it was installed when this was made (`tools/shot.mjs`).

## Credits

The phoenix, village, pieces and title theme are original to this game. The carols are traditional tunes, all in the public domain, in new arrangements: Silent Night, Good King Wenceslas, The First Noel, Jingle Bells, Deck the Halls, God Rest Ye Merry Gentlemen, What Child Is This, O Christmas Tree and Joy to the World.

Lettering is Sansita Swashed and Alegreya Sans, both under the SIL Open Font License (copies in `fonts`).

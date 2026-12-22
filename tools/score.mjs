// node tools/score.mjs cues.json out.wav   renders the trailer's sound from the game's own cues
import { readFileSync } from 'fs'; import { bounce } from './bounce.mjs'; const { log, len } = JSON.parse(readFileSync(process.argv[2])); console.log(JSON.stringify(await bounce(process.argv[3], len + 0.05, log, 48000)));

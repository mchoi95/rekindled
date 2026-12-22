import { build } from './synth.js';
onmessage = (e) => { for (const n of e.data) { const r = build(n); postMessage({ n, r }, r.flatMap((s) => s.ch.map((c) => c.buffer))); } };

// Progress lives in this browser only.
const KEY = 'rekindled.save.v1';
const fresh = () => ({ v: 1, stars: {}, best: {}, seen: {}, finale: false, music: true, sound: true, calm: false, last: 1, free: { score: 0, lit: 0, warm: 0 } });
let data = fresh();
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.v === 1) data = { ...fresh(), ...s }; } catch { /* private window: play on without saving */ }
export const save = {
  get d() { return data; },
  write() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* full or blocked */ } },
  set(k, v) { data[k] = v; this.write(); },
  result(id, stars, score) { data.stars[id] = Math.max(data.stars[id] || 0, stars); data.best[id] = Math.max(data.best[id] || 0, score); data.last = Math.min(30, id + 1); this.write(); },
  done(id) { return !!data.stars[id]; },
  get level() { let n = 1; while (n <= 30 && data.stars[n]) n++; return n; }, // next street to light (31 when all are lit)
  get cleared() { return Object.keys(data.stars).length; },
  get total() { return Object.values(data.stars).reduce((a, b) => a + b, 0); },
  reset() { const { music, sound, calm, free } = data; data = { ...fresh(), music, sound, calm, free }; this.write(); }, // the story starts over; free play keeps its own count
  freeReset() { data.free = fresh().free; this.write(); },
};

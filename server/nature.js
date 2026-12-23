// The rules of the garden, shared by the server (what it says in the morning) and the page (what it draws). No dates are stored: everything follows from the days.
const hsh = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; return (h ^ h >>> 15) >>> 0; };
// kind, and how many full days in total open it
export const SEEDS = [['daisy', 0], ['sun', 0], ['tulip', 0], ['lav', 0], ['poppy', 0], ['bell', 0], ['rose', 2], ['jas', 4], ['hib', 7], ['iris', 12], ['lily', 20], ['lotus', 30], ['moon', 45], ['gold', 66]];
// What each full day brings back to the farm, in order: id, full days in total, what the card says
export const GIFTS = [['fence', 1, 'a mended fence'], ['barn1', 2, 'a roof on the barn'], ['scare', 3, 'a scarecrow'], ['barn2', 4, 'red paint on the barn'], ['bird', 5, 'a hoopoe'], ['hive', 6, 'a beehive'], ['coop', 7, 'a chicken coop'], ['hens', 8, 'three hens'], ['barrow', 9, 'a barrow of flowers'], ['cat', 10, 'a cat'], ['pumpkins', 11, 'pumpkins'], ['well', 12, 'a well'], ['hay', 13, 'hay bales'], ['barn3', 14, 'lit windows in the barn'], ['mail', 15, 'a mailbox'], ['carrots', 16, 'a vegetable patch'], ['bench', 17, 'a bench'], ['rabbit', 18, 'a rabbit'], ['pond', 19, 'a pond'], ['ducks', 20, 'ducks'], ['arch', 21, 'a rose arch'], ['birdhouse', 22, 'a birdhouse'], ['picnic', 23, 'a picnic'], ['sheep', 24, 'two sheep'], ['lights', 25, 'string lights'], ['windmill', 26, 'a windmill'], ['stall', 27, 'a fruit stall'], ['barn4', 28, 'flags on the barn'], ['pig', 29, 'a pig'], ['cow', 30, 'a cow'], ['swing', 31, 'a swing'], ['fountain', 35, 'a fountain'], ['balloon', 40, 'a hot air balloon'], ['green', 45, 'a greenhouse'], ['tractor', 50, 'a tractor'], ['can', 60, 'a golden watering can'], ['rainbow', 75, 'a rainbow that stays']];
/* After day 31, any full day without a fixed gift lets you pick one of two. d.gp keeps the pick. */
export const PICKS = [['lamp', 'a path lamp'], ['chicks', 'three chicks'], ['lamb', 'a lamb'], ['gnome', 'a garden gnome'], ['topiary', 'a round topiary'], ['pinwheel', 'a pinwheel'], ['bath', 'a birdbath'], ['crate', 'a crate of apples'], ['logs', 'a log pile'], ['shroom', 'giant mushrooms'], ['tent', 'a tent'], ['fire', 'a campfire'], ['planter', 'a flower box'], ['pumpkins', 'more pumpkins'], ['hive', 'another beehive'], ['bench', 'another bench'], ['pig', 'another pig'], ['rabbit', 'another rabbit'], ['pBlue', 'blue paint for the barn'], ['pGreen', 'green paint for the barn'], ['pPink', 'pink paint for the barn'], ['pGold', 'yellow paint for the barn']];
export const pairOf = k => { const n = PICKS.length, a = hsh(k + 'a') % n; return [PICKS[a][0], PICKS[(a + 1 + hsh(k + 'b') % (n - 1)) % n][0]]; };
export const giftAt = n => GIFTS.find(g => g[1] === n), giftNext = n => GIFTS.find(g => g[1] > n);
const BASE = ['daisy', 'sun', 'tulip', 'lav', 'poppy', 'bell'], MARK = { 7: 'tree', 14: 'tree', 21: 'tree', 30: 'tree', 50: 'tree', 75: 'tree', 100: 'tree' }, BIG = ['tree', 'pond', 'lamp'];
const step = (k, n) => new Date(Date.parse(k + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10), gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const seedOf = (d, k, full) => { const s = d && d.gs && SEEDS.find(x => x[0] === d.gs); return s && full >= s[1] ? s[0] : BASE[hsh(k) % BASE.length]; };
/* A full day grows something for good. Under three quarters it wilts. Under half, or two dry days in a row, a plant dies,
   unless rain was saved: every fifth full day fills one barrel, three at most, and it empties by itself. Three full days in a row bring the last lost plant back.
   More than the goal earns nothing: there is no reason to drink past it. */
export function grow(get, t0, t, goal) {
  const P = []; let dry = 0, run = 0, best = 0, full = 0, rain = 0, saved = 0, last = null, away = 0;
  for (let k = t0; k <= t; k = step(k, 1)) {
    const d = get(k) || {}, r = (d.water || 0) / (k === t ? goal : d.wg || goal); away = d.water ? 0 : away + 1;
    if (r >= 1) {
      const kind = seedOf(d, k, full); run++; full++; best = Math.max(best, run); dry = 0; P.push({ k, kind, s: hsh(k), l: d.water, n: full }); last = { k, t: 'grew', kind };
      const m = MARK[run] || (run > 100 && run % 25 === 0 ? 'tree' : 0); if (m) { P.push({ k, kind: m, s: hsh(k + m), l: d.water, n: full, run }); last.mark = m; }
      if (full % 5 === 0 && rain < 3) { rain++; last.rain = 1; }
      if (run % 3 === 0) { const q = P.filter(p => p.dead && gap(p.dead, k) <= 30).sort((a, b) => a.dead < b.dead ? 1 : -1)[0]; if (q) { q.back = k; delete q.dead; last.back = q.kind; } }
      continue;
    }
    if (k === t || k === t0) continue; // today is still open, and the first day is free
    if (r >= .75) { last = { k, t: 'held' }; continue; } // a near miss only pauses the run
    run = 0; if (away > 3) { last = { k, t: 'away' }; continue; } dry++; // gone for days: the farm waits, it does not empty
    if (r < .5 || dry > 1) {
      const live = P.filter(p => !p.dead), q = live.filter(p => !BIG.includes(p.kind)).pop() || live.filter(p => p.kind === 'tree').pop();
      if (q && rain) { rain--; saved++; last = { k, t: 'saved' }; } else { if (q) q.dead = k; last = { k, t: q ? 'died' : 'dry', kind: q && q.kind }; }
    } else last = { k, t: 'dry' };
  }
  return { P, dry, run, best, full, rain, saved, last, lost: P.filter(p => p.dead).length, alive: P.filter(p => !p.dead).length };
}
// The hour cravings cluster around: at least three within two hours, and at least two in five of all. Minutes since midnight, past 1440 after midnight.
export function sweetHour(L) { if (L.length < 4) return null; let b = null; for (const m of L) { const q = L.filter(x => x >= m && x <= m + 120); if (!b || q.length > b.length) b = q; } return b.length >= 3 && b.length >= L.length * .4 ? b.sort((x, y) => x - y)[Math.floor(b.length / 2)] : null; }

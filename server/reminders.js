// Decides what to say and when. Pure: give it a moment and the data, it returns the messages that are due.
export const DEF = { on: { morn: 1, ask: 1, pre: 1, post: 1, water: 1, prot: 1, bed: 1, eve: 1, evt: 1, win: 1, week: 1, age: 1, load: 1, stale: 1, ppl: 1, life: 1, foc: 1, sup: 1 }, ask: 600, lead: 60, evt: 10, prot: 1200, eve: 1350, q0: 60, q1: 480 };
export const prefs = cfg => { const n = (cfg && cfg.n) || {}; return { ...DEF, ...n, on: { ...DEF.on, ...(n.on || {}) } }; };
const pad = n => String(n).padStart(2, '0');
const addK = (k, n) => new Date(Date.parse(k + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const dow = k => new Date(k + 'T00:00:00Z').getUTCDay();
const med = a => { const s = a.filter(x => x != null && isFinite(x)).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
export function clock(now, tz) {
  let p; try { p = new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now); } catch { return clock(now, 'UTC'); }
  const g = t => p.find(x => x.type === t).value; return { k: `${g('year')}-${g('month')}-${g('day')}`, m: +g('hour') * 60 + +g('minute') };
}
const TRAIN = /\b(gym|handball|training|practice|weights?|lift(ing)?|workout|cardio|run(ning)?|swim(ming)?|football|padel|cycling)\b/i;
export const isTrain = e => !!e.tr || TRAIN.test(e.title || '');
const sport = n => /walk|dog|sauna|ice bath|meditat|massage|commut/i.test(n || '') ? null : /^(activity|other)$/i.test(n || '') ? 'Session' : /weight|lift|strength|functional|powerl|gym/i.test(n) ? 'Gym' : (n || 'Session').replace(/[-_]/g, ' ').replace(/^./, c => c.toUpperCase());

export function look(s) {
  const cfg = s.cfg || {}, set = { water: 8, protein: 180, train: 5, ws: 6, clock: 12, roll: 6, ...(cfg.set || {}) }, N = prefs(cfg), c = clock(s.now, s.tz);
  const late = c.m < set.roll * 60, day = late ? addK(c.k, -1) : c.k, lm = c.m + (late ? 1440 : 0), D = k => s.day(k) || {}, d = D(day);
  const up = m => m < set.roll * 60 ? m + 1440 : m; // a time typed as 1am belongs to the end of the day
  const T = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; const h = Math.floor(m / 60), q = m % 60; return +set.clock === 24 ? `${pad(h)}:${pad(q)}` : `${h % 12 || 12}${q ? ':' + pad(q) : ''}${h < 12 ? 'am' : 'pm'}`; };
  const events = k => [...(D(k).ev || []).map(e => ({ ...e, key: 'e:' + e.id })), ...(cfg.rec || []).filter(r => !r.s && (r.days || []).includes(dow(k)) && k >= (r.from || '') && !(r.skip || []).includes(k)).map(r => ({ ...r, key: 'r:' + r.id }))].filter(e => e.start != null).map(e => ({ ...e, k, done: !!(D(k).done || {})[e.key] }));
  // minutes from now until each event, today and just after midnight
  const evs = [...events(c.k).map(e => ({ ...e, in: e.start - c.m })), ...events(addK(c.k, 1)).map(e => ({ ...e, in: e.start + 1440 - c.m }))].filter(e => !(isTrain(e) && (D(e.k).tp || {}).a === 0)).sort((a, b) => a.in - b.in);
  const w = s.w || { rec: {}, sleep: {}, strain: {}, wo: {} }, nights = Object.keys(w.sleep).sort().slice(-14).map(k => w.sleep[k]);
  const hm = t => t ? +t.slice(11, 13) * 60 + +t.slice(14, 16) : null, wake = med(nights.map(n => hm(n.wake_time_local))), need = med(nights.map(n => n.sleep_needed_hours));
  const lights = nights.length >= 4 && need ? Math.round((wake - need * 60 / .95) / 5) * 5 + 1440 : null;
  const wo = Object.entries(w.wo).map(([id, o]) => ({ id, ...o, t: sport(o.sport) })).filter(o => o.t && o.duration_minutes >= 10);
  const trained = k => new Set([...(D(k).train || []).filter(x => x !== 'rest').map(x => x[0].toUpperCase() + x.slice(1)), ...wo.filter(o => o.date === k && (o.t !== 'Session' || o.duration_minutes >= 20)).map(o => o.t)]).size;
  const back = (dow(day) - set.ws + 7) % 7, week = Array.from({ length: back + 1 }, (_, i) => addK(day, -i)), done = week.reduce((a, k) => a + trained(k), 0);
  return { cfg, set, N, c, day, lm, D, d, up, T, evs, w, lights, wo, trained, week, done };
}

export function due(s) {
  const v = look(s), { cfg, set, N, c, day, lm, d, up, T, evs, w, lights, wo } = v, on = t => !!N.on[t], out = [], was = id => s.sent[id], add = (id, title, body, go, x = {}) => { if (!was(id)) out.push({ id, title, body, go, ttl: 3600, ...x }); };
  const at = (m, win = 45) => lm >= up(m) && lm < up(m) + win, q0 = N.q0, q1 = N.q1, quiet = q0 < q1 ? c.m >= q0 && c.m < q1 : c.m >= q0 || c.m < q1;
  const plan = evs.filter(isTrain), busy = plan.some(e => !e.done && e.in <= N.lead && e.in > -(e.dur || 60) - 45), rec = w.rec[day], sl = w.sleep[day], ans = d.tp, unplanned = !ans && !v.trained(day), next = plan.find(e => e.k === day && e.in > 0 && !e.done);
  const ask = next ? `${next.title} at ${T(next.start)}, as planned? Tap to confirm, move it or rest.` : 'Tap to set the time. I will remind you before it.', A = [{ action: 'ask', title: 'Yes' }, { action: 'rest', title: 'Rest day' }];

  // time-critical, sent whatever the hour
  for (const e of evs) {
    if (e.done || e.in <= 0) continue;
    if (isTrain(e)) { if (on('pre') && e.in <= N.lead) { const r = rec && rec.recovery_score, left = e.in >= 58 && e.in <= 62 ? 'in an hour' : `in ${e.in} min`;
      add(`pre:${e.k}:${e.key}:${e.start}`, `${e.title} ${left}`, `${T(e.start)}. Light carbs and water now, bag packed.${r != null ? r >= 67 ? ` Recovery ${r}%, go for it.` : r >= 34 ? ` Recovery ${r}%, warm up properly.` : ` Recovery is only ${r}%, keep it easy.` : ''}`, 'week', { urgent: 1, ttl: Math.max(300, e.in * 60) }); } }
    else if (on('evt') && e.in <= N.evt) add(`evt:${e.k}:${e.key}:${e.start}`, `${e.title} in ${e.in} min`, `At ${T(e.start)}.`, 'week', { urgent: 1, ttl: Math.max(300, e.in * 60) });
  }
  if (on('foc') && d.ft && s.now >= d.ft.s + d.ft.m * 6e4 && s.now < d.ft.s + d.ft.m * 6e4 + 9e5) add(`foc:${d.ft.s}`, `${d.ft.m} minutes of focus, done`, 'Stand up, drink something, look far away.', 'focus', { urgent: 1, ttl: 900 });
  if (on('post')) {
    for (const o of wo) if (s.now - o.end < 3 * 36e5 && s.now >= o.end) { const g = Math.max(0, set.protein - (d.protein || 0)); add(`post:${o.id}`, `${o.t} done: strain ${(+o.strain || 0).toFixed(1)}`, `${o.duration_minutes} min${o.max_heart_rate ? `, peak ${Math.round(o.max_heart_rate)} bpm` : ''}. ${g ? `Get protein in, ${g} g to go today.` : 'Protein is already done.'} Drink too.`, 'protein', { ttl: 7200 }); }
    if (s.whoop !== 'ok') for (const e of plan) if (!e.done && e.in <= -(e.dur || 60) - 10 && e.in > -(e.dur || 60) - 70) add(`did:${e.k}:${e.key}`, `How was ${e.title}?`, 'Tap to log it, then get some protein in.', 'train', { ttl: 7200 });
  }
  if (on('bed') && lights != null && lm >= lights - 45 && lm < lights) add(`bed:${day}`, 'Start winding down', `Lights out by ${T(lights)} gives you a full night. Phone away.`, 'habits', { ttl: 2700 });
  const fresh = rec && sl && s.now - sl.end < 8 * 36e5 && c.k === day;
  if (on('morn') && fresh) {
    const r = Math.round(rec.recovery_score), h = sl.total_sleep_hours, n = sl.sleep_needed_hours, f = x => { const m = Math.round(x * 60); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} min`; }, q = on('ask') && unplanned;
    add(`morn:${day}`, `Recovery ${r}%${r >= 67 ? ', green light' : r >= 34 ? ', steady day' : ', go easy'}`, `Slept ${f(h)}${n ? h >= n ? ', more than you needed' : `, ${f(n - h)} short of what you needed` : ''}. ${r >= 67 ? 'A hard session fits today.' : r >= 34 ? 'Train, but keep something back.' : 'Light work or rest will pay off.'}${d.one && d.one.t && !d.one.d ? ` One thing today: ${d.one.t}.` : ''}${q ? ' Training today? Tap to answer.' : ''}`, q ? 'ask' : 'today', { ttl: 14400, ...(q ? { actions: A, also: `ask:${day}` } : {}) });
  }
  if (quiet) return out;
  // the daily question, once more four hours later if it is still open
  const asleep = s.whoop === 'ok' && !rec && lm < up(N.ask) + 90; // up later than usual: wait for the morning reading
  if (on('ask') && unplanned && !asleep && !out.length) { if (at(N.ask, 180)) add(`ask:${day}`, 'Training today?', ask, 'ask', { ttl: 10800, actions: A }); else if (lm >= up(N.ask) + 240 && lm < up(N.ask) + 360) add(`ask2:${day}`, 'Still open: training today?', ask, 'ask', { ttl: 7200, actions: A }); }
  // supplements that share an hour share one message; asked once more four hours later
  if (on('sup') && !out.length && !busy) {
    const open = (cfg.sup || []).filter(x => x.m != null && !(d.sp || {})[x.id] && (x.w !== 't' || plan.some(e => e.k === day) || v.trained(day)));
    for (const [tag, add2, win] of [['sup', 0, 150], ['sup2', 240, 120]]) { const at2 = (x, early) => lm >= up(x.m) + add2 - early && lm < up(x.m) + add2 + win && !was(`${tag}:${day}:${x.id}`); if (out.length || !open.some(x => at2(x, 0))) continue; const L = open.filter(x => at2(x, 30));
      const n = L.map(x => x.n).join(', '); add(`${tag}:${day}:${L[0].id}`, tag === 'sup' ? `${n}: taken?` : `Still open: ${n}`, `${L.length === 1 && L[0].d ? `${L[0].d}. ` : ''}Tap to tick it off.`, 'supp', { ttl: 7200, also: L.slice(1).map(x => `${tag}:${day}:${x.id}`) }); }
  }
  if (on('eve') && at(N.eve)) { const L = (cfg.habits || []).filter(h => !(d.h || {})[h.id]).map(h => h.name), mood = !d.mood; if (L.length || mood) add(`eve:${day}`, L.length ? `${L.length} habit${L.length > 1 ? 's' : ''} left today` : 'How did today feel?', `${L.slice(0, 3).join(', ')}${L.length > 3 ? ` and ${L.length - 3} more` : ''}${L.length ? '. ' : ''}${d.one && d.one.t && !d.one.d ? `Still open: ${d.one.t}. ` : ''}${mood ? 'Log your mood and close the day.' : ''}`.trim(), L.length ? 'habits' : 'close', { ttl: 5400 }); }
  if (on('week') && (dow(day) - set.ws + 7) % 7 === 6 && at(N.eve - 150, 90)) { const R = v.week.map(k => (w.rec[k] || {}).recovery_score).filter(x => x != null); add(`week:${day}`, `Your week: ${v.done} of ${set.train} sessions`, `${R.length ? `Recovery averaged ${Math.round(R.reduce((a, b) => a + b, 0) / R.length)}%. ` : ''}Ten minutes now to plan the next one.`, 'week', { ttl: 10800 }); }
  // the rest wait their turn: never on top of another one, never during training
  if (out.length || busy || s.now - (s.last || 0) < 20 * 6e4) return out;
  const nag = (...a) => { if (!out.length) add(...a); }, used = f => [1, 2, 3].some(i => f(v.D(new Date(Date.parse(day) - i * 864e5).toISOString().slice(0, 10)))), start = up(q1), end = Math.max(start + 600, up(N.eve));
  // quiet after a few days, for when a membership has simply ended
  const lately = !s.wAt || s.now - s.wAt < 4 * 864e5;
  if (s.whoop === 'auth' && lately) nag(`auth:${day}`, 'WHOOP needs you to sign in again', 'Open Alerts in the planner and press Connect WHOOP.', 'alerts', { ttl: 43200 });
  if (on('stale') && s.whoop === 'ok' && lately && !rec && lm >= start + 180 && lm < start + 420) nag(`stale:${day}`, 'No recovery from WHOOP yet', 'Open the WHOOP app for a moment so your band can sync.', 'today', { ttl: 7200 });
  if (on('win')) {
    if (v.done >= set.train) nag(`win:${v.week[v.week.length - 1]}`, 'Weekly goal won', `${v.done} of ${set.train} sessions. Anything more is extra.`, 'today', { ttl: 14400 });
    for (const x of cfg.streaks || []) { const n = x.start ? Math.round((Date.parse(day) - Date.parse(x.start)) / 864e5) : 0; if ([7, 14, 21, 30, 50, 75, 100, 150, 200, 300, 365].includes(n) && lm >= start + 120) nag(`streak:${x.id}:${x.start}:${n}`, `${n} days: ${x.name}`, 'Keep it alive today.', 'habits', { ttl: 14400 }); }
  }
  if (on('load') && rec && rec.recovery_score < 34 && ((w.strain[day] || {}).strain || 0) >= 12) nag(`load:${day}`, 'Big day on a low recovery', `Strain is already ${w.strain[day].strain.toFixed(1)}. Keep the rest of today easy.`, 'body');
  if (on('age') && dow(day) === 0 && at(780, 240) && !(cfg.wa || []).some(x => x.k >= day)) nag(`age:${day}`, 'New WHOOP Age today', 'Copy the two numbers from WHOOP, Healthspan.', 'body', { ttl: 14400 });
  for (const x of cfg.sup || []) if (on('sup') && x.left != null && x.left <= 7 && x.of > 7 && lm >= start + 240) nag(`low:${x.id}:${x.of}:${Math.floor(Date.parse(day) / 864e5 / 10)}`, x.left ? `${x.n}: ${x.left} servings left` : `${x.n} is empty`, 'Time to order the next one. Update the number when it arrives.', 'shelf', { ttl: 28800 });
  for (const p of cfg.ppl || []) if (on('ppl') && p.b && day.slice(5) === p.b && lm >= start + 30) nag(`bday:${p.id}:${day}`, `${p.n} has a birthday today`, 'Call, do not text.', 'people', { ttl: 28800 });
  if (on('ppl') && lm >= start + 300 && lm < start + 540 && !Object.keys(s.sent).some(k => k.startsWith(`ppl:${day}`))) { const L = (cfg.ppl || []).filter(p => p.l).map(p => ({ ...p, n2: Math.round((Date.parse(day) - Date.parse(p.l)) / 864e5) })).filter(p => p.n2 > p.e && !Object.keys(s.sent).some(k => k.startsWith('ppl:') && k.endsWith(`:${p.id}`) && s.now - s.sent[k] < 3 * 864e5)).sort((a, b) => b.n2 / b.e - a.n2 / a.e); if (L[0]) nag(`ppl:${day}:${L[0].id}`, `Call ${L[0].n}?`, `${L[0].n2} days since you talked. Five minutes is enough.`, 'people', { ttl: 14400 }); }
  if (on('life') && lm >= start + 200 && lm < start + 480) {
    const has = (k, p) => Object.keys(v.D(k).lg || {}).some(x => x.startsWith(p)), D7 = Array.from({ length: 7 }, (_, i) => addK(day, -i)), n = f => D7.filter(f).length;
    const A = [['calm', n(k => has(k, 'c.') || v.D(k).br || v.D(k).rf || v.D(k).let), 'A quiet two minutes', 'Breathe with the core, or sit outside and do nothing.'], ['people', n(k => has(k, 'p.')), 'Someone would like to hear from you', 'Send a voice note to a person you miss.'], ['growth', n(k => has(k, 'g.') || v.D(k).pg), 'Ten pages tonight?', 'Growth has been quiet this week.'], ['joy', n(k => has(k, 'j.') || (v.D(k).good || []).length), 'Something just for fun', 'Twenty minutes outside, no phone. It counts.']].sort((a, b) => a[1] - b[1])[0];
    if (A[1] <= 1) nag(`life:${day}`, A[2], A[3], 'life', { ttl: 10800 });
  }
  if (on('prot') && at(N.prot, 60) && (d.protein || 0) < set.protein * .8) nag(`prot:${day}`, `${set.protein - (d.protein || 0)} g of protein to go`, `You are at ${d.protein || 0} of ${set.protein} g. One solid meal closes most of it.`, 'protein', { ttl: 5400 });
  if (on('water') && lm >= start + 150 && lm < end) {
    const past = Object.keys(s.sent).filter(k => k.startsWith(`water:${day}:`)), want = set.water * Math.min(1, (lm - start) / (end - start)), have = d.water || 0, max = have || used(x => x.water) ? 3 : 1, last = Math.max(0, ...past.map(k => s.sent[k]));
    if (want - have >= 2 && past.length < max && s.now - last > 150 * 6e4) nag(`water:${day}:${past.length + 1}`, 'Water', `${have} of ${set.water} glasses so far. Have one now.`, 'water', { ttl: 2700 });
  }
  return out;
}
// what the alerts sheet shows as coming up
export function ahead(s) {
  const v = look(s), { N, d, lm, c, up, T, evs, lights, day } = v, L = [], put = (m, t) => { if (m > lm) L.push({ m, at: T(m), t }); }, off = c.k === day ? 0 : 1440;
  if (N.on.ask && !d.tp && !v.trained(day)) put(up(N.ask), 'Training today?');
  for (const e of evs) { if (e.done || e.in <= 0) continue; const m = lm + e.in; if (m >= 1440 + v.set.roll * 60) continue; if (isTrain(e) ? N.on.pre : N.on.evt) put(m - (isTrain(e) ? N.lead : N.evt), `${e.title} at ${T(e.start)}`); }
  if (N.on.sup) for (const x of v.cfg.sup || []) if (x.m != null && x.w !== 't' && !(d.sp || {})[x.id]) put(up(x.m), x.n);
  if (N.on.prot && (d.protein || 0) < v.set.protein * .8) put(up(N.prot), 'Protein check');
  if (N.on.eve) put(up(N.eve), 'Habits and mood');
  if (N.on.bed && lights != null) put(lights - 45, `Wind down, lights out ${T(lights)}`);
  return L.sort((a, b) => a.m - b.m).slice(0, 6);
}

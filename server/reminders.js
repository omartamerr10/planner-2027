import { grow, giftNext, giftAt } from './nature.js';
// Decides what to say and when. Pure: give it a moment and the data, it returns the messages that are due.
export const DEF = { on: { morn: 1, ask: 1, pre: 1, post: 1, water: 1, prot: 1, bed: 1, eve: 1, evt: 1, win: 1, week: 1, age: 1, load: 1, stale: 1, ppl: 1, life: 1, foc: 1, sup: 1, gard: 1, sug: 1, food: 1, wgh: 1, ci: 1, swh: 1 }, wev: 90, ask: 600, lead: 60, evt: 10, prot: 1200, eve: 1350, q0: 60, q1: 480 };
export const prefs = cfg => { const n = (cfg && cfg.n) || {}; return { ...DEF, ...n, on: { ...DEF.on, ...(n.on || {}) } }; };
const pad = n => String(n).padStart(2, '0');
const addK = (k, n) => new Date(Date.parse(k + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const dow = k => new Date(k + 'T00:00:00Z').getUTCDay();
const med = a => { const s = a.filter(x => x != null && isFinite(x)).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
export function clock(now, tz) {
  let p; try { p = new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now); } catch { return clock(now, 'UTC'); }
  const g = t => p.find(x => x.type === t).value; return { k: `${g('year')}-${g('month')}-${g('day')}`, m: +g('hour') * 60 + +g('minute') };
}
const SIP = [{ action: 'sipa', title: 'Drank 250 ml' }, { action: 'sipb', title: 'Drank 500 ml' }];
const TRAIN = /\b(gym|handball|training|practice|weights?|lift(ing)?|workout|cardio|run(ning)?|swim(ming)?|football|padel|cycling)\b/i;
export const isTrain = e => !!e.tr || TRAIN.test(e.title || '');
const sport = n => /walk|dog|sauna|ice bath|meditat|massage|commut/i.test(n || '') ? null : /^(activity|other)$/i.test(n || '') ? 'Session' : /weight|lift|strength|functional|powerl|gym/i.test(n) ? 'Gym' : (n || 'Session').replace(/[-_]/g, ' ').replace(/^./, c => c.toUpperCase());

const hm = t => t ? +t.slice(11, 13) * 60 + +t.slice(14, 16) : null;
export function look(s) {
  const cfg = s.cfg || {}, set = { water: 16, protein: 180, train: 5, ws: 6, clock: 12, roll: 6, ...(cfg.set || {}), ...(!(cfg.gd || {}).t0 && ((cfg.set || {}).water || 8) === 8 ? { water: 16 } : {}) }, N = prefs(cfg), c = clock(s.now, s.tz);
  const late = c.m < set.roll * 60, day = late ? addK(c.k, -1) : c.k, lm = c.m + (late ? 1440 : 0), D = k => s.day(k) || {}, d = D(day);
  const up = m => m < set.roll * 60 ? m + 1440 : m; // a time typed as 1am belongs to the end of the day
  const T = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; const h = Math.floor(m / 60), q = m % 60; return +set.clock === 24 ? `${pad(h)}:${pad(q)}` : `${h % 12 || 12}${q ? ':' + pad(q) : ''}${h < 12 ? 'am' : 'pm'}`; };
  const events = k => [...(D(k).ev || []).map(e => ({ ...e, key: 'e:' + e.id })), ...(cfg.rec || []).filter(r => !r.s && (r.days || []).includes(dow(k)) && k >= (r.from || '') && !(r.skip || []).includes(k)).map(r => ({ ...r, key: 'r:' + r.id }))].filter(e => e.start != null).map(e => ({ ...e, k, done: !!(D(k).done || {})[e.key] }));
  // minutes from now until each event, today and just after midnight
  const evs = [...events(c.k).map(e => ({ ...e, in: e.start - c.m })), ...events(addK(c.k, 1)).map(e => ({ ...e, in: e.start + 1440 - c.m }))].filter(e => !(isTrain(e) && (D(e.k).tp || {}).a === 0)).sort((a, b) => a.in - b.in);
  const w = s.w || { rec: {}, sleep: {}, strain: {}, wo: {} }, nights = Object.keys(w.sleep).sort().slice(-14).map(k => w.sleep[k]);
  const wake = med(nights.map(n => hm(n.wake_time_local))), need = med(nights.map(n => n.sleep_needed_hours));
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
  if (on('sug') && d.cv && s.now >= d.cv + 6e5 && s.now < d.cv + 18e5) add(`crv:${d.cv}`, 'Ten minutes are up', 'Still want it, or has it passed?', 'sugar', { urgent: 1, ttl: 900 });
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
  // no band, or it has been silent for days: three taps in the morning take its place
  const lastRec = Object.keys(w.rec).sort().pop(), bare = !lastRec || lastRec < addK(day, -1), wk = up(q1);
  if (on('ci') && bare && !rec && !d.ci && lm >= wk + 20 && lm < wk + 240) { const q = on('ask') && unplanned; add(`ci:${day}`, 'How did you wake up?', `Three taps, and today has a number.${q ? ' Then tell me if you train.' : ''}`, 'ci', { ttl: 10800 }); }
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
  if (on('week') && (dow(day) - set.ws + 7) % 7 === 6 && at(N.eve - 150, 90)) { const R = v.week.map(k => (w.rec[k] || {}).recovery_score).filter(x => x != null); add(`week:${day}`, `Your week: ${v.done} of ${set.train} sessions`, `${R.length ? `Recovery averaged ${Math.round(R.reduce((a, b) => a + b, 0) / R.length)}%. ` : ''}Three minutes to close it and plan the next one.`, 'review', { ttl: 10800 }); }
  // the rest wait their turn: never on top of another one, never during training
  if (out.length || busy || s.now - (s.last || 0) < 20 * 6e4) return out;
  const nag = (...a) => { if (!out.length) add(...a); }, start = up(q1), end = Math.max(start + 600, up(N.eve));
  // water: from waking until shortly before bed, every wev minutes since the last drink or the last nudge, until the goal is met.
  // It never asks for more than three glasses an hour, and stops asking to catch up when that is no longer sensible.
  const L = g => String(Math.round(g / 4 * 100) / 100), goal = set.water, have = d.water || 0, left = goal - have, woke = sl && hm(sl.wake_time_local) != null ? up(hm(sl.wake_time_local)) : start, stop = (lights != null ? lights : Math.max(woke + 900, up(N.eve) + 90)) - 45;
  const y = v.D(addK(day, -1)), g0 = (cfg.gd || {}).t0, yr = (y.water || 0) / (y.wg || goal);
  const G = s.gard || (g0 ? grow(v.D, g0 > addK(day, -8) ? g0 : addK(day, -8), day, goal) : { alive: 0, run: 0, rain: 0, full: 0, last: null }), alive = G.alive > 0, NM = { daisy: 'daisy', sun: 'sunflower', tulip: 'tulip', lav: 'lavender', poppy: 'poppy', bell: 'bluebell', rose: 'rose', jas: 'jasmine', hib: 'hibiscus', iris: 'iris', lily: 'lily', lotus: 'lotus', moon: 'moonflower', gold: 'golden sunflower', tree: 'tree', pond: 'pond', lamp: 'lantern' };
  if (on('gard') && G.last && G.last.k === addK(day, -1) && lm >= woke + 10 && lm < woke + 240) {
    const e = G.last, ng = giftNext(G.full || 0), nx = ng && ng[1] === G.full + 1 ? `A full day today brings ${ng[2]}.` : G.full >= 31 ? 'A full day today lets you pick a prize.' : "Today's seed is in the pot.", won = giftAt(G.full), go = (t, b) => nag(`gard:${day}`, t, b, 'water', { ttl: 10800, actions: SIP });
    if (e.t === 'grew') go(e.mark ? `A new ${NM[e.mark]} in your garden` : e.back ? `Your ${NM[e.back]} came back to life` : won ? `You earned ${won[2]}`: G.run > 1 ? `${G.run} full days in a row` : `Your ${NM[e.kind]} opened`, `${L(y.water)} L yesterday.${e.rain ? ' You saved a barrel of rain too.' : ''} ${nx} Start with 500 ml.`);
    else if (e.t === 'saved') go('Your saved rain did its job', `${L(y.water || 0)} of ${L(y.wg || goal)} L yesterday, and nothing died. ${G.rain ? `${G.rain} left.` : 'That was the last one.'} 500 ml now.`);
    else if (e.t === 'died') go(`Your ${NM[e.kind] || 'plant'} died last night`, `${L(y.water || 0)} of ${L(y.wg || goal)} L yesterday. Three full days in a row bring it back. 500 ml now.`);
    else if (e.t === 'dry' && !alive) go('A fresh start', 'Plant the first flower today: 500 ml now.');
  }
  if (on('water') && left > 0 && lm >= woke + 15 && lm < stop) {
    const past = Object.keys(s.sent).filter(k => k.startsWith(`water:${day}:`)), drink = Math.max(0, ...(d.wl || []).map(x => +x[0] || 0)), last = Math.max(drink, s.sent[`gard:${day}`] || 0, ...past.map(k => s.sent[k])), hrs = (stop + 45 - lm) / 60, pace = goal * Math.min(1, (lm - woke) / (stop - woke - 45)), save = goal * .5 - have, big = pace - have >= 1.5;
    /* after days of silence, two a day are enough */
    const gone = have === 0 && [1, 2, 3].every(i => !(v.D(addK(day, -i)).water > 0)), pz = giftNext(G.full || 0), prize = pz && pz[1] === G.full + 1 ? pz[2] : '';
    if (s.now - last >= N.wev * 6e4 && !(gone && past.length > 1)) {
      const [t, b2] = left > hrs * 3 && hrs < 3 ? ['One glass before bed', `${L(have)} of ${L(goal)} L. Too late to catch up safely, so have one and start fresh tomorrow.`]
        : save > 0 && hrs < 6 && alive ? G.rain ? ['Tonight may cost you saved rain', `${L(save)} L more keeps it. Sip it, starting with 500 ml.`] : ['A plant dies tonight', `Unless you drink ${L(save)} L more. Sip it, starting with 500 ml.`]
        : !have ? gone ? [['The farm kept your place', 'Everything you earned is still there. 500 ml starts it again.'], ['One bottle brings some green back', '500 ml. That is all for now.']][past.length] : [['First water of the day', prize ? `Today's prize: ${prize}. Start with 500 ml.` : `${L(goal)} L today. Start with 500 ml.`], ['Still dry', '500 ml, and the first patch turns green.'], ['The pot is waiting', `Nothing in yet. 500 ml gets you moving.`], ['Fill a bottle now', 'Keep it where you can see it. Sip, no rush.'], ['A glass counts', '250 ml is a start. The rest can follow.']][past.length % 5]
        : pace - have >= goal * .25 ? ['Your garden is drying out', `${L(have)} of ${L(goal)} L. Have 500 ml now.`]
        : left <= 3 ? ['Almost there', `${L(left)} L and ${prize ? `you earn ${prize}` : "today's flower opens"}.`]
        : ['Time to drink', `${L(have)} of ${L(goal)} L. ${big ? '500' : '250'} ml keeps you on pace.`];
      nag(`water:${day}:${past.length + 1}`, t, b2, 'water', { ttl: Math.min(N.wev, 90) * 60, actions: SIP });
    }
  }
  // food: only while it is being tracked
  const K3 = [0, 1, 2, 3].map(i => v.D(addK(day, -i))), eats = x => (x.food || []).length, track = cfg.fd && (K3.some(eats) || cfg.fd.t0 >= addK(day, -2));
  if (track && on('wgh') && lm >= woke + 12 && lm < woke + 150 && !K3.slice(0, 3).some(x => x.w > 0)) nag(`wgh:${day}`, 'Weigh in before you eat', 'Every third day is enough. It corrects the calories you burn.', 'weigh', { ttl: 5400 });
  if (track && on('food')) {
    const sum = f => Math.round((d.food || []).reduce((a, x) => a + (+x[f] || 0), 0));
    if (!eats(d) && lm >= woke + 270 && lm < woke + 480) nag(`food:${day}`, 'What have you eaten so far?', 'One line is enough: 3 eggs, 200 g rice.', 'food', { ttl: 7200 });
    else if (eats(d) && !d.fc && at(N.eve + 45, 80)) nag(`food2:${day}`, 'Is your food log complete?', `${sum('k')} kcal and ${d.protein || 0} g protein so far. Add what is missing, then close the day.`, 'food', { ttl: 5400 });
  }
  const sg = cfg.sug || {}, sh = sg.h ?? sg.hm; // the hour cravings usually come, set by hand or learned on the page
  if (on('swh') && sh != null && !(d.cv && s.now - d.cv < 6e5) && at(sh - 20, 30)) nag(`swh:${day}`, 'Your sweet hour is close', sg.p && sg.p.t ? `Your plan: ${sg.p.t}` : 'Drink something and have a real snack ready. If one comes, open the wave.', 'craving', { urgent: 1, ttl: 2400 });
  if (on('sug') && !d.sg && at(N.eve + 25, 90)) { let n = 0; for (let i = 1; i < 9 && v.D(addK(day, -i)).sg === 1; i++) n++; nag(`sug:${day}`, 'Any added sugar today?', n > 1 ? `${n > 7 ? 'More than 7' : n} clean days so far. Tap to answer.` : 'Yes or no. Two seconds.', 'sugar', { ttl: 5400, actions: [{ action: 'clean', title: 'None' }, { action: 'sweet', title: 'I had some' }] }); }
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
  return out;
}
// what the alerts sheet shows as coming up
export function ahead(s) {
  const v = look(s), { N, d, lm, c, up, T, evs, lights, day } = v, L = [], put = (m, t) => { if (m > lm) L.push({ m, at: T(m), t }); }, off = c.k === day ? 0 : 1440;
  if (N.on.ask && !d.tp && !v.trained(day)) put(up(N.ask), 'Training today?');
  for (const e of evs) { if (e.done || e.in <= 0) continue; const m = lm + e.in; if (m >= 1440 + v.set.roll * 60) continue; if (isTrain(e) ? N.on.pre : N.on.evt) put(m - (isTrain(e) ? N.lead : N.evt), `${e.title} at ${T(e.start)}`); }
  if (N.on.sup) for (const x of v.cfg.sup || []) if (x.m != null && x.w !== 't' && !(d.sp || {})[x.id]) put(up(x.m), x.n);
  if (N.on.water && (d.water || 0) < v.set.water) { const p = Math.max(0, ...(d.wl || []).map(x => +x[0] || 0), ...Object.keys(s.sent).filter(k => k.startsWith(`water:${day}:`)).map(k => s.sent[k])); if (p) put(lm + Math.max(1, Math.round((p - s.now) / 6e4) + N.wev), 'Water, unless you drink before'); }
  if (N.on.sug && !d.sg) put(up(N.eve) + 25, 'Added sugar today?');
  if (N.on.prot && (d.protein || 0) < v.set.protein * .8) put(up(N.prot), 'Protein check');
  if (N.on.eve) put(up(N.eve), 'Habits and mood');
  if (N.on.bed && lights != null) put(lights - 45, `Wind down, lights out ${T(lights)}`);
  return L.sort((a, b) => a.m - b.m).slice(0, 6);
}

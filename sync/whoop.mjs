// Runs in GitHub Actions. Reads WHOOP, encrypts everything with SYNC_PASSPHRASE and leaves two files in OUT:
//   whoop.enc.json  what the website reads
//   state.enc.json  the WHOOP refresh token, which changes on every use
// Nothing readable is ever written to the repository or the log.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { webcrypto as crypto } from 'node:crypto';

const { WHOOP_CLIENT_ID: ID, WHOOP_CLIENT_SECRET: SECRET, SYNC_PASSPHRASE: PASS, WHOOP_CODE: CODE, REDIRECT_URI } = process.env;
const OUT = process.env.OUT || 'data';
const HOST = process.env.WHOOP_HOST || 'https://api.prod.whoop.com';
const ITER = 600000, DAYS = 45;

if (!ID || !SECRET || !PASS) { console.log('Not set up yet: add the three secrets described in the README.'); process.exit(0); }
if (PASS.length < 12) { console.error('SYNC_PASSPHRASE needs at least 12 characters.'); process.exit(1); }

const b64 = u => Buffer.from(u).toString('base64'), un64 = s => new Uint8Array(Buffer.from(s, 'base64'));
async function keyFor(salt) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(PASS), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function seal(obj) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const d = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFor(salt), new TextEncoder().encode(JSON.stringify(obj)));
  return JSON.stringify({ v: 1, s: b64(salt), i: b64(iv), d: b64(d) });
}
export async function unseal(txt) {
  const b = JSON.parse(txt), d = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(b.i) }, await keyFor(un64(b.s)), un64(b.d));
  return JSON.parse(new TextDecoder().decode(d));
}

async function token(form) {
  const r = await fetch(`${HOST}/oauth/oauth2/token`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: ID, client_secret: SECRET, ...form }) });
  if (!r.ok) throw new Error(`WHOOP refused the sign-in (${r.status}). Connect again from the connect page.`);
  return r.json();
}
await mkdir(OUT, { recursive: true });
let tok;
if (CODE) tok = await token({ grant_type: 'authorization_code', code: CODE.trim(), redirect_uri: REDIRECT_URI });
else {
  let st;
  try { st = await unseal(await readFile(`${OUT}/state.enc.json`, 'utf8')); }
  catch (e) { console.log(e.code === 'ENOENT' ? 'Not connected yet: open the connect page and run this once with the code.' : 'The saved sign-in does not open with this passphrase. Connect again.'); process.exit(e.code === 'ENOENT' ? 0 : 1); }
  tok = await token({ grant_type: 'refresh_token', refresh_token: st.refresh, scope: 'offline' });
}
if (!tok.refresh_token) throw new Error('WHOOP sent no refresh token. The offline permission is missing.');
// saved first: the old refresh token is already dead, so losing the new one would mean signing in again
await writeFile(`${OUT}/state.enc.json`, await seal({ refresh: tok.refresh_token, at: Date.now() }));

const wait = ms => new Promise(r => setTimeout(r, ms));
async function get(path, tries = 0) {
  const r = await fetch(`${HOST}/developer/v2${path}`, { headers: { Authorization: `Bearer ${tok.access_token}` } });
  if ((r.status === 429 || r.status >= 500) && tries < 4) { await wait(Number(r.headers.get('retry-after') || 0) * 1000 || 4000 * 2 ** tries); return get(path, tries + 1); }
  if (!r.ok) throw new Error(`WHOOP answered ${r.status} for ${path.split('?')[0]}`);
  return r.json();
}
async function all(path) {
  const start = new Date(Date.now() - DAYS * 864e5).toISOString(), out = [];
  for (let next = '', i = 0; i < 12; i++) {
    const p = await get(`${path}?limit=25&start=${start}${next ? `&nextToken=${encodeURIComponent(next)}` : ''}`);
    out.push(...(p.records || [])); next = p.next_token; if (!next) break;
  }
  return out;
}
// WHOOP stores UTC plus an offset; the planner thinks in local wall-clock time
const local = (iso, off) => { const m = /^([+-])(\d\d):?(\d\d)$/.exec(off || ''); return new Date(Date.parse(iso) + (m ? (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +m[3]) * 6e4 : 0)).toISOString().slice(0, 16); };
const hours = ms => ms == null ? undefined : Math.round(ms / 36e3) / 100;

const [recovery, sleep, cycles, workouts] = [await all('/recovery'), await all('/activity/sleep'), await all('/cycle'), await all('/activity/workout')];
let body = {}; try { body = await get('/user/measurement/body'); } catch { /* optional */ }

const nights = sleep.filter(s => s.score && !s.nap).map(s => ({ s, date: local(s.end, s.timezone_offset).slice(0, 10) }));
const best = {}; for (const n of nights) if (!best[n.date] || n.s.score.stage_summary.total_in_bed_time_milli > best[n.date].s.score.stage_summary.total_in_bed_time_milli) best[n.date] = n;
const bySleep = Object.fromEntries(nights.map(n => [n.s.id, n.date])), byCycle = Object.fromEntries(nights.map(n => [n.s.cycle_id, n.date]));
const out = {
  whoop_get_recovery: { success: true, recoveries: recovery.filter(r => r.score && (bySleep[r.sleep_id] || byCycle[r.cycle_id])).map(r => ({ date: bySleep[r.sleep_id] || byCycle[r.cycle_id], recovery_score: r.score.recovery_score, hrv_milli: r.score.hrv_rmssd_milli, resting_heart_rate: r.score.resting_heart_rate, spo2_percentage: r.score.spo2_percentage, skin_temp_celsius: r.score.skin_temp_celsius })) },
  whoop_get_sleep: { success: true, sleep: Object.values(best).map(({ s, date }) => {
    const g = s.score.stage_summary, n = s.score.sleep_needed || {}, asleep = g.total_light_sleep_time_milli + g.total_slow_wave_sleep_time_milli + g.total_rem_sleep_time_milli;
    return { date, is_nap: false, bed_time_local: local(s.start, s.timezone_offset), wake_time_local: local(s.end, s.timezone_offset), total_sleep_hours: hours(asleep), sleep_stages: { light_hours: hours(g.total_light_sleep_time_milli), deep_hours: hours(g.total_slow_wave_sleep_time_milli), rem_hours: hours(g.total_rem_sleep_time_milli), awake_hours: hours(g.total_awake_time_milli) }, sleep_performance_percentage: s.score.sleep_performance_percentage, sleep_efficiency_percentage: s.score.sleep_efficiency_percentage, sleep_consistency_percentage: s.score.sleep_consistency_percentage, respiratory_rate: s.score.respiratory_rate, sleep_needed_hours: hours((n.baseline_milli || 0) + (n.need_from_sleep_debt_milli || 0) + (n.need_from_recent_strain_milli || 0) + (n.need_from_recent_nap_milli || 0)) || undefined };
  }) },
  whoop_get_strain: { success: true,
    daily_strain: cycles.filter(c => c.score && byCycle[c.id]).map(c => ({ date: byCycle[c.id], strain: c.score.strain, kilojoules: c.score.kilojoule, steps: c.step_count })),
    workouts: workouts.filter(w => w.score).map(w => { const z = w.score.zone_durations || {}; return { date: local(w.start, w.timezone_offset).slice(0, 10), started_local: local(w.start, w.timezone_offset), sport: w.sport_name, strain: w.score.strain, kilojoules: w.score.kilojoule, max_heart_rate: w.score.max_heart_rate, duration_minutes: Math.round((Date.parse(w.end) - Date.parse(w.start)) / 6e4), heart_rate_zones: Object.fromEntries(['zero', 'one', 'two', 'three', 'four', 'five'].map((n, i) => [`zone_${i}_minutes`, Math.round((z[`zone_${n}_milli`] || 0) / 6e4)])) }; }) },
  whoop_get_profile: { success: true, body: { height_cm: body.height_meter && Math.round(body.height_meter * 100), weight_kg: body.weight_kilogram, max_heart_rate: body.max_heart_rate } },
  at: Date.now()
};
await writeFile(`${OUT}/whoop.enc.json`, await seal(out));
console.log('Done. Readings encrypted and saved.');

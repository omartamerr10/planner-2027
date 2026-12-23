// The planner's own server: one small object that keeps the data, reads WHOOP and sends the reminders.
// It runs in its owner's Cloudflare account. Everything except the WHOOP callbacks needs a signed-in device.
import { DurableObject } from 'cloudflare:workers';
import { newKeys, send, b64u } from './push.js';
import { SCOPE, empty, merge, payloads } from './whoop.js';
import { due, ahead, clock } from './reminders.js';
import { food } from './food.js';
import { reading } from './health.js';
import { grow } from './nature.js';

const enc = new TextEncoder(), sha = async s => b64u(await crypto.subtle.digest('SHA-256', enc.encode(s))), rand = n => b64u(crypto.getRandomValues(new Uint8Array(n)));
const same = (a, b) => { if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return !x; };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const page = (t, p, app) => new Response(`<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${t}</title><body style="margin:0;min-height:100vh;display:grid;place-content:center;gap:12px;padding:24px;text-align:center;background:#0b0f1e;color:#fbf8f2;font:18px/1.5 system-ui"><h1 style="margin:0;font-size:28px">${t}</h1><p style="margin:0;color:#d0d5e4">${p}</p>${app ? `<a href="${app}" style="color:#8ff5cf">Open the planner</a>` : ''}`, { headers: { 'Content-Type': 'text/html;charset=utf-8', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'" } });
const err = (code, status, message) => Object.assign(new Error(message), { code, status });
const DAY = 864e5, MIN = 6e4, ID = /^(cfg|d\d{4}-\d\d-\d\d)$/;

export class Planner extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.s = ctx.storage; this.host = env.WHOOP_HOST || 'https://api.prod.whoop.com'; }
  now() { return Date.now(); }
  async fetch(req) {
    const u = new URL(req.url), p = u.pathname;
    try {
      if (!await this.s.getAlarm()) await this.s.setAlarm(this.now() + 1000);
      if (p === '/tick') return json({ ok: 1 });
      if (p === '/whoop/callback') return await this.callback(u);
      if (p === '/whoop/hook' && req.method === 'POST') return await this.hook(req);
      if (p === '/health' && req.method === 'POST') return json(await this.health(req));
      if (p === '/hello') return json({ planner: 1, claimed: !!await this.s.get('auth') });
      const body = req.method === 'GET' ? {} : await this.body(req);
      if (p === '/login') return json(await this.login(body));
      const tok = (req.headers.get('Authorization') || '').replace(/^Bearer /, ''), me = tok && await sha(tok);
      if (!me || !await this.s.get('tok:' + me)) throw err('auth', 401, 'This device is not signed in.');
      if (p === '/sync' && req.method === 'GET') return json(await this.pull(+u.searchParams.get('since') || 0));
      if (p === '/sync') return json(await this.put(body.docs || {}, body.base || {}));
      if (p === '/tz') { clock(this.now(), String(body.tz)); await this.s.put('tz', String(body.tz).slice(0, 60)); return json({ ok: 1 }); }
      if (p === '/food') return json(await food(u.searchParams, this.env.FOOD_HOST));
      if (p === '/health/key') { const k = rand(18); await this.s.put('hkey', await sha(k)); return json({ key: k }); }
      if (p === '/state') return json(await this.state(me));
      if (p === '/push/on') return json(await this.subscribe(me, body));
      if (p === '/push/off') { await this.s.delete('sub:' + me); return json({ ok: 1 }); }
      if (p === '/push/test') { const r = await this.tell({ id: 'test', title: 'It works', body: 'Your reminders will look like this.', go: 'today', ttl: 300, urgent: 1 }, me); return json(r); }
      if (p === '/logout') { await this.s.delete(['tok:' + me, 'sub:' + me]); return json({ ok: 1 }); }
      if (p === '/whoop/app') return json(await this.app(body, u));
      if (p === '/whoop/refresh') { const m = await this.s.get('wmeta'); if (m && m.state === 'ok' && this.now() - (m.at || 0) > 45e3) await this.read(3).catch(() => { }); return json({ ok: 1 }); }
      if (p === '/whoop') return json({ state: ((await this.s.get('wmeta')) || {}).state || 'none', ...payloads(await this.data(), u.searchParams.get('from') || '') });
      return json({ error: 'Not found' }, 404);
    } catch (e) { return json({ error: e.status ? e.message : 'Something went wrong on the server.', code: e.code }, e.status || 500); }
  }
  async body(req) { const t = await req.text(); if (t.length > 15e5) throw err('big', 413, 'Too much at once.'); try { return JSON.parse(t || '{}') || {}; } catch { throw err('bad', 400, 'Not JSON.'); } }

  /* ---------- sign-in: the first device sets the password, later ones must know it ---------- */
  async login({ key, name }) {
    if (typeof key !== 'string' || key.length < 40 || key.length > 100) throw err('bad', 400, 'Missing password.');
    const f = (await this.s.get('fails')) || { n: 0, at: 0 }; if (f.n >= 8 && this.now() - f.at < 15 * MIN) throw err('wait', 429, 'Too many tries. Wait 15 minutes.');
    const h = await sha(key), a = await this.s.get('auth');
    if (a && !same(a, h)) { await this.s.put('fails', { n: this.now() - f.at < 15 * MIN ? f.n + 1 : 1, at: this.now() }); throw err('pass', 403, 'That is not the password you chose.'); }
    if (!a) await this.s.put('auth', h);
    const tok = rand(32); await this.s.put('tok:' + await sha(tok), { at: this.now(), name: String(name || '').slice(0, 60) }); await this.s.delete('fails'); return { token: tok, fresh: !a };
  }

  /* ---------- the planner's documents. A device says which version it started from; if another device changed it since, it gets that one back to merge ---------- */
  async pull(since) {
    const rev = (await this.s.get('rev')) || 0, w = ((await this.s.get('wmeta')) || {}).at || 0, docs = {};
    if (since < rev) for (const [k, v] of await this.s.list({ prefix: 'doc:' })) if (v.r > since) docs[k.slice(4)] = v.d;
    return { rev, w, docs };
  }
  async put(docs, base) {
    let rev = (await this.s.get('rev')) || 0; const out = {}, clash = {}, ids = Object.keys(docs).filter(id => ID.test(id)); rev++;
    for (const id of ids) { const d = docs[id], o = await this.s.get('doc:' + id); if (!d || typeof d !== 'object') continue; const ot = o ? +o.d.t || 0 : 0; if (o && id in base && ot !== +base[id] && ot !== (+d.t || 0)) { clash[id] = o.d; continue; } if (!o || id in base || (+d.t || 0) >= ot) out['doc:' + id] = { r: rev, d }; }
    const L = Object.entries(out); for (let i = 0; i < L.length; i += 100) await this.s.put(Object.fromEntries(L.slice(i, i + 100)));
    await this.s.put('rev', rev); return { rev, ...(Object.keys(clash).length ? { clash } : {}) };
  }

  /* ---------- Apple Health, from a Shortcut. Its key can only add readings: it cannot read anything ---------- */
  async health(req) {
    if (+req.headers.get('Content-Length') > 2e5) throw err('big', 413, 'Too much at once.');
    const type = req.headers.get('Content-Type') || ''; let b;
    try { b = /form/.test(type) ? Object.fromEntries(await req.formData()) : JSON.parse(await req.text()); } catch { throw err('bad', 400, 'Send a form or JSON.'); }
    const h = await this.s.get('hkey'); if (!h || !same(h, await sha(String((b && b.key) || '').trim()))) throw err('auth', 401, 'That key is not right. Make a new one in the planner, under Alerts.');
    const cfg = ((await this.s.get('doc:cfg')) || {}).d || {}, x = reading(b); if (!Object.keys(x).length) throw err('bad', 400, 'The key is right, but no reading arrived. Fields: steps, sleep, resting, hrv, weight.');
    const c = clock(this.now(), await this.s.get('tz')), late = c.m < ((cfg.set || {}).roll ?? 6) * 60, day = /^\d{4}-\d\d-\d\d$/.test(b.date || '') ? b.date : late ? new Date(Date.parse(c.k) - DAY).toISOString().slice(0, 10) : c.k;
    const o = (await this.s.get('doc:health')) || { d: { t: 0, d: {} } }, D = o.d.d, was = D[day] || {}; D[day] = { ...was, ...x, ...(x.st != null ? { st: Math.max(x.st, was.st || 0) } : {}) };
    for (const k of Object.keys(D).sort().slice(0, -800)) delete D[k];
    const rev = ((await this.s.get('rev')) || 0) + 1; await this.s.put({ 'doc:health': { r: rev, d: { t: this.now(), d: D } }, rev }); return { saved: day, ...x };
  }

  /* ---------- push ---------- */
  async keys() { let k = await this.s.get('vapid'); if (!k) { k = await newKeys(); await this.s.put('vapid', k); } return k; }
  async subscribe(me, { sub, site, name }) {
    if (!sub || !(this.env.DEV ? /^http/ : /^https:\/\//).test(sub.endpoint) || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) throw err('bad', 400, 'That is not a push address.');
    for (const [k, v] of await this.s.list({ prefix: 'sub:' })) if (v.endpoint === sub.endpoint && k !== 'sub:' + me) await this.s.delete(k);
    await this.s.put('sub:' + me, { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth }, name: String(name || '').slice(0, 60) }); if (/^https?:\/\//.test(site || '')) await this.s.put('site', site.split('#')[0]); return { ok: 1 };
  }
  async tell(m, only) {
    const site = (await this.s.get('site')) || 'https://omartamerr10.github.io/planner-2027/', keys = await this.keys(), url = h => `${site}#go=${h}`; let ok = 0, last = '';
    const subs = only ? [['sub:' + only, await this.s.get('sub:' + only)]] : [...await this.s.list({ prefix: 'sub:' })];
    for (const [k, sub] of subs) { if (!sub) continue; try {
      const r = await send(sub, { title: m.title, body: m.body, url: url(m.go), tag: m.id, ttl: m.ttl, urgent: m.urgent, actions: (m.actions || []).map(a => ({ ...a, url: url(a.action) })) }, keys, site);
      if (r.status === 404 || r.status === 410) { await this.s.delete(k); last = 'This device stopped accepting notifications. Turn them on again.'; } else if (r.ok) ok++; else last = `The push service answered ${r.status}: ${(await r.text()).slice(0, 120)}`;
    } catch { last = 'The push service could not be reached.'; } }
    return { sent: ok, ...(last ? { problem: last } : {}) };
  }

  /* ---------- WHOOP ---------- */
  async data() { return this.w ??= (await this.s.get('wdata')) || empty(); }
  async app({ id, secret }, u) {
    if (id || secret) { if (!id || !secret) throw err('bad', 400, 'WHOOP gives you two values. Both are needed.'); await this.s.put('app', { id: String(id).trim(), secret: String(secret).trim() }); }
    const a = await this.s.get('app'); if (!a) throw err('bad', 400, 'Add the Client ID and Client Secret first.');
    const state = rand(18), back = `${u.origin}/whoop/callback`; await this.s.put('oauth', { state, back, at: this.now() });
    return { url: `${this.host}/oauth/oauth2/auth?${new URLSearchParams({ client_id: a.id, redirect_uri: back, response_type: 'code', scope: SCOPE, state })}` };
  }
  async callback(u) {
    const o = await this.s.get('oauth'), app = (await this.s.get('site')) || 'https://omartamerr10.github.io/planner-2027/', bad = t => page('WHOOP is not connected yet', t, app);
    if (!o || !same(o.state, u.searchParams.get('state') || '') || this.now() - o.at > 15 * MIN) return bad('That sign-in is too old. Start again from the planner.');
    await this.s.delete('oauth'); if (!u.searchParams.get('code')) return bad('WHOOP did not give permission.');
    try { await this.token({ grant_type: 'authorization_code', code: u.searchParams.get('code'), redirect_uri: o.back }); } catch (e) { return bad(e.code === 'auth' ? 'WHOOP refused the Client ID or Client Secret. Check both and try again.' : 'WHOOP did not answer. Try again in a minute.'); }
    await this.s.put('wmeta', { state: 'ok', at: 0, fill: this.now() - 3 * DAY, first: this.now() }); await this.s.setAlarm(this.now() + 200);
    return page('WHOOP is connected', 'It now updates by itself. You can close this tab and go back to the planner.', app);
  }
  async token(form) {
    const a = await this.s.get('app'), r = await fetch(`${this.host}/oauth/oauth2/token`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: a.id, client_secret: a.secret, ...form }) });
    if (r.status === 400 || r.status === 401 || r.status === 403) throw err('auth', 502, 'WHOOP refused the sign-in.'); if (!r.ok) throw err('busy', 502, 'WHOOP did not answer.');
    const t = await r.json(); if (!t.refresh_token) throw err('auth', 502, 'WHOOP sent no refresh token.');
    await this.s.put('wtok', { access: t.access_token, refresh: t.refresh_token, exp: this.now() + ((t.expires_in || 3600) - 120) * 1000 }); return t.access_token;
  }
  // each refresh token works once, so two callers must share one refresh
  async access(force) { const t = await this.s.get('wtok'); if (!t) throw err('auth', 502, 'Not connected.'); if (!force && t.exp > this.now()) return t.access; return this.tokP ??= this.token({ grant_type: 'refresh_token', refresh_token: t.refresh, scope: 'offline' }).finally(() => { this.tokP = null; }); }
  async get(path, tries = 0) {
    const r = await fetch(`${this.host}/developer/v2${path}`, { headers: { Authorization: `Bearer ${await this.access(tries === 1)}` } });
    if (r.status === 401 && !tries) return this.get(path, 1); if (r.status === 404) return {}; if (!r.ok) throw err(r.status === 401 ? 'auth' : 'busy', 502, `WHOOP answered ${r.status}`); return r.json();
  }
  async all(path, from, to) { const out = []; let next = ''; for (let i = 0; i < 9; i++) { const p = await this.get(`${path}?limit=25&start=${new Date(from).toISOString()}${to ? `&end=${new Date(to).toISOString()}` : ''}${next ? `&nextToken=${encodeURIComponent(next)}` : ''}`); out.push(...(p.records || [])); next = p.next_token; if (!next) break; } return out; }
  read(days) { return this.readP ??= this.readNow(days).finally(() => { this.readP = null; }); }
  async readNow(days) {
    const m = (await this.s.get('wmeta')) || {}, now = this.now(), from = days ? now - days * DAY : m.fill - 50 * DAY, to = days ? null : m.fill; let n = 0;
    try {
      // one after the other, well under WHOOP's limits
      const got = { recovery: await this.all('/recovery', from, to), sleep: await this.all('/activity/sleep', from, to), cycles: await this.all('/cycle', from, to), workouts: await this.all('/activity/workout', from, to) }; n = got.cycles.length + got.sleep.length;
      const w = await this.data(), was = JSON.stringify({ ...w, at: 0 }); merge(w, got, from, to || now + DAY);
      if (days && (!w.body || now - (w.body.at || 0) > DAY)) { const b = await this.get('/user/measurement/body'); if (b.max_heart_rate) w.body = { height_cm: b.height_meter && Math.round(b.height_meter * 100), weight_kg: b.weight_kilogram, max_heart_rate: b.max_heart_rate, at: now }; }
      const changed = JSON.stringify({ ...w, at: 0 }) !== was; if (days) w.at = now; if (changed) await this.s.put('wdata', w);
      // three empty stretches of 50 days in a row: that was the beginning
      const q = { ...((await this.s.get('wmeta')) || {}), state: 'ok', seen: now, tries: 0, ...(changed || !m.at ? { at: now } : {}) }; if (!days) { q.dry = n ? 0 : (q.dry || 0) + 1; q.fill = q.dry < 3 && from > now - 2400 * DAY ? from : 0; if (!q.fill) q.full = 1; } await this.s.put('wmeta', q);
    } catch (e) { const q = (await this.s.get('wmeta')) || {}; await this.s.put('wmeta', { ...q, state: e.code === 'auth' ? 'auth' : q.state, seen: now, tries: (q.tries || 0) + 1, why: e.message }); throw e; }
  }
  async hook(req) {
    const raw = await req.text(), a = await this.s.get('app'), ts = req.headers.get('X-WHOOP-Signature-Timestamp') || ''; if (!a || raw.length > 4000) return json({}, 401);
    const k = await crypto.subtle.importKey('raw', enc.encode(a.secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), sig = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(ts + raw)))));
    if (!same(sig, req.headers.get('X-WHOOP-Signature') || '')) return json({}, 401);
    // answer at once, read a moment later: WHOOP often sends sleep and recovery together
    await this.s.put('poke', 1); await this.s.setAlarm(this.now() + 4000); return json({ ok: 1 });
  }

  /* ---------- the clock: once a minute ---------- */
  async alarm() {
    const now = this.now(); await this.s.setAlarm(Math.floor(now / MIN) * MIN + MIN + 500); // first, so a mistake below can never stop the clock
    if (!await this.s.get('auth')) return;
    try {
      const m = await this.s.get('wmeta'), poke = await this.s.get('poke');
      if (m && m.state === 'ok') {
        if (!m.fill && !m.full && m.seen) { m.fill = Math.min(now - 3 * DAY, ...Object.keys((await this.data()).rec).map(k => Date.parse(k))); await this.s.put('wmeta', m); } // an earlier version stopped after a year
        const gap = [10, 1, 3, 10, 30][Math.min(4, m.tries || 0)] * MIN;
        if (poke || !m.seen || now - m.seen >= gap) { await this.s.delete('poke'); await this.read(m.seen && !(now - m.seen > DAY) ? 3 : 8); } else if (m.fill) await this.read(0);
      }
    } catch { /* noted in wmeta, tried again later */ }
    try { await this.remind(); } catch (e) { console.log('reminders', e.message); }
  }
  async view() {
    const c = clock(this.now(), await this.s.get('tz')), ks = Array.from({ length: 11 }, (_, i) => new Date(Date.parse(c.k) + (i - 9) * DAY).toISOString().slice(0, 10)), got = await this.s.get(['doc:cfg', 'doc:health', ...ks.map(k => 'doc:d' + k)]), g = id => (got.get('doc:' + id) || {}).d, m = (await this.s.get('wmeta')) || {}, log = (await this.s.get('sent')) || { ids: {}, last: 0 };
    // the garden needs every day since it was planted; it is worked out again only when a recent day changed
    const G0 = g('cfg'), t0 = ((G0 || {}).gd || {}).t0; let gard = null;
    if (t0) { const roll = ((G0.set || {}).roll ?? 6) * 60, day = c.m < roll ? new Date(Date.parse(c.k) - DAY).toISOString().slice(0, 10) : c.k, goal = (G0.set || {}).water || 16, sig = [1, day, t0, goal, ...ks.map(k => (g('d' + k) || {}).t || 0)].join(), o = await this.s.get('gard');
      if (o && o.sig === sig) gard = o.g; else { const D = {}; for (const [k, v] of await this.s.list({ prefix: 'doc:d' })) D[k.slice(5)] = v.d; const { P, ...q } = grow(k => D[k], t0, day, goal); gard = q; await this.s.put('gard', { sig, g: q }); } }
    return { gard, now: this.now(), tz: await this.s.get('tz'), cfg: g('cfg'), hl: (g('health') || {}).d || {}, day: k => g('d' + k), w: await this.data(), whoop: m.state || 'none', wAt: m.at || 0, sent: log.ids, last: log.last };
  }
  async remind() {
    if (!(await this.s.list({ prefix: 'sub:', limit: 1 })).size) return; const v = await this.view(); if (!v.cfg) return;
    const L = due(v); if (!L.length) return; const ids = { ...v.sent };
    for (const k in ids) if (v.now - ids[k] > 9 * DAY && !/^(streak|win):/.test(k)) delete ids[k];
    for (const x of L) { ids[x.id] = v.now; for (const k of [].concat(x.also || [])) ids[k] = v.now; } await this.s.put('sent', { ids, last: v.now }); // written before sending: better to miss one than to repeat it all night
    for (const x of L) await this.tell(x);
  }
  async state(me) {
    const v = await this.view(), m = (await this.s.get('wmeta')) || {}, sub = await this.s.get('sub:' + me);
    return { key: (await this.keys()).pub, push: sub ? sub.endpoint : null, devices: (await this.s.list({ prefix: 'sub:' })).size, whoop: { state: m.state || 'none', app: !!await this.s.get('app'), at: m.seen || 0, days: Object.keys(v.w.rec).length, filling: !!m.fill, why: m.tries ? m.why : '' }, health: { on: !!await this.s.get('hkey'), at: ((await this.s.get('doc:health')) || { d: {} }).d.t || 0 }, ahead: v.cfg ? ahead(v) : [] };
  }
}

const OK = /^(https:\/\/omartamerr10\.github\.io|http:\/\/localhost(:\d+)?)$/;
export default {
  async fetch(req, env) {
    const o = req.headers.get('Origin') || '', cors = OK.test(o) ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Headers': 'authorization,content-type', 'Access-Control-Allow-Methods': 'GET,POST', 'Access-Control-Max-Age': '86400', Vary: 'Origin' } : {};
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const p = new URL(req.url).pathname; if (p === '/') return page('The planner is running', 'This address goes in the planner, under Alerts.', 'https://omartamerr10.github.io/planner-2027/'); if (p === '/tick') return new Response(null, { status: 404 });
    const a = await env.PLANNER.getByName('me').fetch(req), r = new Response(a.body, a); for (const h in cors) r.headers.set(h, cors[h]); return r;
  },
  // a second clock, in case the first one is ever lost
  async scheduled(_, env) { await env.PLANNER.getByName('me').fetch('https://planner/tick'); }
};

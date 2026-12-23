// Reads what a Shortcut sends. Shortcuts formats numbers the way the phone does, so "7,412 count", "52 bpm", "7 hr 12 min",
// Arabic digits and one value per line are all understood. Anything outside human limits is dropped.
const digits = s => String(s).replace(/[\u0660-\u0669]/g, c => c.charCodeAt(0) - 0x660).replace(/\u066b/g, '.').replace(/\u066c/g, ',').replace(/(\d)[,\u00a0\u202f](?=\d{3}(?!\d))/g, '$1').replace(/(\d),(\d)/g, '$1.$2');
const list = v => (Array.isArray(v) ? v : String(v ?? '').split(/\r?\n/)).map(x => { if (typeof x === 'number') return x; const m = /-?\d+(?:\.\d+)?/.exec(digits(x)); return m ? +m[0] : NaN; }).filter(Number.isFinite);
const sum = L => L.reduce((a, b) => a + b, 0), within = (v, a, b, n = 0) => v != null && v >= a && v <= b ? Math.round(v * 10 ** n) / 10 ** n : undefined;
// hours: "7:12", "7 hr 12 min", 7.2, 432 minutes or 25920 seconds
const hours = v => { if (v == null || v === '') return; const one = x => { if (typeof x === 'number') return x; x = digits(x); let m = /^\s*(\d+):(\d\d)(?::(\d\d))?\s*$/.exec(x); if (m) return (+m[1] * 3600 + +m[2] * 60 + +(m[3] || 0)) + 1e-6; m = /(\d+(?:\.\d+)?)\s*h[a-z]*\.?\s*(?:(\d+)\s*m)?/i.exec(x); if (m) return +m[1] * 3600 + +(m[2] || 0) * 60 + 1e-6; return list(x)[0]; }; const L = (Array.isArray(v) ? v : String(v).split(/\r?\n/)).map(one).filter(Number.isFinite); if (!L.length) return; const s = sum(L); return s > 960 ? s / 3600 : s > 16 ? s / 60 : s; };
export function reading(b) {
  const L = k => list(b[k]), mean = a => a.length ? sum(a) / a.length : null, st = L('steps'), rh = L('resting'), hv = L('hrv'), w = L('weight').map(v => /\blbs?\b|pound/i.test(String(b.weight)) ? v * .45359 : v);
  const o = { st: within(st.length ? sum(st) : null, 1, 120000), sl: within(hours(b.sleep) ?? null, .5, 16, 1), rh: within(mean(rh), 25, 130), hv: within(mean(hv), 4, 300), w: within(w.length ? w[w.length - 1] : null, 30, 250, 1) };
  for (const k in o) if (o[k] === undefined) delete o[k]; return o;
}

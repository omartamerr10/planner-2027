// Packaged food from Open Food Facts, a database filled in by volunteers (ODbL). Only the product number or the words typed go there.
const UA = { 'User-Agent': 'Planner2027/1.0 (https://github.com/omartamerr10/planner-2027)' }, F = 'code,product_name,product_name_en,brands,nutriments,serving_quantity,quantity';
const num = v => { v = typeof v === 'string' ? parseFloat(v) : v; return typeof v === 'number' && isFinite(v) && v >= 0 ? v : null; };
// per 100 g or ml: kcal, protein, carbs, fat, fibre, sugar, sodium in mg, saturated fat, added sugar
export function tidy(p) {
  const n = (p && p.nutriments) || {}, g = k => num(n[k + '_100g']), kj = g('energy-kj') ?? g('energy'), kcal = g('energy-kcal') ?? (kj != null ? kj / 4.184 : null), so = g('sodium') ?? (g('salt') != null ? g('salt') / 2.5 : null);
  const name = String(p.product_name_en || p.product_name || '').trim(), brand = String(p.brands || '').split(',')[0].trim(), sg = num(p.serving_quantity);
  return { b: String(p.code || ''), n: ((brand && !name.toLowerCase().includes(brand.toLowerCase()) ? brand + ' ' : '') + (name || 'Unnamed product')).slice(0, 70), v: [kcal, g('proteins'), g('carbohydrates'), g('fat'), g('fiber'), g('sugars'), so != null ? so * 1000 : null, g('saturated-fat'), g('added-sugars')].map(x => x == null ? null : Math.round(x * 100) / 100), sg: sg && sg > 0 && sg < 2000 ? sg : null };
}
const get = async u => { let r; try { r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(9000) }); } catch { throw Object.assign(new Error('Open Food Facts is slow right now. Type the label, or try again.'), { status: 502, code: 'busy' }); } if (r.status === 404) return {}; if (!r.ok) throw Object.assign(new Error(r.status === 429 ? 'Too many lookups at once. Wait a minute.' : 'Open Food Facts did not answer. Type the label, or try again.'), { status: 502, code: 'busy' }); return r.json(); };
export async function food(q, host = 'https://world.openfoodfacts.org') {
  const code = (q.get('code') || '').replace(/\D/g, ''), words = (q.get('q') || '').trim().slice(0, 60);
  if (code.length >= 8 && code.length <= 14) { const j = await get(`${host}/api/v2/product/${code}.json?fields=${F}`); return { p: j.product && j.status !== 0 ? tidy({ code, ...j.product }) : null }; }
  if (words.length < 2) throw Object.assign(new Error('Type at least two letters.'), { status: 400, code: 'bad' });
  const j = await get(`${host}/cgi/search.pl?search_terms=${encodeURIComponent(words)}&search_simple=1&action=process&json=1&page_size=20&fields=${F}`);
  return { L: (j.products || []).map(tidy).filter(p => p.v[0] != null && p.n !== 'Unnamed product').slice(0, 12) };
}

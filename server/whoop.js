// Turns WHOOP's API records into the day by day shape the planner reads
export const SCOPE = 'offline read:recovery read:cycles read:sleep read:workout read:body_measurement read:profile';
// WHOOP stores UTC plus an offset; the planner thinks in local wall-clock time
const local = (iso, off) => { const m = /^([+-])(\d\d):?(\d\d)$/.exec(off || ''); return new Date(Date.parse(iso) + (m ? (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +m[3]) * 6e4 : 0)).toISOString().slice(0, 16); };
const hours = ms => ms == null ? undefined : Math.round(ms / 36e3) / 100;
export const empty = () => ({ rec: {}, sleep: {}, strain: {}, wo: {}, nap: {}, cyc: {}, body: null, at: 0 });

export function merge(w, { recovery, sleep, cycles, workouts }, from, to) {
  const nights = sleep.filter(s => s.score && !s.nap).map(s => ({ s, date: local(s.end, s.timezone_offset).slice(0, 10) })), best = {}, bySleep = {};
  for (const n of nights) { bySleep[n.s.id] = n.date; w.cyc[n.s.cycle_id] = n.date; const b = best[n.date]; if (!b || n.s.score.stage_summary.total_in_bed_time_milli > b.score.stage_summary.total_in_bed_time_milli) best[n.date] = n.s; }
  for (const date in best) {
    const s = best[date], g = s.score.stage_summary, n = s.score.sleep_needed || {}, asleep = g.total_light_sleep_time_milli + g.total_slow_wave_sleep_time_milli + g.total_rem_sleep_time_milli;
    w.sleep[date] = { date, is_nap: false, bed_time_local: local(s.start, s.timezone_offset), wake_time_local: local(s.end, s.timezone_offset), end: Date.parse(s.end), total_sleep_hours: hours(asleep), sleep_stages: { light_hours: hours(g.total_light_sleep_time_milli), deep_hours: hours(g.total_slow_wave_sleep_time_milli), rem_hours: hours(g.total_rem_sleep_time_milli), awake_hours: hours(g.total_awake_time_milli) }, sleep_performance_percentage: s.score.sleep_performance_percentage, sleep_efficiency_percentage: s.score.sleep_efficiency_percentage, sleep_consistency_percentage: s.score.sleep_consistency_percentage, respiratory_rate: s.score.respiratory_rate, sleep_needed_hours: hours((n.baseline_milli || 0) + (n.need_from_sleep_debt_milli || 0) + (n.need_from_recent_strain_milli || 0) + (n.need_from_recent_nap_milli || 0)) || undefined };
  }
  for (const r of recovery) { const date = bySleep[r.sleep_id] || w.cyc[r.cycle_id]; if (r.score && date) w.rec[date] = { date, recovery_score: r.score.recovery_score, hrv_milli: r.score.hrv_rmssd_milli, resting_heart_rate: r.score.resting_heart_rate, spo2_percentage: r.score.spo2_percentage, skin_temp_celsius: r.score.skin_temp_celsius }; }
  // a night without the band has no sleep to name the day after, so the cycle's own clock does
  for (const c of cycles) { if (!c.score) continue; const date = w.cyc[c.id] || local(new Date(Date.parse(c.start) + 10 * 36e5).toISOString(), c.timezone_offset).slice(0, 10); if (w.cyc[c.id] || !w.strain[date] || w.strain[date].id === c.id) w.strain[date] = { id: c.id, date, strain: c.score.strain, kilojoules: c.score.kilojoule, steps: c.step_count }; }
  for (const id in w.wo) if (w.wo[id].start >= from && w.wo[id].start < to) delete w.wo[id];
  for (const x of workouts) if (x.score) { const z = x.score.zone_durations || {}; w.wo[x.id] = { date: local(x.start, x.timezone_offset).slice(0, 10), start: Date.parse(x.start), end: Date.parse(x.end), started_local: local(x.start, x.timezone_offset), sport: x.sport_name, strain: x.score.strain, kilojoules: x.score.kilojoule, max_heart_rate: x.score.max_heart_rate, duration_minutes: Math.round((Date.parse(x.end) - Date.parse(x.start)) / 6e4), heart_rate_zones: Object.fromEntries(['zero', 'one', 'two', 'three', 'four', 'five'].map((n, i) => [`zone_${i}_minutes`, Math.round((z[`zone_${n}_milli`] || 0) / 6e4)])) }; }
  return w;
}
export function payloads(w, from = '') {
  const L = o => Object.values(o).filter(x => x.date >= from);
  return { whoop_get_recovery: { success: true, recoveries: L(w.rec) }, whoop_get_sleep: { success: true, sleep: L(w.sleep) }, whoop_get_strain: { success: true, daily_strain: L(w.strain), workouts: L(w.wo) }, whoop_get_profile: { success: true, body: w.body || {} }, at: w.at, n: Object.keys(w.rec).length };
}

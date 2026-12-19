// Turns a repeating-event rule into dates, so curated events like
// "2nd Friday Art Walk" never need updating by hand.
//   { freq: 'weekly',  weekday: 1, time: '16:00' }            every Monday 4 pm
//   { freq: 'monthly', nth: 2, weekday: 5, time: '18:00' }    2nd Friday of the month
//   { freq: 'monthly', nth: -1, weekday: 2, time: '19:00' }   last Tuesday
// weekday: 0 = Sunday ... 6 = Saturday. Times are local.

export function occurrences(rule, from = new Date(), days = 30) {
  if (!rule || typeof rule.weekday !== 'number') return [];
  const [h, m] = String(rule.time || '12:00').split(':').map(Number);
  const end = new Date(from.getTime() + days * 864e5);
  const day = new Date(from);
  day.setHours(0, 0, 0, 0);
  const out = [];
  for (; day <= end; day.setDate(day.getDate() + 1)) {
    if (day.getDay() !== rule.weekday) continue;
    if (rule.freq === 'monthly') {
      const nth = Math.ceil(day.getDate() / 7);
      const last = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 7).getMonth() !== day.getMonth();
      if (!(rule.nth === nth || (rule.nth === -1 && last))) continue;
    } else if (rule.freq !== 'weekly') {
      continue;
    }
    const when = new Date(day);
    when.setHours(h || 0, m || 0, 0, 0);
    if (when.getTime() >= from.getTime() - 2 * 3600e3 && when <= end) out.push(when.toISOString());
  }
  return out;
}

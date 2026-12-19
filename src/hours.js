// Opening hours for Local spots.
//   { "daily": "07:00-21:00" }                         same every day
//   { "mon": "closed", "tue": "09:30-19:00", ... }    per day ("closed" or missing = closed)
//   "17:00-02:00"                                     closes after midnight
// Times are the business's local time; the app's users are in the same area.

export const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

const toMin = (hhmm) => { const [h, m] = String(hhmm).split(':').map(Number); return h * 60 + (m || 0); };

export function rangeFor(hours, dayIndex) {
  if (!hours) return null;
  const v = hours[DAYS[dayIndex]] ?? hours.daily;
  if (!v || v === 'closed') return null;
  const [open, close] = String(v).split('-');
  if (!open || !close) return null;
  return { open, close, from: toMin(open), to: toMin(close) };
}

// true / false, or null when we don't know the hours.
export function isOpenAt(hours, date = new Date()) {
  if (!hours || typeof hours !== 'object' || !Object.keys(hours).length) return null;
  const now = date.getHours() * 60 + date.getMinutes();
  const today = rangeFor(hours, date.getDay());
  if (today) {
    const overnight = today.to <= today.from;
    if (now >= today.from && (overnight || now < today.to)) return true;
  }
  // Still open from last night (e.g. 17:00-02:00 and it's 1 am).
  const y = rangeFor(hours, (date.getDay() + 6) % 7);
  if (y && y.to <= y.from && now < y.to) return true;
  return false;
}

// "7:00 AM – 9:00 PM" in the user's language, for one day.
export function dayText(hours, dayIndex, locale, closedLabel) {
  const r = rangeFor(hours, dayIndex);
  if (!r) return closedLabel;
  const fmt = (hhmm) => {
    const [h, m] = hhmm.split(':').map(Number);
    return new Date(2000, 0, 1, h, m).toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
  };
  return `${fmt(r.open)} – ${fmt(r.close)}`;
}

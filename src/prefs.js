// What the person told us they love (first-run card on Today, editable in You).
// Stored on this device only.
const KEY = 'hl.interests';
export const INTERESTS = ['music', 'food', 'outdoors', 'family', 'deals', 'civic'];

export function getInterests() {
  try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); return Array.isArray(v) ? v : null; } catch { return null; }
}
export function setInterests(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list.filter((x) => INTERESTS.includes(x)))); } catch { /* ignore */ }
}
export function toggleInterest(id) {
  const cur = new Set(getInterests() || []);
  if (cur.has(id)) cur.delete(id); else cur.add(id);
  setInterests([...cur]);
  return [...cur];
}
// Show a section if the person picked it, or hasn't picked anything yet.
export const wants = (id) => { const i = getInterests(); return !i || !i.length || i.includes(id); };

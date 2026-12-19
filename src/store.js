// Hearts are stored on the device for Phase 1. Phase 2 moves them to the
// backend so listings can show counts ("128 people love this").

const KEY = 'hl.hearts';
let hearts = load();
const listeners = new Set();

function load() {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; }
}
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(hearts)); } catch { /* ignore */ }
}

// item: { type: 'station'|'event'|'deal'|'episode', id, ...snapshot for the Saved list }
export function isHearted(type, id) { return Boolean(hearts[`${type}:${id}`]); }

export function toggleHeart(item) {
  const k = `${item.type}:${item.id}`;
  if (hearts[k]) delete hearts[k];
  else hearts[k] = { ...item, savedAt: Date.now() };
  persist();
  listeners.forEach((fn) => fn());
  return Boolean(hearts[k]);
}

export function allHearts() {
  return Object.values(hearts).sort((a, b) => b.savedAt - a.savedAt);
}

export function onHeartsChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

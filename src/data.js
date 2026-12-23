// Data access. Curated content lives in /data/*.json (edit those files to add
// stations, events and local spots). Live sources are layered on top:
//   - Radio Browser (free, open) for nearby stations and stream URLs
//   - /api/podcasts for the latest episodes of local podcast feeds
//   - /api/events for Ticketmaster events near the user
// Every live source is optional: if it fails, the app falls back to curated data.

import { milesBetween, RADIUS_MI, inPilot } from './geo.js';
import { occurrences } from './recurrence.js';

// Radio Browser runs several mirror servers; try them in turn so one being
// down doesn't break station lookups.
const RB_SERVERS = ['https://de1.api.radio-browser.info/json', 'https://nl1.api.radio-browser.info/json', 'https://at1.api.radio-browser.info/json'];

async function rbJSON(path) {
  let lastErr;
  for (const base of RB_SERVERS) {
    try { return await fetchJSON(`${base}${path}`); } catch (e) { lastErr = e; }
  }
  throw lastErr;
}
const cache = new Map();

async function fetchJSON(url, timeout = 8000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    const type = res.headers.get('content-type') || '';
    if (!type.includes('json')) throw new Error(`Not JSON: ${url}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

// Memoize a promise; forget it on failure so a later call can retry.
function once(key, fn) {
  if (!cache.has(key)) cache.set(key, fn().catch((e) => { cache.delete(key); throw e; }));
  return cache.get(key);
}

const local = (name) => once(`local:${name}`, () => fetchJSON(`data/${name}.json`));

// Sample items use relative dates (dayOffset / endsInDays) so they never go stale.
function atDay(offset = 0, time = '12:00') {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  const [h, m] = time.split(':').map(Number);
  d.setHours(h || 0, m || 0, 0, 0);
  return d.toISOString();
}

export const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

function withMiles(items, loc) {
  return items.map((it) => ({ ...it, miles: milesBetween(loc, it) }));
}

// Content in the user's language first, everything else after.
export function byLanguage(items, lang) {
  return [...items].sort((a, b) => Number((b.languages || []).includes(lang)) - Number((a.languages || []).includes(lang)));
}

/* ---------- Radio ---------- */

export async function featuredStations() {
  const list = await local('stations');
  return list.map((s) => ({ ...s, featured: true }));
}

function rbToStation(r) {
  const langs = [];
  if (/english/i.test(r.language || '')) langs.push('en');
  if (/spanish|español/i.test(r.language || '')) langs.push('es');
  return {
    id: `rb-${r.stationuuid}`,
    rbUuid: r.stationuuid,
    name: (r.name || '').trim(),
    city: r.state || '',
    lat: r.geo_lat,
    lng: r.geo_long,
    streamUrl: r.url_resolved,
    homepage: r.homepage,
    favicon: (r.favicon || '').startsWith('https://') ? r.favicon : '',
    tags: (r.tags || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 2),
    languages: langs,
    featured: false,
  };
}

// Only https streams: browsers block http audio on an https site.
const playable = (r) => (r.url_resolved || '').startsWith('https://');

export async function nearbyStations(loc, limit = 40) {
  const meters = Math.round(RADIUS_MI * 1609);
  const path = `/stations/search?geo_lat=${loc.lat}&geo_long=${loc.lng}&geo_distance=${meters}&hidebroken=true&order=clickcount&reverse=true&limit=${limit}`;
  const rows = await once(`rb:${loc.lat},${loc.lng}`, () => rbJSON(path));
  return rows.filter(playable).map(rbToStation);
}

// Featured stations may omit streamUrl; look it up by name, but only accept a
// match in North Carolina so we never play a same-named station elsewhere.
export async function resolveStream(station) {
  if (station.streamUrl) return station.streamUrl;
  if (station.httpOnly) throw new Error(`${station.name} only has an http stream`);
  const name = station.radioBrowserName || station.name;
  const rows = await once(`rbname:${name}`, () =>
    rbJSON(`/stations/byname/${encodeURIComponent(name)}?hidebroken=true&order=clickcount&reverse=true&limit=20`));
  const match = rows.find((r) => playable(r) && /north carolina|^nc$/i.test(r.state || ''));
  if (!match) throw new Error(`No verified stream for ${name}`);
  station.rbUuid = match.stationuuid;
  return match.url_resolved;
}

// Radio Browser asks apps to report plays so popular stations rank higher.
export function reportPlay(uuid) {
  if (uuid) fetch(`${RB_SERVERS[0]}/url/${uuid}`).catch(() => {});
}

/* ---------- Podcasts ---------- */

export async function podcasts() {
  try {
    const res = await once('api:podcasts', () => fetchJSON('api/podcasts', 10000));
    return res.podcasts || [];
  } catch {
    const list = await local('podcasts');
    return list.map((p) => ({ ...p, episodes: [] }));
  }
}

/* ---------- Town Hall ---------- */

const TOWN_LOC = { carrboro: [35.9101, -79.0753], 'chapel-hill': [35.9132, -79.0558] };

// Meetings and official recaps from /api/townhall. If it's unavailable the page
// still shows each town's schedule, how to comment and links (data/townhall.json).
export async function townhall() {
  try {
    const res = await once('api:townhall', () => fetchJSON('api/townhall', 15000));
    if (Array.isArray(res.towns) && res.towns.length) return { towns: res.towns, live: true };
  } catch { /* fall back below */ }
  const towns = (await local('townhall')).map(({ recaps, legistar, legistarBody, ...t }) => ({ ...t, upcoming: [], past: [], recaps: [] }));
  return { towns, live: false };
}

// Upcoming council meetings, shaped like events (tag "Government").
async function meetingEvents() {
  try {
    const { towns, live } = await townhall();
    if (!live) return [];
    return towns.flatMap((t) => t.upcoming.filter((m) => !m.cancelled).map((m) => ({
      id: m.id,
      title: `${t.name} ${t.body}${m.kind ? ` · ${m.kind.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}` : ''}`,
      start: m.start,
      timeTbd: !m.timeKnown || undefined,
      venue: m.location || t.name,
      city: t.name,
      lat: TOWN_LOC[t.id]?.[0] ?? null,
      lng: TOWN_LOC[t.id]?.[1] ?? null,
      free: true,
      tags: ['Government'],
      languages: ['en'],
      url: m.agendaUrl || m.detailUrl,
      sourceLabel: t.sourceLabel,
      source: 'townhall',
    })));
  } catch {
    return [];
  }
}

/* ---------- Events ---------- */

export const EVENT_HORIZON_DAYS = 30;

const localDay = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

export async function events(loc) {
  const curated = (await local('events')).flatMap((e) => {
    if (e.recurrence) {
      return occurrences(e.recurrence, new Date(), EVENT_HORIZON_DAYS)
        .map((start) => ({ ...e, id: `${e.id}-${start.slice(0, 10)}`, start }));
    }
    return [{ ...e, start: e.start || atDay(e.dayOffset ?? 0, e.time) }];
  }).map((e) => ({ ...e, source: e.source || 'curated' }));
  let live = [];
  try {
    const res = await once(`api:events:${loc.lat},${loc.lng}`, () =>
      fetchJSON(`api/events?lat=${loc.lat}&lng=${loc.lng}&radius=${RADIUS_MI}`, 10000));
    live = res.events || [];
  } catch { /* live events are optional */ }
  live = [...live, ...(await meetingEvents())];

  const now = Date.now();
  const horizon = now + EVENT_HORIZON_DAYS * 864e5;
  // The same event can come from two sources (e.g. The Carrborean and the town
  // calendar). Keep the first one: same name on the same day.
  const seen = new Set();
  const unique = [...curated, ...live].filter((e) => {
    const k = `${String(e.title || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()}|${localDay(e.start)}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  return withMiles(unique, loc)
    .filter((e) => {
      const ts = Date.parse(e.start);
      return ts >= now - 2 * 3600e3 && ts <= horizon && inPilot(e) && (e.miles == null || e.miles <= RADIUS_MI + 5);
    })
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
}

/* ---------- Local spots ---------- */

// Paid levels first (Sponsor, then Featured), then the closest.
export const LEVEL_RANK = { sponsor: 0, featured: 1, free: 2 };
export const isPaid = (s) => s.level === 'sponsor' || s.level === 'featured';

export async function spots(loc) {
  const list = await local('spots');
  return withMiles(list, loc)
    .filter((s) => inPilot(s) && (s.miles == null || s.miles <= RADIUS_MI + 5))
    .sort((a, b) => (LEVEL_RANK[a.level] ?? 2) - (LEVEL_RANK[b.level] ?? 2) || (a.miles ?? 99) - (b.miles ?? 99));
}

export async function spot(id) {
  return (await local('spots')).find((s) => s.id === id) || null;
}

// The one Sponsor nearby (if any) gets the sponsored placements in the app.
export async function sponsor(loc) {
  return (await spots(loc)).find((s) => s.level === 'sponsor') || null;
}

/* ---------- Town news, trails, civic resources ---------- */

// Official headlines from /api/news (Carrboro, Chapel Hill, Orange County),
// tagged: around (parking, roads), trails, schools, libraries, council.
export async function news() {
  try {
    const res = await once('api:news', () => fetchJSON('api/news', 12000));
    return Array.isArray(res.items) ? res.items : [];
  } catch {
    return [];
  }
}
export const newsFor = (items, ...topics) => items.filter((it) => (it.topics || []).some((x) => topics.includes(x)));

export async function trails(loc) {
  return withMiles((await local('trails')).filter(inPilot), loc).sort((a, b) => (a.miles ?? 99) - (b.miles ?? 99));
}
export async function trail(id) {
  return (await local('trails')).find((x) => x.id === id) || null;
}
// Headlines that mention a trail by name (e.g. a closure).
export const trailNews = (trailItem, items) => items.filter((it) => (trailItem.match || [trailItem.name]).some((m) => it.title.toLowerCase().includes(m.toLowerCase())));

export async function civic() {
  return local('civic');
}

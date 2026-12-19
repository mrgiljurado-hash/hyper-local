// GET /api/events?lat=35.84&lng=-78.79&radius=25
// Live events near a point, normalized to Hyper Local's event shape:
//   - public calendar feeds listed in data/calendars.json (e.g. Town of Carrboro)
//   - Ticketmaster, when the TICKETMASTER_API_KEY environment variable is set
// Each source is optional: if one fails, the others still come back.

import { readFileSync } from 'node:fs';
import { buildUrl, normalizeEvents } from './_lib/ticketmaster.js';
import { parseICS, normalizeCalendar } from './_lib/ics.js';
import { fetchJSON, fetchText } from './_lib/http.js';

const CALENDARS = JSON.parse(readFileSync(new URL('../data/calendars.json', import.meta.url), 'utf8'));
const DAYS = 30;

export async function loadCalendars(list = CALENDARS, fetcher = fetchText, now = Date.now()) {
  const results = await Promise.all(list.map(async (cal) => {
    try {
      return normalizeCalendar(parseICS(await fetcher(cal.url, { timeout: 8000 })), cal, { now, days: DAYS });
    } catch (err) {
      console.warn(`Calendar failed for ${cal.id}: ${err.message}`);
      return [];
    }
  }));
  return results.flat();
}

async function loadTicketmaster(q) {
  const key = process.env.TICKETMASTER_API_KEY;
  if (!key) return [];
  try {
    return normalizeEvents(await fetchJSON(buildUrl({ key, ...q, days: DAYS }), { timeout: 8000 }));
  } catch (err) {
    console.warn(`Ticketmaster failed: ${err.message}`);
    return [];
  }
}

export function parseQuery(query) {
  const lat = Number(query.lat);
  const lng = Number(query.lng);
  const radius = Math.min(Math.max(Number(query.radius) || 25, 1), 50);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  // Round so nearby users share one cached response.
  return { lat: lat.toFixed(2), lng: lng.toFixed(2), radius };
}

export default async function handler(req, res) {
  const q = parseQuery(req.query || {});
  if (!q) return res.status(400).json({ error: 'lat and lng are required' });
  const [calendar, ticketmaster] = await Promise.all([loadCalendars(), loadTicketmaster(q)]);
  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=7200');
  return res.status(200).json({ events: [...calendar, ...ticketmaster] });
}

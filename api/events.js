// GET /api/events?lat=35.84&lng=-78.79&radius=25
// Ticketmaster events near a point, normalized to Hyper Local's event shape.
// Needs the TICKETMASTER_API_KEY environment variable; without it, returns an
// empty list and the app shows curated events only.

import { buildUrl, normalizeEvents } from './_lib/ticketmaster.js';
import { fetchJSON } from './_lib/http.js';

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

  const key = process.env.TICKETMASTER_API_KEY;
  if (!key) {
    res.setHeader('Cache-Control', 's-maxage=300');
    return res.status(200).json({ events: [], note: 'TICKETMASTER_API_KEY not set' });
  }

  try {
    const json = await fetchJSON(buildUrl({ key, ...q, days: 30 }), { timeout: 8000 });
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=7200');
    return res.status(200).json({ events: normalizeEvents(json) });
  } catch (err) {
    console.warn(`Ticketmaster failed: ${err.message}`);
    res.setHeader('Cache-Control', 's-maxage=60');
    return res.status(200).json({ events: [], note: 'live events unavailable' });
  }
}

// Ticketmaster Discovery API helpers (free tier: 5,000 calls/day, 5/sec).
// The serverless function caches responses so one call serves many users.

export function buildUrl({ key, lat, lng, radius = 25, days = 14, now = new Date() }) {
  const start = new Date(now.getTime() - 2 * 3600e3);
  const end = new Date(now.getTime() + days * 864e5);
  const iso = (d) => `${d.toISOString().slice(0, 19)}Z`;
  const params = new URLSearchParams({
    apikey: key,
    latlong: `${lat},${lng}`,
    radius: String(radius),
    unit: 'miles',
    size: '60',
    sort: 'date,asc',
    startDateTime: iso(start),
    endDateTime: iso(end),
    locale: '*',
  });
  return `https://app.ticketmaster.com/discovery/v2/events.json?${params}`;
}

const SKIP = new Set(['Undefined', 'Miscellaneous', 'Other']);

function priceText(pr) {
  if (!pr || pr.min == null) return null;
  const lo = Math.round(pr.min);
  const hi = Math.round(pr.max ?? pr.min);
  if (lo === 0 && hi === 0) return null;
  return lo === hi ? `$${lo}` : `$${lo}–$${hi}`;
}

export function normalizeEvents(json) {
  const list = json?._embedded?.events || [];
  const seen = new Set();
  return list.map((e) => {
    const venue = e._embedded?.venues?.[0] || {};
    const s = e.dates?.start || {};
    const start = s.dateTime || (s.localDate ? `${s.localDate}T${s.localTime || '12:00:00'}` : null);
    const cls = e.classifications?.[0] || {};
    const segment = cls.segment?.name;
    const genre = cls.genre?.name;
    const lat = venue.location ? Number(venue.location.latitude) : null;
    const lng = venue.location ? Number(venue.location.longitude) : null;
    return {
      id: `tm-${e.id}`,
      title: e.name,
      start,
      venue: venue.name || '',
      city: venue.city?.name || '',
      lat: Number.isFinite(lat) ? lat : null,
      lng: Number.isFinite(lng) ? lng : null,
      price: priceText(e.priceRanges?.[0]),
      free: false,
      family: segment === 'Family' || genre === 'Family',
      tags: [segment, genre].filter((x) => x && !SKIP.has(x)).filter((x, i, a) => a.indexOf(x) === i),
      languages: ['en'],
      url: e.url || '',
      source: 'ticketmaster',
    };
  }).filter((e) => {
    if (!e.title || !e.start) return false;
    // Ticketmaster lists the same show several times (VIP, parking...). Keep one.
    const k = `${e.title.toLowerCase()}|${e.start.slice(0, 10)}|${e.venue}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return !/parking|vip package/i.test(e.title);
  });
}

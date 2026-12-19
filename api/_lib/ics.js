// Minimal iCalendar (.ics) reader for public event calendars, such as the
// Town of Carrboro's "Community Events Calendar". Handles folded lines,
// escaped text, UTC times, all-day dates and TZID local times.
// Repeating rules (RRULE) are not expanded: only the first date is used.
// The town's feed lists each repeat as its own event, so this is enough there.

function unfold(text) {
  return String(text).replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '');
}

export function unescapeText(v) {
  return String(v || '')
    .replace(/\\n/gi, '\n')
    .replace(/\\([,;\\])/g, '$1')
    .trim();
}

// Offset (ms) of a time zone from UTC at a given instant, using the built-in Intl data.
function zoneOffset(ts, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date(ts));
  const n = Object.fromEntries(parts.map((p) => [p.type, Number(p.value)]));
  return Date.UTC(n.year, n.month - 1, n.day, n.hour, n.minute, n.second) - ts;
}

// Wall-clock time in a time zone -> UTC timestamp.
export function zonedToUtc(y, mo, d, h, mi, s, timeZone) {
  const guess = Date.UTC(y, mo - 1, d, h, mi, s);
  let ts = guess - zoneOffset(guess, timeZone);
  ts = guess - zoneOffset(ts, timeZone); // second pass settles daylight-saving edges
  return ts;
}

// "DTSTART;TZID=America/New_York" + "20261227T160000" -> { iso, allDay }
export function parseDate(params, value, defaultZone = 'America/New_York') {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(String(value).trim());
  if (!m) return null;
  const [, y, mo, d, h, mi, s, z] = m;
  if (h == null) {
    // All-day event: noon local time keeps it on the right day everywhere.
    return { iso: new Date(zonedToUtc(+y, +mo, +d, 12, 0, 0, defaultZone)).toISOString(), allDay: true };
  }
  const tz = /TZID=([^;:]+)/i.exec(params || '')?.[1]?.replace(/^"|"$/g, '');
  let ts;
  if (z) ts = Date.UTC(+y, +mo - 1, +d, +h, +mi, +(s || 0));
  else {
    try { ts = zonedToUtc(+y, +mo, +d, +h, +mi, +(s || 0), tz || defaultZone); }
    catch { ts = zonedToUtc(+y, +mo, +d, +h, +mi, +(s || 0), defaultZone); } // unknown TZID name
  }
  return { iso: new Date(ts).toISOString(), allDay: false };
}

export function parseICS(text) {
  const events = [];
  let cur = null;
  for (const line of unfold(text).split('\n')) {
    if (/^BEGIN:VEVENT/i.test(line)) { cur = {}; continue; }
    if (/^END:VEVENT/i.test(line)) { if (cur) events.push(cur); cur = null; continue; }
    if (!cur) continue;
    const colon = line.indexOf(':');
    if (colon < 0) continue;
    const head = line.slice(0, colon);
    const value = line.slice(colon + 1);
    const [name, ...rest] = head.split(';');
    const params = rest.join(';');
    switch (name.toUpperCase()) {
      case 'UID': cur.uid = value.trim(); break;
      case 'SUMMARY': cur.summary = unescapeText(value); break;
      case 'LOCATION': cur.location = unescapeText(value); break;
      case 'DESCRIPTION': cur.description = unescapeText(value); break;
      case 'URL': cur.url = value.trim(); break;
      case 'STATUS': cur.status = value.trim().toUpperCase(); break;
      case 'DTSTART': cur.start = parseDate(params, value); break;
      case 'DTEND': cur.end = parseDate(params, value); break;
      default: break;
    }
  }
  return events;
}

// "The Flying Pierogi Delicatessen - 101 Two Hills Dr #140 Carrboro NC 27510"
//   -> venue "The Flying Pierogi Delicatessen"
export function venueName(location) {
  const loc = String(location || '').trim();
  if (!loc) return '';
  const dash = loc.split(/\s+[-–]\s+/)[0];
  if (dash !== loc) return dash.trim();
  const first = loc.split(',')[0].trim();
  return /^\d/.test(first) ? loc : first; // a bare street address stays whole
}

const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

// Turn one calendar's events into Hyper Local's event shape.
//   cal: an entry from data/calendars.json
export function normalizeCalendar(raw, cal, { now = Date.now(), days = 30 } = {}) {
  const from = now - 2 * 3600e3;
  const to = now + days * 864e5;
  const seen = new Set();
  return raw
    .filter((e) => e.summary && e.start && e.status !== 'CANCELLED')
    .filter((e) => { const ts = Date.parse(e.start.iso); return ts >= from && ts <= to; })
    .map((e) => {
      const detail = cal.detailUrl && /^\d+$/.test(e.uid || '') ? cal.detailUrl.replace('{uid}', e.uid) : '';
      const description = e.description ? clip(e.description.replace(/\s+/g, ' '), 280) : '';
      return {
        id: `${cal.id}-${e.uid || e.start.iso}`,
        title: e.summary,
        start: e.start.iso,
        allDay: e.start.allDay || undefined,
        venue: venueName(e.location) || cal.city || '',
        address: e.location || '',
        city: cal.city || '',
        lat: cal.lat ?? null,
        lng: cal.lng ?? null,
        free: /\bfree\b/i.test(`${e.summary} ${e.description || ''}`),
        family: /\b(family|kids?|children|all ages)\b/i.test(`${e.summary} ${e.description || ''}`),
        tags: cal.tags || [],
        languages: /\b(español|spanish|en español|bilingual|bilingüe)\b/i.test(`${e.summary} ${e.description || ''}`)
          ? ['en', 'es'] : (cal.languages || ['en']),
        description,
        url: detail || (e.url && /^https:\/\//.test(e.url) ? e.url : cal.pageUrl || ''),
        sourceLabel: cal.label,
        source: 'calendar',
      };
    })
    .filter((e) => {
      const k = `${e.title.toLowerCase()}|${e.start}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
}

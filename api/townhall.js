// GET /api/townhall
// Council meetings (Legistar) and each town's own official recap of its latest
// meeting. No AI summaries: when a town hasn't posted a recap, the app says so
// and links to the agenda and video instead.

import { readFileSync } from 'node:fs';
import { fetchJSON, fetchText } from './_lib/http.js';
import { zonedToUtc } from './_lib/ics.js';
import {
  legistarUrl, normalizeMeetings, parseRssItems, parseCarrboroRecap, highlightsUrl, parseChapelHillHighlights,
} from './_lib/townhall.js';

const TOWNS = JSON.parse(readFileSync(new URL('../data/townhall.json', import.meta.url), 'utf8'));
const DAY = 864e5;
const ymd = (ts) => new Date(ts).toISOString().slice(0, 10);

async function meetingsFor(town, now, get) {
  const url = legistarUrl(town.legistar, ymd(now - 75 * DAY), ymd(now + 45 * DAY));
  return normalizeMeetings(await get(url, { timeout: 8000 }), town, zonedToUtc);
}

async function carrboroRecaps(town, getText) {
  const items = parseRssItems(await getText(town.recaps.feed, { timeout: 8000 }))
    .filter((it) => it.title.toLowerCase().includes(town.recaps.titleMatch.toLowerCase()) && /^https:\/\//.test(it.link))
    .slice(0, 3);
  const out = [];
  for (const it of items) {
    try {
      const recap = parseCarrboroRecap(await getText(it.link, { timeout: 8000 }), it.link);
      if (recap && (recap.items.length || recap.intro)) out.push({ ...recap, title: it.title, published: it.date });
    } catch { /* skip this one */ }
  }
  return out;
}

async function chapelHillRecaps(town, meetings, now, getText) {
  const past = meetings
    .filter((m) => !m.cancelled && Date.parse(m.start) < now)
    .map((m) => m.date)
    .filter((d, i, a) => a.indexOf(d) === i)
    .slice(0, 3);
  const out = [];
  for (const date of past) {
    const url = highlightsUrl(town.recaps.urlPattern, date);
    try {
      const recap = parseChapelHillHighlights(await getText(url, { timeout: 8000 }), url);
      if (recap && recap.items.length) out.push({ ...recap, meetingDate: date });
    } catch { /* not posted (yet) */ }
  }
  return out;
}

export async function loadTownHall({ towns = TOWNS, now = Date.now(), getJSON = fetchJSON, getText = fetchText } = {}) {
  return Promise.all(towns.map(async (town) => {
    let meetings = [];
    let recaps = [];
    try { meetings = await meetingsFor(town, now, getJSON); } catch (err) { console.warn(`Meetings failed for ${town.id}: ${err.message}`); }
    try {
      if (town.recaps?.type === 'carrboro-newsflash') recaps = await carrboroRecaps(town, getText);
      if (town.recaps?.type === 'chapelhill-highlights') recaps = await chapelHillRecaps(town, meetings, now, getText);
    } catch (err) { console.warn(`Recaps failed for ${town.id}: ${err.message}`); }
    const upcoming = meetings.filter((m) => Date.parse(m.start) >= now - 3 * 3600e3).sort((a, b) => a.start.localeCompare(b.start));
    const past = meetings.filter((m) => Date.parse(m.start) < now - 3 * 3600e3).sort((a, b) => b.start.localeCompare(a.start));
    const { recaps: _cfg, legistar: _l, legistarBody: _b, ...info } = town;
    return { ...info, upcoming, past: past.slice(0, 8), recaps: recaps.map((r) => ({ ...r, source: 'official', sourceLabel: town.sourceLabel })) };
  }));
}

export default async function handler(req, res) {
  const towns = await loadTownHall();
  res.setHeader('Cache-Control', 's-maxage=21600, stale-while-revalidate=86400'); // refresh every 6 hours
  return res.status(200).json({ towns });
}

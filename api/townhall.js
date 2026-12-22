// GET /api/townhall
// Council meetings (Legistar) and each town's own official recap of its latest
// meeting. No AI summaries: when a town hasn't posted a recap, the app says so
// and links to the agenda and video instead.

import { readFileSync } from 'node:fs';
import { fetchJSON, fetchText } from './_lib/http.js';
import { zonedToUtc } from './_lib/ics.js';
import {
  legistarUrl, normalizeMeetings, parseRssItems, parseCarrboroRecap, highlightsUrls, parseChapelHillHighlights, newsPageLinks, aidOf,
} from './_lib/townhall.js';

const TOWNS = JSON.parse(readFileSync(new URL('../data/townhall.json', import.meta.url), 'utf8'));
const DAY = 864e5;
const ymd = (ts) => new Date(ts).toISOString().slice(0, 10);

async function meetingsFor(town, now, get) {
  const url = legistarUrl(town.legistar, ymd(now - 75 * DAY), ymd(now + 45 * DAY));
  return normalizeMeetings(await get(url, { timeout: 8000 }), town, zonedToUtc);
}

async function carrboroRecaps(town, getText) {
  const base = town.recaps.newsPage;
  const match = town.recaps.titleMatch;
  const found = new Map(); // AID -> candidate (AIDs grow over time: higher = newer)
  try {
    for (const it of parseRssItems(await getText(town.recaps.feed, { timeout: 8000 }))) {
      if (!it.title.toLowerCase().includes(match.toLowerCase())) continue;
      const link = new URL(it.link, base).href.replace(/^http:/, 'https:');
      const aid = aidOf(link);
      if (aid) found.set(aid, { aid, link, title: it.title, date: it.date });
    }
  } catch { /* feed is optional */ }
  // The home page lists the newest updates; the news page lists more.
  for (const page of town.recaps.pages || [base]) {
    try {
      for (const c of newsPageLinks(await getText(page, { timeout: 8000 }), base, match)) {
        if (!found.has(c.aid)) found.set(c.aid, c);
      }
    } catch { /* each page is optional */ }
  }

  const newest = [...found.values()].sort((a, b) => b.aid - a.aid).slice(0, 3);
  const out = [];
  for (const c of newest) {
    try {
      const recap = parseCarrboroRecap(await getText(c.link, { timeout: 8000 }), c.link);
      if (!recap || !(recap.items.length || recap.intro)) continue;
      const rssDate = c.date && !Number.isNaN(Date.parse(c.date)) ? new Date(c.date).toISOString().slice(0, 10) : '';
      out.push({ ...recap, title: c.title, posted: recap.posted || rssDate });
    } catch { /* skip this one */ }
  }
  return out.sort((a, b) => (b.posted || '').localeCompare(a.posted || ''));
}

async function chapelHillRecaps(town, meetings, now, getText) {
  const past = meetings
    .filter((m) => !m.cancelled && Date.parse(m.start) < now)
    .map((m) => m.date)
    .filter((d, i, a) => a.indexOf(d) === i)
    .slice(0, 3);
  const out = [];
  for (const date of past) {
    for (const url of highlightsUrls(town.recaps.urlPattern, date)) {
      try {
        const recap = parseChapelHillHighlights(await getText(url, { timeout: 8000 }), url);
        if (recap && recap.items.length) { out.push({ ...recap, meetingDate: date, posted: recap.posted || date }); break; }
      } catch { /* not at this address; try the next spelling */ }
    }
  }
  return out;
}

export async function loadTownHall({ towns = TOWNS, now = Date.now(), getJSON = fetchJSON, getText = fetchText } = {}) {
  return Promise.all(towns.map(async (town) => {
    let meetings = [];
    let recaps = [];
    let meetingsOk = true;
    try { meetings = await meetingsFor(town, now, getJSON); } catch (err) { meetingsOk = false; console.warn(`Meetings failed for ${town.id}: ${err.message}`); }
    try {
      if (town.recaps?.type === 'carrboro-newsflash') recaps = await carrboroRecaps(town, getText);
      if (town.recaps?.type === 'chapelhill-highlights') recaps = await chapelHillRecaps(town, meetings, now, getText);
    } catch (err) { console.warn(`Recaps failed for ${town.id}: ${err.message}`); }
    const upcoming = meetings.filter((m) => Date.parse(m.start) >= now - 3 * 3600e3).sort((a, b) => a.start.localeCompare(b.start));
    const past = meetings.filter((m) => Date.parse(m.start) < now - 3 * 3600e3).sort((a, b) => b.start.localeCompare(a.start));
    const { recaps: _cfg, legistar: _l, legistarBody: _b, ...info } = town;
    return { ...info, meetingsOk, upcoming, past: past.slice(0, 8), recaps: recaps.map((r) => ({ ...r, source: 'official', sourceLabel: town.sourceLabel })) };
  }));
}

export default async function handler(req, res) {
  const towns = await loadTownHall();
  res.setHeader('Cache-Control', 's-maxage=21600, stale-while-revalidate=86400'); // refresh every 6 hours
  return res.status(200).json({ towns });
}

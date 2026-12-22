import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  normalizeMeetings, parseRssItems, parseCarrboroRecap, parseChapelHillHighlights, highlightsUrl, highlightsUrls, legistarUrl, htmlToLines, newsPageLinks,
} from '../api/_lib/townhall.js';
import { zonedToUtc } from '../api/_lib/ics.js';
import { loadTownHall } from '../api/townhall.js';

const fx = (n) => readFileSync(new URL(`./fixtures/${n}`, import.meta.url), 'utf8');
const carrboro = { id: 'carrboro', name: 'Carrboro', body: 'Town Council', legistarBody: 'Town Council', portal: 'https://carrboro.legistar.com/Calendar.aspx' };

test('meetings: only the council, no test entries, Eastern time, https links', () => {
  const out = normalizeMeetings(JSON.parse(fx('legistar-carrboro.json')), carrboro, zonedToUtc);
  assert.deepEqual(out.map((m) => m.date), ['2027-01-06', '2026-12-16', '2026-12-09']);
  assert.equal(out[2].start, '2026-12-09T23:00:00.000Z', '6 pm Eastern');
  assert.equal(out[2].agendaUrl, 'https://carrboro.legistar1.com/b.pdf', 'http upgraded');
  assert.equal(out[1].kind, 'COUNCIL WORK SESSION');
  assert.equal(out[1].videoUrl, 'https://www.youtube.com/live/xyz');
  assert.equal(out[0].minutesUrl, '');
  assert.match(legistarUrl('carrboro', '2026-10-01', '2027-02-01'), /^https:\/\/webapi\.legistar\.com\/v1\/carrboro\/events\?\$filter=EventDate%20ge%20datetime/);
});

test('Carrboro: finds the Town Council Update and keeps the official recap only', () => {
  const items = parseRssItems(fx('carrboro-news.xml'));
  assert.equal(items[2].title, 'Town Council Update');
  const recap = parseCarrboroRecap(fx('carrboro-update.html'), 'https://www.carrboronc.gov/CivicAlerts.aspx?AID=3299');
  assert.equal(recap.meetingWhen, 'Tuesday, Dec. 9');
  assert.equal(recap.posted, '2026-12-10');
  assert.deepEqual(recap.items.map((i) => i.text), [
    'Heard proclamations for Human Rights Day. See https://www.carrboronc.gov/2630/Proclamations-and-Resolutions',
    'Approved the 2027 legislative agenda & priorities',
    'Received an update on the Bolin Creek Greenway',
  ]);
  assert.equal(recap.next, '6 p.m. Tuesday, Jan. 6, 2027');
  assert.ok(!htmlToLines(fx('carrboro-update.html')).some((l) => l.includes('not this')), 'scripts ignored');
});

test('Chapel Hill: highlights page for a meeting date', () => {
  assert.equal(highlightsUrl('https://www.chapelhillnc.gov/News/Council-Meeting-Highlights-{Month}-{d}-{yyyy}', '2026-12-09'),
    'https://www.chapelhillnc.gov/News/Council-Meeting-Highlights-December-9-2026');
  const r = parseChapelHillHighlights(fx('chapelhill-highlights.html'), 'u');
  assert.match(r.intro, /^Town Council met for a regular meeting on Wednesday, December 9, 2026/);
  assert.ok(!/Highlights of/.test(r.intro));
  assert.deepEqual(r.items.map((i) => i.title), [
    'Conditional Zoning Modification for 701 Martin Luther King, Jr. Blvd.',
    'Housing and Community Development Needs Assessment',
  ]);
  assert.equal(r.items[1].text, 'Council opened the Public Hearing to receive comments on community needs. The hearing will continue in January.');
  assert.equal(r.posted, '2026-12-10');
});

test('whole Town Hall load: works end to end, and survives a town being down', async () => {
  const towns = JSON.parse(readFileSync(new URL('../data/townhall.json', import.meta.url), 'utf8'));
  const now = Date.parse('2026-12-21T15:00:00Z');
  const getJSON = async (url) => {
    if (url.includes('/carrboro/')) return JSON.parse(fx('legistar-carrboro.json'));
    if (url.includes('/chapelhill/')) return [{ EventId: 9, EventBodyName: 'Town Council', EventDate: '2026-12-09T00:00:00', EventTime: '6:00 PM', EventLocation: 'Council Chamber' }];
    throw new Error('unexpected');
  };
  const fetched = [];
  const getText = async (url) => {
    fetched.push(url);
    if (url.includes('RSSFeed')) return fx('carrboro-news.xml');
    if (url === 'https://www.carrboronc.gov/CivicAlerts.aspx') return fx('carrboro-newspage.html');
    if (url.includes('AID=3299')) return fx('carrboro-update.html');
    if (url.includes('AID=3290')) return fx('carrboro-update.html').replace('December 10, 2026', 'December 3, 2026').replace('Dec. 9', 'Dec. 2');
    if (url.includes('AID=3147')) return fx('carrboro-update.html').replace('December 10, 2026', 'January 8, 2026').replace('Dec. 9', 'Jan. 6');
    if (url.endsWith('Council-Meeting-Highlights-December-9-2026')) return fx('chapelhill-highlights.html');
    throw new Error('404');
  };
  const [c, ch] = await loadTownHall({ towns, now, getJSON, getText });
  assert.equal(c.upcoming[0].date, '2027-01-06');
  assert.deepEqual(c.past.map((m) => m.date), ['2026-12-16', '2026-12-09']);
  // Newest first, even though the feed listed the January one first and the
  // newest one (AID 3299) only appears on the news page.
  assert.deepEqual(c.recaps.map((r) => r.posted), ['2026-12-10', '2026-12-03', '2026-01-08']);
  assert.equal(c.recaps[0].meetingWhen, 'Tuesday, Dec. 9');
  assert.equal(c.meetingsOk, true);
  assert.equal(c.recaps[0].source, 'official');
  assert.equal(c.recaps[0].sourceLabel, 'Town of Carrboro');
  assert.ok(!('legistar' in c) && !('recaps' in towns[0] === false));
  assert.equal(ch.recaps[0].meetingDate, '2026-12-09');

  const down = await loadTownHall({ towns, now, getJSON: async () => { throw new Error('down'); }, getText: async () => { throw new Error('down'); } });
  assert.equal(down.length, 2);
  assert.deepEqual(down[0].upcoming, []);
  assert.equal(down[0].meetingsOk, false, 'a failure is reported, not shown as "no meetings"');
  assert.deepEqual(down[0].recaps, []);
  assert.equal(down[0].portal, 'https://carrboro.legistar.com/Calendar.aspx', 'links still there');
});

test('JSON requests ask for JSON (Legistar answers in XML otherwise)', async () => {
  const { fetchJSON } = await import('../api/_lib/http.js');
  const orig = globalThis.fetch;
  let seen;
  globalThis.fetch = async (url, opts) => { seen = opts.headers; return new Response('[1]', { status: 200 }); };
  try { assert.deepEqual(await fetchJSON('https://example.org/x'), [1]); } finally { globalThis.fetch = orig; }
  assert.equal(seen.Accept, 'application/json');
});

test('Carrboro, new wording ("The Council met…"): headings, paragraphs and bullets', () => {
  const r = parseCarrboroRecap(fx('carrboro-update-2026-12.html'), 'https://www.carrboronc.gov/CivicAlerts.aspx?AID=3369');
  assert.equal(r.meetingWhen, 'Tuesday, Dec. 1');
  assert.equal(r.posted, '2026-12-15');
  assert.equal(r.next, '6 p.m. Tuesday, Jan. 19, 2027');
  assert.equal(r.items[0].title, 'Carrboro Town Council Adopts Resolution of Intent to Advance Police Services Merger Discussions');
  assert.equal(r.items[0].text, 'The Council voted 7-0 to adopt a resolution of intent authorizing the Town Manager to continue discussions with Chapel Hill. The resolution does not approve a merger.');
  assert.equal(r.items[1].title, 'News Flash Update (Dec. 9, 2026)');
  const texts = r.items.map((i) => i.text).join(' | ');
  assert.match(texts, /603 Jones Ferry Road/);
  assert.match(texts, /Affordable Housing Special Revenue Fund/);
  assert.ok(!/Watch the Dec/.test(texts), 'livestream links are not decisions');
  assert.ok(!/Kwanzaa|###/.test(texts), 'stops before Related News');
});

test('Carrboro home page lists the newest updates', () => {
  const links = newsPageLinks(fx('carrboro-home.html'), 'https://www.carrboronc.gov/CivicAlerts.aspx', 'Town Council Update');
  assert.deepEqual(links.map((l) => l.aid), [3369, 3359]);
  assert.equal(links[0].link, 'https://www.carrboronc.gov/CivicAlerts.aspx?AID=3369');
});

test('Chapel Hill: both address spellings, bold headings', () => {
  assert.deepEqual(highlightsUrls('https://x/Council-Meeting-Highlights-{Month}-{d}-{yyyy}', '2026-12-09'),
    ['https://x/Council-Meeting-Highlights-December-9-2026', 'https://x/Council-Meeting-Highlights-Dec-9-2026']);
  assert.ok(highlightsUrls('https://x/{Month}-{d}-{yyyy}', '2026-09-02').includes('https://x/Sept-2-2026'));
  const r = parseChapelHillHighlights(fx('chapelhill-highlights-bold.html'), 'u');
  assert.deepEqual(r.items.map((i) => i.title), ['Conditional Zoning Modification Application for 742 Gimghoul Rd.', 'FY2026 Excess Fund Balance Approrpriation']);
  assert.equal(r.items[1].text, 'Council received a presentation from staff about possible uses for the funds.');
  assert.ok(!/View the full agenda/.test(r.intro));
});

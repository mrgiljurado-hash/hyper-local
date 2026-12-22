import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  normalizeMeetings, parseRssItems, parseCarrboroRecap, parseChapelHillHighlights, highlightsUrl, legistarUrl, htmlToLines,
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
  assert.equal(items[1].title, 'Town Council Update');
  const recap = parseCarrboroRecap(fx('carrboro-update.html'), items[1].link);
  assert.equal(recap.meetingWhen, 'Tuesday, Dec. 9');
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
});

test('whole Town Hall load: works end to end, and survives a town being down', async () => {
  const towns = JSON.parse(readFileSync(new URL('../data/townhall.json', import.meta.url), 'utf8'));
  const now = Date.parse('2026-12-21T15:00:00Z');
  const getJSON = async (url) => {
    if (url.includes('/carrboro/')) return JSON.parse(fx('legistar-carrboro.json'));
    if (url.includes('/chapelhill/')) return [{ EventId: 9, EventBodyName: 'Town Council', EventDate: '2026-12-09T00:00:00', EventTime: '6:00 PM', EventLocation: 'Council Chamber' }];
    throw new Error('unexpected');
  };
  const getText = async (url) => {
    if (url.includes('RSSFeed')) return fx('carrboro-news.xml');
    if (url.includes('AID=3299')) return fx('carrboro-update.html');
    if (url.endsWith('Council-Meeting-Highlights-December-9-2026')) return fx('chapelhill-highlights.html');
    throw new Error('404');
  };
  const [c, ch] = await loadTownHall({ towns, now, getJSON, getText });
  assert.equal(c.upcoming[0].date, '2027-01-06');
  assert.deepEqual(c.past.map((m) => m.date), ['2026-12-16', '2026-12-09']);
  assert.equal(c.recaps.length, 1);
  assert.equal(c.recaps[0].source, 'official');
  assert.equal(c.recaps[0].sourceLabel, 'Town of Carrboro');
  assert.ok(!('legistar' in c) && !('recaps' in towns[0] === false));
  assert.equal(ch.recaps[0].meetingDate, '2026-12-09');

  const down = await loadTownHall({ towns, now, getJSON: async () => { throw new Error('down'); }, getText: async () => { throw new Error('down'); } });
  assert.equal(down.length, 2);
  assert.deepEqual(down[0].upcoming, []);
  assert.deepEqual(down[0].recaps, []);
  assert.equal(down[0].portal, 'https://carrboro.legistar.com/Calendar.aspx', 'links still there');
});

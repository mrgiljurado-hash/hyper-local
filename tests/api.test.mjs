import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseFeed, formatDuration, toHttps, decode } from '../api/_lib/rss.js';
import { normalizeEvents, buildUrl } from '../api/_lib/ticketmaster.js';
import { parseQuery } from '../api/events.js';
import { loadPodcasts } from '../api/podcasts.js';

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');

test('parses podcast feed: titles, entities, https upgrade, durations', () => {
  const feed = parseFeed(fixture('feed.xml'));
  assert.equal(feed.title, 'Voces del Triángulo');
  assert.equal(feed.image, 'https://cdn.example.org/cover.jpg');
  assert.equal(feed.episodes.length, 2, 'episode without audio is dropped');
  assert.equal(feed.description, 'Historias de emprendedores latinos en el Triángulo.');
  assert.equal(feed.count, 2);
  const [ep8, ep7] = feed.episodes;
  assert.equal(ep8.title, 'Ep. 8: Emprender en NC & más');
  assert.equal(ep8.audioUrl, 'https://cdn.example.org/ep8.mp3');
  assert.equal(ep8.duration, '41 min');
  assert.equal(ep8.published, '2026-12-15T10:00:00.000Z');
  assert.equal(ep7.title, 'Ep. 7: Buying a home <first steps>');
  assert.equal(ep7.audioUrl, 'https://cdn.example.org/ep7.mp3', 'single-quoted attr + http upgraded');
  assert.equal(ep7.duration, '1 h 2 min');
});

test('helpers', () => {
  assert.equal(formatDuration('59'), '1 min');
  assert.equal(formatDuration('34:10'), '34 min');
  assert.equal(formatDuration('00:05:30'), '6 min'); // Spotify for Creators format
  assert.equal(formatDuration('01:24:49'), '1 h 25 min');
  assert.equal(formatDuration('nope'), '');
  assert.equal(toHttps('javascript:alert(1)'), '');
  assert.equal(decode('&#241;&#xF1;'), 'ññ');
});

test('normalizes Ticketmaster events and drops duplicates and parking', () => {
  const events = normalizeEvents(JSON.parse(fixture('ticketmaster.json')));
  assert.equal(events.length, 2);
  const [game, show] = events;
  assert.equal(game.title, 'Hurricanes vs. Lightning');
  assert.equal(game.price, '$36–$210');
  assert.deepEqual(game.tags, ['Sports', 'Hockey']);
  assert.equal(game.lat, 35.8033);
  assert.equal(show.family, true);
  assert.equal(show.start, '2026-12-19T12:00:00');
  assert.deepEqual(show.tags, ['Family']);
  assert.equal(normalizeEvents(null).length, 0);
});

test('builds Ticketmaster URL and validates query', () => {
  const url = new URL(buildUrl({ key: 'K', lat: '35.84', lng: '-78.79', radius: 25, now: new Date('2026-12-18T12:00:00Z') }));
  assert.equal(url.searchParams.get('latlong'), '35.84,-78.79');
  assert.equal(url.searchParams.get('startDateTime'), '2026-12-18T10:00:00Z');
  assert.equal(parseQuery({ lat: 'x', lng: '1' }), null);
  assert.deepEqual(parseQuery({ lat: '35.8436', lng: '-78.7851', radius: '500' }), { lat: '35.84', lng: '-78.79', radius: 50 });
});

test('loadPodcasts hides feed URLs and survives a failing feed', async () => {
  const list = [
    { id: 'ok', name: 'OK', feedUrl: 'https://feeds.example/ok' },
    { id: 'bad', name: 'Bad', feedUrl: 'https://feeds.example/bad' },
    { id: 'none', name: 'None', feedUrl: '' },
  ];
  const fetcher = async (url) => { if (url.endsWith('bad')) throw new Error('boom'); return fixture('feed.xml'); };
  const out = await loadPodcasts(list, fetcher);
  assert.equal(out[0].episodes.length, 2);
  assert.equal(out[1].episodes.length, 0);
  assert.equal(out[2].episodes.length, 0);
  assert.ok(out.every((p) => !('feedUrl' in p)));
  assert.deepEqual(out.map((p) => p.hasFeed), [true, true, false]);
  assert.equal(out[0].episodeCount, 2);
  assert.equal(out[0].feedDescription, 'Historias de emprendedores latinos en el Triángulo.');
});

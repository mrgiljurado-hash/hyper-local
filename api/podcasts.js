// GET /api/podcasts
// Fetches the RSS feed of every podcast in data/podcasts.json and returns the
// latest episodes. Cached at the edge for an hour, so feeds are hit rarely.

import { readFileSync } from 'node:fs';
import { parseFeed } from './_lib/rss.js';
import { fetchText } from './_lib/http.js';

const PODCASTS = JSON.parse(readFileSync(new URL('../data/podcasts.json', import.meta.url), 'utf8'));

function publicFields(p) {
  const { feedUrl, _todo, _note, ...rest } = p;
  return { ...rest, hasFeed: Boolean(feedUrl) };
}

export async function loadPodcasts(list = PODCASTS, fetcher = fetchText) {
  return Promise.all(list.map(async (p) => {
    if (!p.feedUrl) return { ...publicFields(p), episodes: [] };
    try {
      const feed = parseFeed(await fetcher(p.feedUrl, { timeout: 8000 }), { limit: 12 });
      return {
        ...publicFields(p),
        image: p.image || feed.image,
        feedDescription: feed.description,
        episodeCount: feed.count,
        episodes: feed.episodes,
      };
    } catch (err) {
      console.warn(`Feed failed for ${p.id}: ${err.message}`);
      return { ...publicFields(p), episodes: [] };
    }
  }));
}

export default async function handler(req, res) {
  const podcasts = await loadPodcasts();
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
  res.status(200).json({ podcasts, updated: new Date().toISOString() });
}

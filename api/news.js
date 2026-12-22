// GET /api/news
// Latest official headlines from the towns and county, tagged by section:
// around (parking, roads), trails, schools, libraries, council. Headlines only,
// linked to the official page. Each source is optional.

import { fetchText } from './_lib/http.js';
import { civicLinks, chapelHillNewsLinks, toItems } from './_lib/news.js';

export const SOURCES = [
  { id: 'carrboro-home', label: 'Town of Carrboro', town: 'carrboro', url: 'https://www.carrboronc.gov/', kind: 'civic' },
  { id: 'carrboro-news', label: 'Town of Carrboro', town: 'carrboro', url: 'https://www.carrboronc.gov/CivicAlerts.aspx', kind: 'civic' },
  { id: 'orange-county', label: 'Orange County', town: 'orange-county', url: 'https://www.orangecountync.gov/CivicAlerts.aspx', kind: 'civic' },
  { id: 'chapel-hill', label: 'Town of Chapel Hill', town: 'chapel-hill', url: 'https://www.chapelhillnc.gov/News', kind: 'chapelhill' },
];

export async function loadNews({ sources = SOURCES, getText = fetchText } = {}) {
  const lists = await Promise.all(sources.map(async (s) => {
    try {
      const html = await getText(s.url, { timeout: 8000 });
      const links = s.kind === 'civic' ? civicLinks(html, s.url) : chapelHillNewsLinks(html, s.url);
      return toItems(links, s);
    } catch (err) {
      console.warn(`News failed for ${s.id}: ${err.message}`);
      return [];
    }
  }));
  const seen = new Set();
  return lists.flat().filter((it) => (seen.has(it.url) ? false : (seen.add(it.url), true)));
}

export default async function handler(req, res) {
  const items = await loadNews();
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=21600'); // hourly
  return res.status(200).json({ items });
}

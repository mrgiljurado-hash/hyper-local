// Minimal, dependency-free RSS/podcast feed parser. Handles the fields
// Hyper Local needs: channel title/image and each episode's title, date,
// audio enclosure, duration and link.

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export function decode(s = '') {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, n) => ENTITIES[n]);
}

// Strip markup first, then decode entities, so escaped text like "&lt;tips&gt;"
// survives as literal characters while real HTML tags are removed.
const text = (s = '') => decode(
  s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ' '),
).replace(/\s+/g, ' ').trim();

function tag(block, name) {
  const re = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i');
  const m = block.match(re);
  return m ? m[1] : '';
}

function attr(block, tagName, attrName) {
  const el = block.match(new RegExp(`<${tagName}\\b[^>]*>`, 'i'));
  if (!el) return '';
  const m = el[0].match(new RegExp(`\\b${attrName}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'));
  return m ? decode(m[2] ?? m[3] ?? '') : '';
}

// Browsers block http audio/images on an https site; most hosts serve https.
export function toHttps(u) {
  if (!u) return '';
  try {
    const url = new URL(u.trim());
    if (url.protocol === 'http:') url.protocol = 'https:';
    return url.protocol === 'https:' ? url.href : '';
  } catch { return ''; }
}

export function formatDuration(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  let secs;
  if (/^\d+$/.test(s)) secs = Number(s);
  else {
    const parts = s.split(':').map(Number);
    if (parts.some(Number.isNaN)) return '';
    secs = parts.reduce((acc, n) => acc * 60 + n, 0);
  }
  const h = Math.floor(secs / 3600);
  const m = Math.round((secs % 3600) / 60);
  return h ? `${h} h ${m} min` : `${Math.max(m, 1)} min`;
}

export function parseFeed(xml, { limit = 10 } = {}) {
  const channel = xml.split(/<item[\s>]/i)[0];
  const image = toHttps(attr(channel, 'itunes:image', 'href') || text(tag(tag(channel, 'image'), 'url')));
  const items = xml.split(/<item[\s>]/i).slice(1).map((chunk) => chunk.split(/<\/item>/i)[0]);

  const episodes = items.slice(0, limit).map((it, i) => {
    const audioUrl = toHttps(attr(it, 'enclosure', 'url'));
    const guid = text(tag(it, 'guid')) || audioUrl || String(i);
    const pub = text(tag(it, 'pubDate'));
    const ts = Date.parse(pub);
    return {
      id: guid.replace(/[^a-z0-9]+/gi, '-').slice(-60).replace(/^-+|-+$/g, '') || String(i),
      title: text(tag(it, 'title')),
      published: Number.isNaN(ts) ? null : new Date(ts).toISOString(),
      audioUrl,
      duration: formatDuration(text(tag(it, 'itunes:duration'))),
      link: toHttps(text(tag(it, 'link'))),
    };
  }).filter((ep) => ep.title && ep.audioUrl);

  const description = text(tag(channel, 'itunes:summary') || tag(channel, 'description'));
  const count = items.filter((it) => /<enclosure\b/i.test(it)).length;
  return {
    title: text(tag(channel, 'title')),
    description: description.length > 400 ? `${description.slice(0, 397).trimEnd()}…` : description,
    image,
    count,
    episodes,
  };
}

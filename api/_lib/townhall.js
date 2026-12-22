// Town Hall: council meetings and the towns' OWN official recaps.
//
// Meetings come from Legistar's public data service (the system behind
// carrboro.legistar.com and chapelhill.legistar.com): date, agenda, minutes, video.
//
// Recaps are the towns' own words, never AI-written:
//   - Carrboro posts a "Town Council Update" news item with a "Past Meeting Recap"
//     ("The Carrboro Town Council met on Tuesday, March 10 and took the following actions: …").
//   - Chapel Hill posts "Council Meeting Highlights from <date> Meeting" news pages.

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/* ---------- Legistar meetings ---------- */

export function legistarUrl(client, fromISO, toISO) {
  const filter = `EventDate ge datetime'${fromISO}' and EventDate lt datetime'${toISO}'`;
  return `https://webapi.legistar.com/v1/${encodeURIComponent(client)}/events?$filter=${encodeURIComponent(filter)}&$orderby=${encodeURIComponent('EventDate desc')}&$top=40`;
}

const https = (u) => (typeof u === 'string' && /^https?:\/\//i.test(u) ? u.replace(/^http:/i, 'https:') : '');

// "2026-12-09T00:00:00" + "6:00 PM" -> wall-clock parts (Eastern time)
export function meetingStart(dateStr, timeStr) {
  const d = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateStr || ''));
  if (!d) return null;
  const t = /(\d{1,2}):(\d{2})\s*([AP]M)/i.exec(String(timeStr || ''));
  let h = 0; let m = 0;
  if (t) { h = (+t[1] % 12) + (t[3].toUpperCase() === 'PM' ? 12 : 0); m = +t[2]; }
  return { y: +d[1], mo: +d[2], d: +d[3], h, m, hasTime: Boolean(t), date: `${d[1]}-${d[2]}-${d[3]}` };
}

export function normalizeMeetings(events, town, zonedToUtc) {
  return (Array.isArray(events) ? events : [])
    .filter((e) => !town.legistarBody || String(e.EventBodyName || '').trim() === town.legistarBody)
    .filter((e) => !/not a meeting|test/i.test(String(e.EventComment || '')))
    .map((e) => {
      const s = meetingStart(e.EventDate, e.EventTime);
      if (!s) return null;
      const startISO = new Date(zonedToUtc(s.y, s.mo, s.d, s.hasTime ? s.h : 12, s.m, 0, 'America/New_York')).toISOString();
      return {
        id: `${town.id}-${e.EventId}`,
        town: town.id,
        townName: town.name,
        body: String(e.EventBodyName || town.body).trim(),
        kind: String(e.EventComment || '').trim(),
        date: s.date,
        start: startISO,
        timeKnown: s.hasTime,
        location: String(e.EventLocation || '').trim(),
        agendaUrl: https(e.EventAgendaFile),
        minutesUrl: https(e.EventMinutesFile),
        videoUrl: https(e.EventVideoPath),
        detailUrl: https(e.EventInSiteURL) || town.portal,
        cancelled: /cancel/i.test(`${e.EventComment || ''} ${e.EventAgendaStatusName || ''}`),
      };
    })
    .filter(Boolean);
}

/* ---------- Turning a web page into plain lines ---------- */

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…' };

export function decode(s) {
  return String(s)
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);
}

// Keeps list items as "• …" lines and headings as their own lines.
export function htmlToLines(html) {
  const text = String(html || '')
    .replace(/<(script|style|noscript|svg|nav|header|footer)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<p[^>]*>\s*<(strong|b|em|i)\b[^>]*>([\s\S]*?)<\/\1>\s*<\/p>/gi, '\n## $2\n') // bold/italic-only paragraph = heading
    .replace(/<p[^>]*>\s*<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>\s*<br\s*\/?>/gi, '\n## $2\n<p>') // bold line, then text
    .replace(/<h[1-6][^>]*>/gi, '\n## ')
    .replace(/<li[^>]*>/gi, '\n• ')
    .replace(/<(br|\/p|\/div|\/h[1-6]|\/li|\/ul|\/ol|\/tr|p|div|h[1-6]|ul|ol|tr)\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  return decode(text)
    .split('\n')
    .map((l) => l.replace(/[ \t\u00a0]+/g, ' ').trim())
    .filter((l) => l && l !== '##');
}

const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const isBullet = (l) => /^[•\-–*·]\s*/.test(l);
const isHeading = (l) => l.startsWith('## ');
const unheading = (l) => l.replace(/^##\s*/, '').trim();
const unbullet = (l) => l.replace(/^[•\-–*·]\s*/, '').trim();

/* ---------- Carrboro: "Town Council Update" news items ---------- */

export function parseRssItems(xml) {
  const items = [];
  for (const m of String(xml || '').matchAll(/<item\b[\s\S]*?<\/item>/gi)) {
    const get = (tag) => {
      const r = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i').exec(m[0]);
      return r ? decode(r[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')).trim() : '';
    };
    items.push({ title: get('title'), link: get('link'), date: get('pubDate') });
  }
  return items;
}

// "Town Council Update" links on the town's news page: [{ aid, link, title }]
export function newsPageLinks(html, base, titleMatch) {
  const out = [];
  for (const m of String(html || '').matchAll(/<a\b[^>]*href="([^"]*CivicAlerts\.aspx\?AID=(\d+)[^"]*)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const title = decode(m[3].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
    if (!title.toLowerCase().includes(titleMatch.toLowerCase())) continue;
    out.push({ aid: Number(m[2]), link: new URL(decode(m[1]), base).href.replace(/^http:/, 'https:'), title });
  }
  return out;
}

export const aidOf = (link) => Number(/AID=(\d+)/i.exec(String(link))?.[1] || 0);

// "Carrboro Town News Posted on December 10, 2026" -> "2026-12-10"
export function postedDate(html) {
  const m = /Posted on ([A-Z][a-z]+ \d{1,2},? \d{4})/.exec(String(html || '').replace(/<[^>]+>/g, ' '));
  if (!m) return '';
  const d = new Date(`${m[1]} 12:00:00 UTC`);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
}

// From the full news page, keep only the official recap of the last meeting.
// Handles both wordings the town has used:
//   "The Carrboro Town Council met on Tuesday, March 10 and took the following actions:"
//   "The Council met on Tuesday, Dec. 1, and took the following actions:"
// and recaps written as bullets, as paragraphs under a heading, or both.
const MET_RE = /The (?:Carrboro )?(?:Town )?Council met (?:for an? [\w\s-]+? )?on ([A-Z][a-z]+day,? [A-Z][a-z]{2,9}\.? \d{1,2}(?:, \d{4})?)/;
const RECAP_END = /^(## )?(###|Related News|ABOUT CARRBORO|You can reach|Sign up|Questions\?|Learn more about your Town Council|Meetings are open to the public)/i;

export function parseCarrboroRecap(html, url) {
  const lines = htmlToLines(html);
  const i = lines.findIndex((l) => MET_RE.test(l) && !isHeading(l));
  if (i < 0) return null;
  const intro = lines[i];
  const when = MET_RE.exec(intro)[1];
  const items = [];
  for (let j = i + 1; j < lines.length && items.length < 20; j += 1) {
    const l = lines[j];
    if (RECAP_END.test(l)) break;
    if (/^([•\-–*·]\s*)?Watch (the|this)\b/i.test(l)) continue; // livestream links, not decisions
    if (isHeading(l)) items.push({ title: clip(unheading(l), 200), text: '' });
    else if (isBullet(l)) items.push({ title: '', text: clip(unbullet(l), 400) });
    else if (items.length && items[items.length - 1].title) {
      const last = items[items.length - 1];
      last.text = clip(`${last.text} ${l}`.trim(), 700);
    } else items.push({ title: '', text: clip(l, 400) });
  }
  const nextLine = lines.find((l) => /will meet next/i.test(l));
  const next = nextLine ? /will meet next (?:for [\w\s]+? )?at (.+?\d{4})/i.exec(nextLine)?.[1] || '' : '';
  return {
    posted: postedDate(html),
    meetingWhen: when,
    intro: clip(intro, 400),
    items: items.filter((x) => x.title || x.text),
    next,
    url,
  };
}

/* ---------- Chapel Hill: "Council Meeting Highlights" pages ---------- */

// The town has used both "Council-Meeting-Highlights-April-29-2026" and
// "Council-Meeting-Highlights-Dec-9-2026", so try each spelling of the month.
export function highlightsUrls(pattern, dateYMD) {
  const [y, mo, d] = dateYMD.split('-').map(Number);
  const full = MONTHS[mo - 1];
  const months = [...new Set([full, full.slice(0, 3), ...(mo === 9 ? ['Sept'] : [])])];
  return months.map((m) => pattern.replace('{Month}', m).replace('{d}', String(d)).replace('{yyyy}', String(y)));
}
export const highlightsUrl = (pattern, dateYMD) => highlightsUrls(pattern, dateYMD)[0];

export function parseChapelHillHighlights(html, url) {
  const lines = htmlToLines(html);
  const start = lines.findIndex((l) => /Town Council met for a [\w\s-]*meeting on/i.test(l));
  if (start < 0) return null;
  const intro = lines[start]
    .replace(/\s*Full agenda.*?\bhere\b\s*\.?/i, '')
    .replace(/\s*View the full agenda[^.]*\.?/i, '')
    .replace(/\s*Highlights of (the|last night’s|last night's) meeting include:?/i, '')
    .trim();
  const end = lines.findIndex((l, k) => k > start && /^(## )?(Tagged as|Share|Related|Back to top|Contact Us)/i.test(l));
  const body = lines.slice(start + 1, end > 0 ? end : undefined).filter((l) => !/^(## )?(Highlights of|Published on)/i.test(l));
  const hasHeadings = body.some(isHeading);
  const items = [];
  for (const l of body) {
    // Prefer the page's own headings; otherwise guess: short line with no end punctuation.
    const title = hasHeadings ? isHeading(l) : (l.length <= 110 && !/[.:;!?]$/.test(l) && !isBullet(l));
    if (title) items.push({ title: unheading(l), text: '' });
    else if (items.length) items[items.length - 1].text = clip(`${items[items.length - 1].text} ${unbullet(l)}`.trim(), 500);
    else items.push({ title: '', text: clip(unbullet(l), 500) });
    if (items.length >= 20) break;
  }
  const pub = /Published on ([A-Z][a-z]+ \d{1,2},? \d{4})/.exec(lines.join(' '));
  const posted = pub && !Number.isNaN(Date.parse(`${pub[1]} 12:00 UTC`)) ? new Date(`${pub[1]} 12:00 UTC`).toISOString().slice(0, 10) : '';
  return { intro: clip(intro, 400), items: items.filter((x) => x.title || x.text), url, posted };
}

export { MONTHS };

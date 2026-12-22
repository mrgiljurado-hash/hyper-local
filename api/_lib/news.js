// Official town and county news headlines, sorted into the app's sections.
// We only show the headline and link to the official page: no rewriting.
//
// Sources (official sites):
//   Carrboro: home page + News Flash (CivicPlus: links like CivicAlerts.aspx?AID=3369)
//   Orange County (libraries, schools, county news): same CivicPlus system
//   Chapel Hill: news pages at chapelhillnc.gov/News/<title>

import { decode } from './townhall.js';

export const TOPICS = {
  around: /\b(traffic alert|parking|(parking )?deck|garage|road (closure|closed|work)|lane (closure|closed)|detour|street closure|closed to traffic|resurfacing|paving|sidewalk|bus|transit|bike lane)\b/i,
  trails: /\b(greenway|trail|bikeway|park closure|parks? (closed|reopen))\b/i,
  schools: /\b(school|schools|chccs|students?|classes|remote learning|two-hour delay|2-hour delay|early dismissal)\b/i,
  libraries: /\b(library|libraries|book club|storytime|cybrary)\b/i,
  council: /\b(town council update|council meeting highlights|board of commissioners)\b/i,
};
const URGENT = /\b(closed|closure|closing|delay(ed)?|cancel(l)?ed|canceled|detour|alert|emergency|boil water|outage|suspended)\b/i;

export function classify(title) {
  const topics = Object.entries(TOPICS).filter(([, re]) => re.test(title)).map(([k]) => k);
  return { topics, urgent: URGENT.test(title) };
}

const clean = (s) => decode(String(s).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const SKIP = /^(read on|read more|more|view all|news flash|alert center|learn more|click here|here)\.*$/i;

// CivicPlus sites (Carrboro, Orange County): every CivicAlerts link with its title.
export function civicLinks(html, base) {
  const byAid = new Map();
  for (const m of String(html || '').matchAll(/<a\b[^>]*href="([^"]*CivicAlerts\.aspx?\?AID=(\d+)[^"]*)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const title = clean(m[3]);
    const aid = Number(m[2]);
    if (!title || SKIP.test(title) || title.length < 6) continue;
    if (!byAid.has(aid)) byAid.set(aid, { id: aid, title, url: new URL(decode(m[1]), base).href.replace(/^http:/, 'https:') });
  }
  return [...byAid.values()].sort((a, b) => b.id - a.id); // higher AID = newer
}

// Chapel Hill: links to /News/<slug>
export function chapelHillNewsLinks(html, base) {
  const seen = new Map();
  for (const m of String(html || '').matchAll(/<a\b[^>]*href="((?:https:\/\/www\.chapelhillnc\.gov)?\/News\/[A-Za-z0-9-]{6,}[^"#?]*)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const title = clean(m[2]);
    if (!title || SKIP.test(title) || title.length < 6) continue;
    const url = new URL(decode(m[1]), base).href.replace(/^http:/, 'https:');
    if (!seen.has(url)) seen.set(url, { id: url, title, url });
  }
  return [...seen.values()];
}

export function toItems(links, source, limit = 25) {
  return links.slice(0, limit).map((l, i) => ({ ...l, rank: i, source: source.label, town: source.town, ...classify(l.title) }));
}

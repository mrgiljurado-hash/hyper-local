// Shared building blocks for the screens. Items that can be played or hearted
// are put in `registry` so the click handler in app.js can find them by key.

import { html, icon, playIcon, pauseIcon, heartFill, safeUrl, logo } from './ui.js';
import { t, getLang, locale, pick, tagText } from './i18n.js';
import { isHearted } from './store.js';
import { getPlayer } from './player.js';
import { resolveStream, sameDay } from './data.js';
import { isOpenAt } from './hours.js';
import { RADIUS_MI } from './geo.js';

export const registry = new Map();

/* ---------- Header ---------- */

export function topbar(ctx) {
  const lang = getLang();
  const place = ctx.loc.precise ? t('nearYou') : ctx.loc.label;
  return html`
    <header class="topbar">
      <a class="brand" href="#/">${logo}<span>Hyper Local</span></a>
      <a class="you-link" href="#/you" aria-label="${t('you')}">${lang.toUpperCase()} · ${icon('user', 18)}</a>
    </header>
    <div class="locline">
      <span>${icon('pin', 16)} <strong>${place}</strong> · ${t('near', { r: RADIUS_MI })}</span>
      ${ctx.loc.precise ? '' : html`<button type="button" class="linkbtn" data-action="locate">${t('useLocation')}</button>`}
    </div>
    ${ctx.notice ? html`<p class="note" role="status">${ctx.notice}</p>` : ''}`;
}

// One tab, two or three views: Listen (Live | Shows), Explore (Events | Places |
// Outdoors), Town (Council | Schools & libraries | Getting around).
export const SEGMENTS = {
  listen: [{ route: 'radio', label: 'segLive' }, { route: 'podcasts', label: 'segShows' }],
  explore: [{ route: 'events', label: 'segEvents' }, { route: 'spots', label: 'segPlaces' }, { route: 'outdoors', label: 'segOutdoors' }],
  town: [{ route: 'townhall', label: 'segCouncil' }, { route: 'schools', label: 'segSchools' }, { route: 'around', label: 'segAround' }],
};

export function segmented(group, active) {
  const items = SEGMENTS[group];
  if (!items) return '';
  return html`<nav class="seg" aria-label="${t(group)}">${items.map((s) => html`
    <a href="#/${s.route}" ${s.route === active ? html`aria-current="page"` : ''}>${t(s.label)}</a>`)}</nav>`;
}

export function pageHead(title, lede, ctx, group, active) {
  return html`${topbar(ctx)}<h1>${title}</h1>${group ? segmented(group, active) : ''}${lede ? html`<p class="lede">${lede}</p>` : ''}`;
}

/* ---------- Official headlines and resources ---------- */

export function newsList(items, { limit = 8, emptyText } = {}) {
  if (!items.length) return emptyText ? html`<p class="note">${emptyText}</p>` : '';
  return html`<ul class="news-list">${items.slice(0, limit).map((it) => html`
    <li><a href="${safeUrl(it.url)}" target="_blank" rel="noopener">
      ${it.urgent ? html`<span class="urgent-dot" aria-label="${t('heads_up')}"></span>` : ''}
      <span class="grow"><span class="title">${it.title}</span><span class="meta">${it.source}</span></span>
      ${icon('ext', 16)}
    </a></li>`)}</ul>`;
}

export function resourceList(list) {
  return html`<div class="stack">${list.map((r) => html`
    <a class="card resource" href="${safeUrl(r.url)}" target="_blank" rel="noopener">
      <span class="grow"><span class="title">${r.name}</span><span class="meta">${pick(r.area)}</span></span>${icon('ext', 16)}
    </a>`)}</div>`;
}

export function trailCard(tr, alerts = []) {
  const key = `trail:${tr.id}`;
  registry.set(key, { heart: { type: 'trail', id: tr.id, title: tr.name, sub: tr.city, href: '#/outdoors' } });
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${tr.name}, ${tr.city}, NC`)}`;
  return html`
    <div class="card col trail">
      <span style="display:flex;gap:12px;align-items:flex-start">
        <span class="tile trail-tile">${icon('tree', 24)}</span>
        <span class="grow">
          <span class="title">${tr.name}</span>
          <span class="meta">${[pick(tr.length), pick(tr.surface), tr.city, tr.miles != null ? milesText(tr.miles) : ''].filter(Boolean).join(' · ')}</span>
        </span>
        ${heartButton(key, tr.name)}
      </span>
      <span class="desc">${pick(tr.about)}</span>
      ${alerts.length ? html`<a class="trail-alert" href="${safeUrl(alerts[0].url)}" target="_blank" rel="noopener">${icon('alert', 14)} ${t('checkStatus')}: ${alerts[0].title}</a>` : ''}
      <span class="mini-links">
        <a class="mini-link" href="${safeUrl(maps)}" target="_blank" rel="noopener">${icon('route', 16)} ${t('directions')}</a>
        <a class="mini-link" href="${safeUrl(tr.url)}" target="_blank" rel="noopener">${icon('ext', 16)} ${tr.source}</a>
      </span>
    </div>`;
}

export function chips(group, options, active) {
  return html`<div class="chips" role="group">${options.map((o) => html`
    <button type="button" class="chip-btn" data-action="filter" data-group="${group}" data-value="${o.id}" aria-pressed="${String(o.id === active)}">${o.label}</button>`)}</div>`;
}

// A section title with an icon, so Radio, Podcasts, Events and Deals are
// easy to tell apart at a glance. tone: 'radio' | 'podcast' | 'events' | 'deals'
export function sectionHead(tone, iconName, title, id, href, linkLabel) {
  return html`
    <div class="section-head">
      <h2 id="${id}" class="sh ${tone}"><span class="sh-icon">${icon(iconName, 18)}</span>${title}</h2>
      ${href ? html`<a href="${href}">${linkLabel}</a>` : ''}
    </div>`;
}

export function langBadges(langs = []) {
  return html`${langs.includes('en') ? html`<span class="tag">${t('english')}</span>` : ''}${langs.includes('es') ? html`<span class="tag accent">${t('spanish')}</span>` : ''}`;
}

/* ---------- Small pieces ---------- */

export const sampleBadge = (item) => (item.sample ? html`<span class="badge sample">${t('sample')}</span>` : '');
export const milesText = (m) => (m == null ? '' : t('miAway', { d: m < 1 ? m.toFixed(1) : Math.round(m) }));

export function heartButton(key, label) {
  const [type, ...rest] = key.split(':');
  const on = isHearted(type, rest.join(':'));
  return html`<button type="button" class="heart" data-action="heart" data-key="${key}" aria-pressed="${String(on)}" aria-label="${t('save')}: ${label}">${on ? heartFill() : icon('heart')}</button>`;
}

export function playButton(key, label, big = false) {
  const { current, status } = getPlayer();
  const active = current && current.key === key && (status === 'playing' || status === 'loading');
  return html`<button type="button" class="round ${big ? 'big' : ''} ${active && !big ? 'playing' : ''}" data-action="play" data-key="${key}" aria-label="${active ? t('pause') : t('play')}: ${label}">${active ? pauseIcon(big ? 22 : 18) : playIcon(big ? 22 : 18)}</button>`;
}

export function dateBox(iso) {
  const d = new Date(iso);
  return html`<span class="datebox" aria-hidden="true"><span class="m">${d.toLocaleDateString(locale(), { month: 'short' }).replace('.', '')}</span><span class="d">${d.getDate()}</span></span>`;
}

export function dayLabel(iso) {
  const d = new Date(iso);
  const today = new Date();
  const tomorrow = new Date(); tomorrow.setDate(today.getDate() + 1);
  if (sameDay(d, today)) return t('today');
  if (sameDay(d, tomorrow)) return t('tomorrow');
  const s = d.toLocaleDateString(locale(), { weekday: 'long', month: 'short', day: 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const timeText = (iso) => new Date(iso).toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' });

/* ---------- Stations ---------- */

export function registerStation(st) {
  const key = `station:${st.id}`;
  registry.set(key, {
    play: {
      key, kind: 'live', title: st.name,
      subtitle: [pick(st.frequency), st.city].filter(Boolean).join(' · '),
      url: st.streamUrl || null, rbUuid: st.rbUuid,
      resolve: () => resolveStream(st).then((u) => { registry.get(key).play.rbUuid = st.rbUuid; return u; }),
    },
    heart: { type: 'station', id: st.id, title: st.name, sub: [pick(st.frequency), st.city].filter(Boolean).join(' · '), href: '#/radio' },
  });
  return key;
}

export function stationCard(st) {
  const key = registerStation(st);
  const sub = [pick(st.frequency), st.city].filter(Boolean).join(' · ');
  return html`
    <div class="card station">
      <span class="tile">${st.favicon ? html`<img src="${safeUrl(st.favicon)}" alt="" loading="lazy">` : icon('radio', 24)}</span>
      <span class="grow">
        <span class="title">${st.name}</span>
        <span class="meta"><span class="live-dot" aria-hidden="true"></span>${t('live')}${sub ? ` · ${sub}` : ''}</span>
        ${st.httpOnly && !st.streamUrl ? html`<span class="meta">${t('playsOnWebsite')}</span>` : ''}
        ${st.tags?.length ? html`<span class="tags">${st.tags.map((x) => html`<span class="tag">${tagText(x)}</span>`)}</span>` : ''}
      </span>
      ${heartButton(key, st.name)}
      ${st.httpOnly && !st.streamUrl
        ? html`<a class="round" href="${safeUrl(st.webPlayer || st.homepage)}" target="_blank" rel="noopener" aria-label="${t('listenOnWebsite')}: ${st.name}" title="${t('listenOnWebsite')}">${icon('ext', 18)}</a>`
        : playButton(key, st.name)}
    </div>`;
}

export function liveCard(st) {
  const key = registerStation(st);
  const { current, status } = getPlayer();
  const on = current && current.key === key && status === 'playing';
  return html`
    <section class="live" aria-label="${t('liveNow')}">
      <span class="kicker"><span class="dot"></span><b>${t('liveNow').toUpperCase()}</b> ${[pick(st.frequency), st.city].filter(Boolean).join(' · ')}</span>
      <span class="name">${st.name}</span>
      ${pick(st.tagline) ? html`<span class="sub">${pick(st.tagline)}</span>` : ''}
      <div class="row">
        <span class="sub">${on ? t('nowPlaying') : t('tapToListen')}</span>
        ${playButton(key, st.name, true)}
      </div>
    </section>`;
}

/* ---------- Podcasts ---------- */

export function episodeRow(pod, ep, { showName = true } = {}) {
  const key = `episode:${pod.id}:${ep.id}`;
  registry.set(key, {
    play: { key, kind: 'episode', title: ep.title, subtitle: pod.name, url: ep.audioUrl },
    heart: { type: 'episode', id: `${pod.id}:${ep.id}`, title: ep.title, sub: pod.name, href: `#/podcast?id=${encodeURIComponent(pod.id)}` },
  });
  const date = ep.published ? new Date(ep.published).toLocaleDateString(locale(), { month: 'short', day: 'numeric' }) : '';
  return html`
    <div class="card">
      <span class="tile teal">${pod.image ? html`<img src="${safeUrl(pod.image)}" alt="" loading="lazy">` : icon('mic', 24)}</span>
      <span class="grow">
        ${showName ? html`<span class="eyebrow" style="color:var(--teal)">${pod.name}</span>` : ''}
        <span class="title">${ep.title}</span>
        <span class="meta">${[date, ep.duration].filter(Boolean).join(' · ')}</span>
      </span>
      ${heartButton(key, ep.title)}
      ${ep.audioUrl ? playButton(key, ep.title) : ''}
    </div>`;
}

export function podcastPlaceholder(pod) {
  return html`
    <div class="card">
      <span class="tile teal">${icon('mic', 24)}</span>
      <span class="grow">
        <span class="title">${pod.name} ${sampleBadge(pod)}</span>
        <span class="meta">${pod.host ? `${pod.host} · ` : ''}${t('noEpisodes')}</span>
      </span>
    </div>`;
}

const podHref = (pod) => `#/podcast?id=${encodeURIComponent(pod.id)}`;
const podCover = (pod, size = 64) => html`<span class="cover" style="width:${size}px;height:${size}px">${pod.image ? html`<img src="${safeUrl(pod.image)}" alt="" loading="lazy">` : icon('mic', Math.round(size / 2.4))}</span>`;
export const podDescription = (pod) => pick(pod.description) || pod.feedDescription || '';

// One show in the Podcasts directory: cover, name, host, topic, short description.
export function podcastCard(pod) {
  const count = pod.episodeCount || pod.episodes?.length || 0;
  return html`
    <a class="pod-card" href="${podHref(pod)}">
      ${podCover(pod, 72)}
      <span class="grow">
        <span class="title">${pod.name}</span>
        <span class="meta">${[pod.host, pick(pod.topic)].filter(Boolean).join(' · ')}</span>
        <span class="desc">${podDescription(pod)}</span>
        <span class="tags">${langBadges(pod.languages)}${count ? html`<span class="tag teal">${t('episodesCount', { n: count })}</span>` : ''}</span>
      </span>
    </a>`;
}

// Cover-first tile for the Podcasts grid: tap to open the show's episodes.
export function podcastGridItem(pod) {
  return html`
    <a class="pod-grid-item" href="${podHref(pod)}" aria-label="${pod.name}${pick(pod.topic) ? `, ${pick(pod.topic)}` : ''}">
      <span class="cover square">${pod.image ? html`<img src="${safeUrl(pod.image)}" alt="" loading="lazy">` : icon('mic', 40)}</span>
      <span class="title">${pod.name}</span>
      <span class="meta">${pick(pod.topic) || pod.host || ''}</span>
      ${podDescription(pod) ? html`<span class="desc">${podDescription(pod)}</span>` : ''}
      <span class="tags">${langBadges(pod.languages)}</span>
    </a>`;
}

// "Load more" reveals the rest of a list that starts with the first few items.
export function loadMore(group, remaining) {
  if (remaining <= 0) return '';
  return html`<button type="button" class="more-btn" data-action="more" data-group="${group}">${t('loadMore', { n: remaining })}</button>`;
}

// Compact square tile for the home screen's podcast row.
export function podcastTile(pod) {
  return html`
    <a class="pod-tile" href="${podHref(pod)}">
      ${podCover(pod, 120)}
      <span class="title">${pod.name}</span>
      <span class="meta">${pick(pod.topic) || pod.host || ''}</span>
    </a>`;
}

export function podcastHeader(pod) {
  return html`
    <div class="pod-head">
      ${podCover(pod, 96)}
      <span class="grow">
        <span class="eyebrow" style="color:var(--teal)">${t('podcasts')} · ${t('onDemand')}</span>
        <h1 style="margin:2px 0 4px">${pod.name}</h1>
        <span class="meta">${[pod.host, pick(pod.topic)].filter(Boolean).join(' · ')}</span>
        <span class="tags" style="margin-top:6px">${langBadges(pod.languages)}</span>
      </span>
    </div>
    ${podDescription(pod) ? html`<p class="pod-desc">${podDescription(pod)}</p>` : ''}`;
}

// Shows without an RSS feed (Spotify-only) play through Spotify's own player.
// We build the embed URL ourselves from a validated show ID; never from raw data.
export function spotifyEmbed(pod, compact = false) {
  const id = String(pod.spotifyShowId || '');
  if (!/^[A-Za-z0-9]{22}$/.test(id)) return '';
  return html`
    <div class="spotify">
      <iframe src="https://open.spotify.com/embed/show/${id}?utm_source=generator" height="${compact ? 152 : 232}"
        loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        title="${pod.name} — ${t('onSpotify')}"></iframe>
    </div>`;
}

/* ---------- Events ---------- */

export function eventCard(ev) {
  const key = `event:${ev.id}`;
  registry.set(key, { heart: { type: 'event', id: ev.id, title: ev.title, sub: `${dayLabel(ev.start)} · ${ev.venue || ''}`, href: '#/events' } });
  const price = ev.free ? html`<span class="price free">${t('free')}</span>` : ev.price ? html`<span class="price">${ev.price}</span>` : '';
  const where = [ev.venue, ev.city].filter(Boolean).join(', ');
  const body = html`
    <span class="grow">
      ${ev.promoted ? html`<span class="badge accent" style="align-self:flex-start">${t('promoted')}</span>` : ''}
      <span class="title">${ev.title} ${sampleBadge(ev)}</span>
      <span class="meta">${ev.allDay ? t('allDay') : ev.timeTbd ? t('timeTbd') : timeText(ev.start)} · ${where}${ev.miles != null ? ` · ${milesText(ev.miles)}` : ''}</span>
      <span class="tags">
        ${(ev.tags || []).slice(0, 3).map((x) => html`<span class="tag">${tagText(x)}</span>`)}
        ${ev.source === 'ticketmaster' ? html`<span class="tag">${t('via')} Ticketmaster</span>` : ''}
        ${ev.sourceLabel ? html`<span class="tag">${t('via')} ${ev.sourceLabel}</span>` : ''}
      </span>
    </span>`;
  return html`
    <div class="card">
      ${dateBox(ev.start)}
      ${ev.url ? html`<a class="grow ext" href="${safeUrl(ev.url)}" target="_blank" rel="noopener" aria-label="${ev.title}: ${t('details')}">${body}</a>` : body}
      ${price}
      ${heartButton(key, ev.title)}
    </div>`;
}

/* ---------- Deals ---------- */

/* ---------- Local spots ---------- */

export const CATEGORIES = [
  { id: 'eat', icon: 'eat' },
  { id: 'coffee', icon: 'coffee' },
  { id: 'drink', icon: 'drink' },
  { id: 'experiences', icon: 'spark' },
  { id: 'shop', icon: 'bag' },
  { id: 'wellness', icon: 'leaf' },
  { id: 'services', icon: 'wrench' },
];
export const catIcon = (id) => (CATEGORIES.find((c) => c.id === id) || { icon: 'store' }).icon;
export const spotHref = (sp) => `#/spot?id=${encodeURIComponent(sp.id)}`;
const paid = (sp) => sp.level === 'sponsor' || sp.level === 'featured';

export function openBadge(sp) {
  const open = isOpenAt(sp.hours);
  if (open == null) return '';
  return html`<span class="open-badge ${open ? 'is-open' : 'is-closed'}">${open ? t('openNow') : t('closedNow')}</span>`;
}

function spotFlags(sp) {
  // Paid perks (deal) only show for paid levels; owner-declared facts show for everyone.
  return html`
    ${paid(sp) && sp.deal ? html`<span class="badge deal-badge">${icon(sp.deal.students ? 'cap' : 'tag', 13)}${pick(sp.deal.title)}</span>` : ''}
    ${sp.spanish ? html`<span class="tag">${t('seHabla')}</span>` : ''}
    ${(sp.ownedBy || []).map((o) => html`<span class="tag">${t(`owned_${o}`)}</span>`)}`;
}

export function spotCard(sp) {
  const key = `spot:${sp.id}`;
  registry.set(key, { heart: { type: 'spot', id: sp.id, title: sp.name, sub: pick(sp.kind), href: spotHref(sp) } });
  const where = [sp.city, sp.miles != null ? milesText(sp.miles) : ''].filter(Boolean).join(' · ');
  if (!paid(sp)) {
    return html`
      <div class="card spot">
        <span class="tile spot-tile">${icon(catIcon(sp.category), 24)}</span>
        <a class="grow ext" href="${spotHref(sp)}">
          <span class="title">${sp.name} ${sampleBadge(sp)}</span>
          <span class="meta">${pick(sp.kind)}</span>
          <span class="meta">${where} ${openBadge(sp)}</span>
          ${sp.spanish || sp.ownedBy?.length ? html`<span class="tags">${spotFlags(sp)}</span>` : ''}
        </a>
        ${heartButton(key, sp.name)}
      </div>`;
  }
  return html`
    <div class="card col spot featured">
      <a class="spot-hero" href="${spotHref(sp)}" aria-label="${sp.name}">
        <span class="spot-art">${icon(catIcon(sp.category), 40)}</span>
        <span class="level-badge">${sp.level === 'sponsor' ? t('sponsored') : t('featured')}</span>
      </a>
      <span style="display:flex;gap:8px;align-items:flex-start">
        <a class="grow ext" href="${spotHref(sp)}">
          <span class="title" style="font-size:17px">${sp.name} ${sampleBadge(sp)}</span>
          <span class="meta">${pick(sp.kind)} · ${where} ${openBadge(sp)}</span>
          ${pick(sp.description) ? html`<span class="desc">${pick(sp.description)}</span>` : ''}
        </a>
        ${heartButton(key, sp.name)}
      </span>
      <span class="tags">${spotFlags(sp)}</span>
    </div>`;
}

// A clearly labeled ad placed between other content (FTC: ads must be labeled).
export function sponsoredCard(sp) {
  if (!sp) return '';
  return html`
    <a class="card sponsored" href="${spotHref(sp)}">
      <span class="tile spot-tile">${icon(catIcon(sp.category), 24)}</span>
      <span class="grow">
        <span class="sponsored-label">${t('sponsored')}</span>
        <span class="title">${sp.name} ${sampleBadge(sp)}</span>
        <span class="meta">${sp.deal ? pick(sp.deal.title) : pick(sp.kind)}</span>
      </span>
      ${icon('back', 18, 'style="transform:rotate(180deg)"')}
    </a>`;
}

// "Live radio brought to you by …" under a section heading.
export function sponsorLine(sp) {
  if (!sp || !pick(sp.sponsorLine)) return '';
  return html`<a class="sponsor-line" href="${spotHref(sp)}"><span class="sponsored-label">${t('sponsored')}</span> ${pick(sp.sponsorLine)}</a>`;
}

export const skeleton = () => html`<div class="stack" style="margin-top:24px" aria-hidden="true"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>`;
export const empty = (msg) => html`<p class="empty">${msg}</p>`;

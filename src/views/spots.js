import { html, icon, safeUrl } from '../ui.js';
import { t, pick, locale } from '../i18n.js';
import { spots as loadSpots, spot as loadSpot } from '../data.js';
import {
  pageHead, topbar, spotCard, sponsoredCard, openBadge, heartButton, sampleBadge, empty, registry,
  CATEGORIES, catIcon, spotHref,
} from '../components.js';
import { isOpenAt, dayText, DAYS } from '../hours.js';
import { mailto } from '../config.js';

// Filters people can combine with any category. Owner tags only count when
// the owner chose to share them.
const FILTERS = {
  open: (s) => isOpenAt(s.hours) === true,
  students: (s) => (s.level === 'featured' || s.level === 'sponsor') && Boolean(s.deal?.students),
  spanish: (s) => Boolean(s.spanish),
  family: (s) => Boolean(s.family),
  latino: (s) => (s.ownedBy || []).includes('latino'),
  black: (s) => (s.ownedBy || []).includes('black'),
  women: (s) => (s.ownedBy || []).includes('women'),
};

const FIRST_PAGE = 12;

export async function spots(ctx) {
  const all = await loadSpots(ctx.loc).catch(() => []);
  const cat = CATEGORIES.some((c) => c.id === ctx.filters.spotsCat) ? ctx.filters.spotsCat : 'all';
  const on = ctx.filters.spotsOn || new Set();
  const inCat = cat === 'all' ? all : all.filter((s) => s.category === cat);
  const shown = inCat.filter((s) => [...on].every((f) => FILTERS[f]?.(s)));
  const expanded = Boolean(ctx.expanded.spots);
  const list = expanded ? shown : shown.slice(0, FIRST_PAGE);
  const ownerFilters = ['latino', 'black', 'women'].filter((o) => all.some(FILTERS[o]));

  registry.clear();
  return html`
    ${pageHead(t('explore'), t('spotsLede'), ctx, 'explore', 'spots')}
    <div class="chips cat-chips" role="group" aria-label="${t('categories')}">
      <button type="button" class="chip-btn" data-action="filter" data-group="spotsCat" data-value="all" aria-pressed="${String(cat === 'all')}">${t('all')} · ${all.length}</button>
      ${CATEGORIES.map((c) => html`
        <button type="button" class="chip-btn" data-action="filter" data-group="spotsCat" data-value="${c.id}" aria-pressed="${String(cat === c.id)}">${icon(c.icon, 16)} ${t(`cat_${c.id}`)}</button>`)}
    </div>
    <div class="chips filter-chips" role="group" aria-label="${t('filters')}">
      ${['open', 'students', 'spanish', 'family', ...ownerFilters].map((f) => html`
        <button type="button" class="chip-btn toggle" data-action="toggle" data-group="spotsOn" data-value="${f}" aria-pressed="${String(on.has(f))}">${t(`f_${f}`)}</button>`)}
    </div>
    <div class="stack">${list.length ? list.map(spotCard) : empty(t('noResults'))}</div>
    ${!expanded && shown.length > list.length
      ? html`<button type="button" class="more-btn" data-action="more" data-group="spots">${t('loadMore', { n: shown.length - list.length })}</button>` : ''}
    <a class="cta" href="${mailto(t('listMailSubject'))}">
      <span class="round" style="border:0;background:var(--deal);color:#fff">${icon('store', 20)}</span>
      <span class="grow"><span class="title">${t('ownBusiness')}</span><span class="meta">${t('ownBusinessSub')}</span></span>
    </a>
    ${all.some((s) => s.sample) ? html`<p class="note" style="margin-top:16px">${t('spotsSampleNote')}</p>` : ''}`;
}

export async function spot(ctx) {
  const sp = await loadSpot(ctx.query.get('id') || '').catch(() => null);
  registry.clear();
  if (!sp) {
    return html`${topbar(ctx)}<a class="back-link" href="#/spots">${icon('back', 18)} ${t('allSpots')}</a>${empty(t('spotNotFound'))}`;
  }
  const isPaid = sp.level === 'featured' || sp.level === 'sponsor';
  const key = `spot:${sp.id}`;
  registry.set(key, { heart: { type: 'spot', id: sp.id, title: sp.name, sub: pick(sp.kind), href: spotHref(sp) } });
  const today = new Date().getDay();
  const order = [1, 2, 3, 4, 5, 6, 0]; // Monday first
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${sp.name}, ${sp.address}`)}`;

  return html`
    ${topbar(ctx)}
    <a class="back-link" href="#/spots">${icon('back', 18)} ${t('allSpots')}</a>
    <header class="spot-head">
      <span class="spot-art big">${icon(catIcon(sp.category), 44)}</span>
      <span class="grow">
        <span class="kicker">${t(`cat_${sp.category}`)}${isPaid ? html` · <b>${sp.level === 'sponsor' ? t('sponsored') : t('featured')}</b>` : ''}</span>
        <h1>${sp.name} ${sampleBadge(sp)}</h1>
        <span class="meta">${pick(sp.kind)} · ${sp.city} ${openBadge(sp)}</span>
      </span>
      ${heartButton(key, sp.name)}
    </header>

    ${isPaid && pick(sp.description) ? html`<p class="pod-desc">${pick(sp.description)}</p>` : ''}

    ${isPaid && sp.deal ? html`
      <section class="deal-box" aria-label="${t('deal')}">
        <span class="badge deal-badge">${icon(sp.deal.students ? 'cap' : 'tag', 13)}${sp.deal.students ? t('studentDeal') : t('deal')}</span>
        <span class="title" style="font-size:18px">${pick(sp.deal.title)}</span>
        <span class="redeem"><span><b>${t('howToRedeem')}:</b> ${pick(sp.deal.redeem)}</span>${sp.deal.code ? html`<span class="code" aria-label="${t('code')}">${sp.deal.code}</span>` : ''}</span>
      </section>` : ''}

    <section class="info-list">
      <a class="info-row" href="${safeUrl(maps)}" target="_blank" rel="noopener">${icon('route', 20)}<span class="grow"><b>${t('directions')}</b><span class="meta">${sp.address}</span></span>${icon('ext', 16)}</a>
      ${sp.website ? html`<a class="info-row" href="${safeUrl(sp.website)}" target="_blank" rel="noopener">${icon('globe', 20)}<span class="grow"><b>${t('website')}</b><span class="meta">${sp.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</span></span>${icon('ext', 16)}</a>` : ''}
      <div class="info-row">${icon('clock', 20)}<span class="grow"><b>${t('hours')}</b>
        ${sp.hours ? html`<span class="hours">${order.map((d) => html`<span class="${d === today ? 'today' : ''}"><span>${t(`day_${DAYS[d]}`)}</span><span>${dayText(sp.hours, d, locale(), t('closedDay'))}</span></span>`)}</span>`
          : html`<span class="meta">${t('hoursUnknown')}</span>`}
      </span></div>
    </section>

    ${sp.spanish || sp.family || sp.ownedBy?.length ? html`
      <span class="tags" style="margin-top:12px">
        ${sp.spanish ? html`<span class="tag">${t('seHabla')}</span>` : ''}
        ${sp.family ? html`<span class="tag">${t('f_family')}</span>` : ''}
        ${(sp.ownedBy || []).map((o) => html`<span class="tag">${t(`owned_${o}`)}</span>`)}
      </span>` : ''}

    ${sp.claimed ? (isPaid ? '' : html`
      <a class="cta" href="${mailto(`${t('featureMailSubject')}: ${sp.name}`)}">
        <span class="round" style="border:0;background:var(--deal);color:#fff">${icon('spark', 20)}</span>
        <span class="grow"><span class="title">${t('getFeatured')}</span><span class="meta">${t('getFeaturedSub')}</span></span>
      </a>`) : html`
      <a class="cta" href="${mailto(`${t('claimMailSubject')}: ${sp.name}`)}">
        <span class="round" style="border:0;background:var(--deal);color:#fff">${icon('store', 20)}</span>
        <span class="grow"><span class="title">${t('claimTitle')}</span><span class="meta">${t('claimSub')}</span></span>
      </a>
      <p class="note">${t('unclaimedNote')}</p>`}`;
}

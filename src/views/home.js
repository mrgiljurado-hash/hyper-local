import { html, icon, safeUrl } from '../ui.js';
import { t, getLang, pick } from '../i18n.js';
import { featuredStations, events, spots, podcasts, byLanguage, news, townhall, trails, sameDay } from '../data.js';
import { topbar, liveCard, podcastTile, eventCard, spotCard, sponsoredCard, sponsorLine, registry } from '../components.js';
import { INTERESTS, getInterests, wants } from '../prefs.js';

// Today: the app talking like a friend. One scroll, picked for the time of day:
// heads-ups first (anything urgent from any section), then what's live, what's
// on tonight, and a few things matched to what the person said they love.

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? t('greetMorning') : h < 18 ? t('greetAfternoon') : t('greetEvening');
}

function headsUp(items) {
  if (!items.length) return '';
  return html`
    <section class="heads-up" aria-labelledby="h-hu">
      <h2 id="h-hu">${icon('alert', 16)} ${t('heads_up')}</h2>
      ${items.slice(0, 3).map((it) => html`
        <a href="${safeUrl(it.url)}" target="_blank" rel="noopener"><span class="grow">${it.title}<span class="meta"> · ${it.source}</span></span>${icon('ext', 14)}</a>`)}
    </section>`;
}

function onboarding() {
  if (getInterests() !== null) return '';
  return html`
    <section class="card col onboard" aria-labelledby="h-ob">
      <h2 id="h-ob" class="h2-plain" style="margin:0">${t('makeItYours')}</h2>
      <span class="meta">${t('makeItYoursSub')}</span>
      <div class="chips interest-chips">${INTERESTS.map((i) => html`
        <button type="button" class="chip-btn toggle" data-action="interest-pick" data-value="${i}" aria-pressed="false">${t(`love_${i}`)}</button>`)}</div>
      <button type="button" class="more-btn" data-action="interests-done">${t('done')}</button>
    </section>`;
}

export async function home(ctx) {
  const lang = getLang();
  const [stations, evs, sps, pods, items, th, trs] = await Promise.all([
    featuredStations().catch(() => []),
    events(ctx.loc).catch(() => []),
    spots(ctx.loc).catch(() => []),
    podcasts().catch(() => []),
    news().catch(() => []),
    wants('civic') ? townhall().catch(() => null) : null,
    wants('outdoors') ? trails(ctx.loc).catch(() => []) : [],
  ]);

  const now = new Date();
  const lead = byLanguage(stations.filter((s) => s.streamUrl || !s.httpOnly), lang)[0];
  const tonight = evs.filter((e) => sameDay(new Date(e.start), now));
  const picks = (tonight.length ? tonight : evs).slice(0, 3);
  const familyPicks = wants('family') && getInterests()?.includes('family') ? evs.filter((e) => e.family).slice(0, 2) : [];
  const sponsor = sps.find((s) => s.level === 'sponsor') || null;
  const featured = sps.filter((s) => s.level === 'featured')[0];
  const urgent = items.filter((it) => it.urgent && (it.topics || []).some((x) => ['around', 'trails', 'schools', 'libraries'].includes(x)));
  const recap = th?.towns?.flatMap((x) => (x.recaps[0] ? [{ ...x.recaps[0], town: x.name }] : []))[0];
  const nearTrail = trs[0];

  registry.clear();
  return html`
    ${topbar(ctx)}
    <header class="today-head">
      <span class="kicker-tag">${t('tagline')}</span>
      <h1>${greeting()}</h1>
      <p class="lede">${t('todaySub', { place: ctx.loc.precise ? t('nearYouShort') : ctx.loc.label })}</p>
    </header>

    ${onboarding()}
    ${headsUp(urgent)}

    ${lead ? html`<section class="section" aria-labelledby="h-live">
      <h2 id="h-live" class="h2-plain">${t('liveNow')}</h2>
      ${sponsorLine(sponsor)}
      ${liveCard(lead)}
      <a class="see-all" href="#/radio">${t('moreToListen')} ›</a>
    </section>` : ''}

    <section class="section" aria-labelledby="h-up">
      <h2 id="h-up" class="h2-plain">${tonight.length ? t('tonightNear') : t('comingUp')}</h2>
      ${picks.length ? picks.map(eventCard) : html`<p class="empty">${t('noResults')}</p>`}
      <a class="see-all" href="#/events">${t('moreToDo')} ›</a>
    </section>

    ${familyPicks.length ? html`<section class="section" aria-labelledby="h-fam">
      <h2 id="h-fam" class="h2-plain">${t('forFamilies')}</h2>${familyPicks.map(eventCard)}</section>` : ''}

    ${recap ? html`<a class="card townhall-card" href="#/townhall">
      <span class="tile th-tile">${icon('landmark', 24)}</span>
      <span class="grow"><span class="meta">${t('yourCouncil', { town: recap.town })}</span>
        <span class="title">${recap.items[0]?.title || recap.items[0]?.text || recap.intro}</span></span>
      ${icon('back', 18, 'style="transform:rotate(180deg)"')}
    </a>` : wants('civic') ? html`<a class="card townhall-card" href="#/townhall">
      <span class="tile th-tile">${icon('landmark', 24)}</span>
      <span class="grow"><span class="title">${t('thisWeekTownHall')}</span><span class="meta">${t('townHallCardSub')}</span></span>
      ${icon('back', 18, 'style="transform:rotate(180deg)"')}
    </a>` : ''}

    ${sponsor ? sponsoredCard(sponsor) : ''}

    ${(wants('food') || wants('deals')) && featured ? html`<section class="section" aria-labelledby="h-spot">
      <h2 id="h-spot" class="h2-plain">${t('aSpotNearby')}</h2>${spotCard(featured)}
      <a class="see-all" href="#/spots">${t('morePlaces')} ›</a></section>` : ''}

    ${nearTrail ? html`<a class="card trail-mini" href="#/outdoors">
      <span class="tile trail-tile">${icon('tree', 24)}</span>
      <span class="grow"><span class="meta">${t('getOutside')}</span><span class="title">${nearTrail.name}</span>
        <span class="meta">${[pick(nearTrail.length), nearTrail.city].filter(Boolean).join(' · ')}</span></span>
      ${icon('back', 18, 'style="transform:rotate(180deg)"')}
    </a>` : ''}

    ${wants('music') && pods.length ? html`<section class="section" aria-labelledby="h-pods">
      <h2 id="h-pods" class="h2-plain">${t('localShows')}</h2>
      <div class="hscroll">${byLanguage(pods, lang).sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured))).slice(0, 6).map(podcastTile)}</div>
    </section>` : ''}

    ${[...evs, ...sps].some((x) => x.sample) ? html`<p class="note" style="margin-top:20px">${t('sampleNote')}</p>` : ''}`;
}

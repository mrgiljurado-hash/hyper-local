import { html, icon } from '../ui.js';
import { t, getLang } from '../i18n.js';
import { featuredStations, events, deals, podcasts, byLanguage, endsToday } from '../data.js';
import { topbar, liveCard, stationCard, podcastTile, eventCard, dealCard, sectionHead, registry } from '../components.js';
import { mailto } from '../config.js';

// Home: one clearly labeled section per kind of content, in this order:
// Live radio, Podcasts, Upcoming events, Deals.
export async function home(ctx) {
  const lang = getLang();
  const [stations, evs, dls, pods] = await Promise.all([
    featuredStations().catch(() => []),
    events(ctx.loc).catch(() => []),
    deals(ctx.loc).catch(() => []),
    podcasts().catch(() => []),
  ]);

  const playable = byLanguage(stations.filter((s) => s.streamUrl || !s.httpOnly), lang);
  const lead = playable[0];
  const second = playable[1];
  const upcoming = evs.slice(0, 3);
  const topDeals = byLanguage(dls, lang).slice(0, 2);

  registry.clear();
  return html`
    ${topbar(ctx)}
    <header class="hero">
      <h1 class="hero-title"><span class="hl">${t('taglineA')}</span> ${t('taglineB')}</h1>
      <p class="hero-sub">${t('taglineSub')}</p>
    </header>
    <nav class="pills" aria-label="${t('home')}">
      <a class="pill" href="#/radio">${icon('radio', 16)} ${t('radio')}</a>
      <a class="pill" href="#/podcasts">${icon('mic', 16)} ${t('podcasts')}</a>
      <a class="pill" href="#/events">${icon('calendar', 16)} ${t('events')}</a>
      <a class="pill" href="#/deals">${icon('tag', 16)} ${t('deals')}</a>
      <a class="pill" href="#/deals?students">${icon('cap', 16)} ${t('students')}</a>
    </nav>

    <section class="section" aria-labelledby="h-radio">
      ${sectionHead('radio', 'radio', t('liveRadio'), 'h-radio', '#/radio', t('allStations'))}
      ${lead ? liveCard(lead) : ''}
      ${second ? stationCard(second) : ''}
    </section>

    ${pods.length ? html`
      <section class="section" aria-labelledby="h-pods">
        ${sectionHead('podcast', 'mic', t('podcasts'), 'h-pods', '#/podcasts', t('allPodcasts'))}
        <div class="hscroll">${byLanguage(pods, lang).sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured))).slice(0, 6).map(podcastTile)}</div>
      </section>` : ''}

    <section class="section" aria-labelledby="h-up">
      ${sectionHead('events', 'calendar', t('upcomingEvents'), 'h-up', '#/events', t('seeAll'))}
      ${upcoming.length ? upcoming.map(eventCard) : html`<p class="empty">${t('noResults')}</p>`}
    </section>

    <section class="section" aria-labelledby="h-deals">
      ${sectionHead('deals', 'tag', t('dealsNear'), 'h-deals', '#/deals', t('seeAll'))}
      ${topDeals.map((d) => dealCard(d, endsToday(d)))}
      <a class="cta" href="${mailto(lang === 'es' ? 'Oferta para Hyper Local' : 'Deal for Hyper Local')}">
        <span class="round" style="border:0;background:var(--accent);color:#fff">${icon('tag', 20)}</span>
        <span class="grow"><span class="title">${t('postDeal')}</span><span class="meta">${t('postDealSub')}</span></span>
      </a>
    </section>
    ${[...evs, ...dls].some((x) => x.sample) ? html`<p class="note" style="margin-top:20px">${t('sampleNote')}</p>` : ''}`;
}

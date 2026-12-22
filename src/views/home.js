import { html, icon } from '../ui.js';
import { t, getLang } from '../i18n.js';
import { featuredStations, events, spots, podcasts, byLanguage } from '../data.js';
import { topbar, liveCard, stationCard, podcastTile, eventCard, spotCard, sponsoredCard, sponsorLine, sectionHead, registry } from '../components.js';

// Home: one clearly labeled section per kind of content, in this order:
// Live radio, Podcasts, Upcoming events, Local spots.
// Paid placements: a sponsor line on Live radio and one labeled sponsored card.
export async function home(ctx) {
  const lang = getLang();
  const [stations, evs, sps, pods] = await Promise.all([
    featuredStations().catch(() => []),
    events(ctx.loc).catch(() => []),
    spots(ctx.loc).catch(() => []),
    podcasts().catch(() => []),
  ]);

  const playable = byLanguage(stations.filter((s) => s.streamUrl || !s.httpOnly), lang);
  const lead = playable[0];
  const second = playable[1];
  const upcoming = evs.slice(0, 3);
  const sponsor = sps.find((s) => s.level === 'sponsor') || null;
  const featured = sps.filter((s) => s.level === 'featured').slice(0, 2);
  const nearby = sps.filter((s) => s.level === 'free').slice(0, 3);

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
      <a class="pill" href="#/spots">${icon('store', 16)} ${t('spots')}</a>
      <a class="pill" href="#/spots?students">${icon('cap', 16)} ${t('studentDeals')}</a>
    </nav>

    <section class="section" aria-labelledby="h-radio">
      ${sectionHead('radio', 'radio', t('liveRadio'), 'h-radio', '#/radio', t('allStations'))}
      ${sponsorLine(sponsor)}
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

    <a class="card townhall-card" href="#/townhall">
      <span class="tile th-tile">${icon('landmark', 24)}</span>
      <span class="grow"><span class="title">${t('thisWeekTownHall')}</span><span class="meta">${t('townHallCardSub')}</span></span>
      ${icon('back', 18, 'style="transform:rotate(180deg)"')}
    </a>

    ${sponsor ? sponsoredCard(sponsor) : ''}

    <section class="section" aria-labelledby="h-spots">
      ${sectionHead('deals', 'store', t('localSpots'), 'h-spots', '#/spots', t('seeAll'))}
      ${featured.map(spotCard)}
      ${nearby.map(spotCard)}
    </section>
    ${[...evs, ...sps].some((x) => x.sample) ? html`<p class="note" style="margin-top:20px">${t('sampleNote')}</p>` : ''}`;
}

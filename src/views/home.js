import { html, icon } from '../ui.js';
import { t, getLang } from '../i18n.js';
import { featuredStations, events, deals, podcasts, byLanguage, endsToday } from '../data.js';
import { topbar, liveCard, episodeRow, eventCard, dealCard, spotifyEmbed, registry } from '../components.js';
import { mailto } from '../config.js';

export async function home(ctx) {
  const lang = getLang();
  const [stations, evs, dls, pods] = await Promise.all([
    featuredStations().catch(() => []),
    events(ctx.loc).catch(() => []),
    deals(ctx.loc).catch(() => []),
    podcasts().catch(() => []),
  ]);

  const lead = byLanguage(stations.filter((s) => s.streamUrl || !s.httpOnly), lang)[0];
  const episode = pods.flatMap((p) => (p.episodes || []).slice(0, 1).map((ep) => ({ p, ep })))[0];
  const spotifyPod = pods.find((p) => p.spotifyShowId);
  const upcoming = byLanguage(evs.slice(0, 12), lang).slice(0, 3)
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  const topDeals = byLanguage(dls, lang).slice(0, 2);

  registry.clear();
  return html`
    ${topbar(ctx)}
    <h1>${t('tagline')}</h1>
    <nav class="pills" aria-label="${t('home')}">
      <a class="pill on" href="#/listen">${t('listen')}</a>
      <a class="pill" href="#/events">${t('events')}</a>
      <a class="pill" href="#/deals">${t('deals')}</a>
      <a class="pill" href="#/deals?students">${t('students')}</a>
    </nav>

    ${lead ? html`<div class="section">${liveCard(lead)}</div>` : ''}
    ${episode ? html`<div class="section">${episodeRow(episode.p, episode.ep)}</div>`
      : spotifyPod ? html`<div class="section">${spotifyEmbed(spotifyPod, true)}</div>` : ''}

    <section class="section" aria-labelledby="h-up">
      <div class="section-head"><h2 id="h-up">${t('comingUp')}</h2><a href="#/events">${t('seeAll')}</a></div>
      ${upcoming.length ? upcoming.map(eventCard) : html`<p class="empty">${t('noResults')}</p>`}
    </section>

    <section class="section" aria-labelledby="h-deals">
      <div class="section-head"><h2 id="h-deals">${t('dealsNear')}</h2><a href="#/deals">${t('seeAll')}</a></div>
      ${topDeals.map((d) => dealCard(d, endsToday(d)))}
      <a class="cta" href="${mailto(lang === 'es' ? 'Oferta para Hyper Local' : 'Deal for Hyper Local')}">
        <span class="round" style="border:0;background:var(--accent);color:#fff">${icon('tag', 20)}</span>
        <span class="grow"><span class="title">${t('postDeal')}</span><span class="meta">${t('postDealSub')}</span></span>
      </a>
    </section>
    ${[...stations, ...evs, ...dls].some((x) => x.sample) ? html`<p class="note" style="margin-top:20px">${t('sampleNote')}</p>` : ''}`;
}

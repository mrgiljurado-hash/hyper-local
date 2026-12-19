import { html } from '../ui.js';
import { t, getLang } from '../i18n.js';
import { featuredStations, nearbyStations, podcasts, byLanguage } from '../data.js';
import { pageHead, stationCard, episodeRow, podcastPlaceholder, spotifyEmbed, registry } from '../components.js';

export async function listen(ctx) {
  const lang = getLang();
  const [featured, pods] = await Promise.all([featuredStations().catch(() => []), podcasts().catch(() => [])]);

  let nearby = [];
  let nearbyFailed = false;
  try {
    const names = new Set(featured.map((s) => (s.radioBrowserName || s.name).toLowerCase()));
    nearby = (await nearbyStations(ctx.loc)).filter((s) => ![...names].some((n) => s.name.toLowerCase().includes(n)));
  } catch {
    nearbyFailed = true;
  }

  registry.clear();
  const withEpisodes = pods.filter((p) => p.episodes?.length);
  const withoutEpisodes = pods.filter((p) => !p.episodes?.length);

  return html`
    ${pageHead(t('listen'), t('listenLede'), ctx)}
    <section class="section" aria-labelledby="h-st">
      <h2 id="h-st">${t('localStations')}</h2>
      ${byLanguage(featured, lang).map(stationCard)}
      ${nearbyFailed ? html`<p class="note">${t('stationsOffline')}</p>` : ''}
    </section>
    ${nearby.length ? html`
      <section class="section" aria-labelledby="h-more">
        <h2 id="h-more">${t('moreStations')}</h2>
        ${byLanguage(nearby, lang).slice(0, 20).map(stationCard)}
      </section>` : ''}
    <section class="section" aria-labelledby="h-pod">
      <h2 id="h-pod">${t('localPodcasts')}</h2>
      ${byLanguage(withEpisodes, lang).flatMap((p) => p.episodes.slice(0, 2).map((ep) => episodeRow(p, ep)))}
      ${withoutEpisodes.filter((p) => p.spotifyShowId).map((p) => spotifyEmbed(p))}
      ${withoutEpisodes.filter((p) => !p.spotifyShowId).map(podcastPlaceholder)}
    </section>`;
}

import { html, icon, safeUrl } from '../ui.js';
import { t, getLang } from '../i18n.js';
import { podcasts as loadPodcasts, byLanguage } from '../data.js';
import { pageHead, topbar, podcastCard, podcastHeader, episodeRow, spotifyEmbed, sectionHead, chips, empty, registry } from '../components.js';

const FILTERS = {
  all: () => true,
  en: (p) => (p.languages || []).includes('en'),
  es: (p) => (p.languages || []).includes('es'),
};

// The directory: every local show with a short description. Tap one to open it.
export async function podcasts(ctx) {
  const all = byLanguage(await loadPodcasts().catch(() => []), getLang());
  const active = ctx.filters.podcasts in FILTERS ? ctx.filters.podcasts : 'all';
  const shown = all.filter(FILTERS[active]);
  registry.clear();
  return html`
    ${pageHead(t('podcasts'), t('podcastsLede'), ctx)}
    ${chips('podcasts', [
      { id: 'all', label: `${t('all')} · ${all.length}` },
      { id: 'en', label: t('english') },
      { id: 'es', label: t('spanish') },
    ], active)}
    <div class="stack">${shown.length ? shown.map(podcastCard) : empty(t('noResults'))}</div>`;
}

// One show: cover, description, and its episodes to play.
export async function podcast(ctx) {
  const id = ctx.query.get('id');
  const pod = (await loadPodcasts().catch(() => [])).find((p) => p.id === id);
  registry.clear();
  const back = html`<a class="back-link" href="#/podcasts">${icon('back', 18)}${t('backToPodcasts')}</a>`;
  if (!pod) return html`${topbar(ctx)}${back}${empty(t('podcastNotFound'))}`;

  const episodes = pod.episodes || [];
  const spotify = /^[A-Za-z0-9]{22}$/.test(String(pod.spotifyShowId || ''));
  return html`
    ${topbar(ctx)}
    ${back}
    ${podcastHeader(pod)}
    <section class="section" aria-labelledby="h-eps">
      ${sectionHead('podcast', 'mic', t('latestEpisodes'), 'h-eps')}
      ${episodes.length ? episodes.map((ep) => episodeRow(pod, ep, { showName: false }))
        : spotify ? spotifyEmbed(pod)
        : html`<p class="note">${pod.hasFeed || pod.feedUrl ? t('episodesUnavailable') : t('noEpisodes')}</p>`}
      ${spotify && episodes.length ? html`
        <a class="cta" href="${safeUrl(`https://open.spotify.com/show/${pod.spotifyShowId}`)}" target="_blank" rel="noopener">
          <span class="round" style="border:0;background:var(--teal);color:#fff">${icon('ext', 18)}</span>
          <span class="grow"><span class="title">${t('listenOnSpotify')}</span><span class="meta">${pod.name}</span></span>
        </a>` : ''}
    </section>`;
}

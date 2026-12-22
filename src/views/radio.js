import { html } from '../ui.js';
import { t, getLang } from '../i18n.js';
import { featuredStations, nearbyStations, byLanguage } from '../data.js';
import { pageHead, stationCard, sectionHead, loadMore, registry } from '../components.js';

export const FIRST_PAGE = 6;

// Radio = live stations only. Featured stations first (from data/stations.json),
// then other stations nearby. Shows 6, and "Load more" reveals the full list.
export async function radio(ctx) {
  const lang = getLang();
  const featured = await featuredStations().catch(() => []);

  let nearby = [];
  let nearbyFailed = false;
  try {
    const names = featured.map((s) => (s.radioBrowserName || s.name).toLowerCase());
    nearby = (await nearbyStations(ctx.loc)).filter((s) => !names.some((n) => s.name.toLowerCase().includes(n)));
  } catch {
    nearbyFailed = true;
  }

  const all = [...byLanguage(featured, lang), ...byLanguage(nearby, lang).slice(0, 40)];
  const expanded = Boolean(ctx.expanded.radio);
  const shown = expanded ? all : all.slice(0, FIRST_PAGE);

  registry.clear();
  return html`
    ${pageHead(t('listen'), t('radioLede'), ctx, 'listen', 'radio')}
    <section class="section" aria-labelledby="h-st">
      ${sectionHead('radio', 'radio', expanded ? t('allLocalStations') : t('featuredStations'), 'h-st')}
      ${shown.map(stationCard)}
      ${expanded ? '' : loadMore('radio', all.length - shown.length)}
      ${nearbyFailed ? html`<p class="note">${t('stationsOffline')}</p>` : ''}
    </section>`;
}

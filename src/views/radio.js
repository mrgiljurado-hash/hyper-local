import { html } from '../ui.js';
import { t, getLang } from '../i18n.js';
import { featuredStations, nearbyStations, byLanguage } from '../data.js';
import { pageHead, stationCard, sectionHead, registry } from '../components.js';

// Radio = live stations only. Podcasts have their own screen.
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

  registry.clear();
  return html`
    ${pageHead(t('radio'), t('radioLede'), ctx)}
    <section class="section" aria-labelledby="h-st">
      ${sectionHead('radio', 'radio', t('localStations'), 'h-st')}
      ${byLanguage(featured, lang).map(stationCard)}
      ${nearbyFailed ? html`<p class="note">${t('stationsOffline')}</p>` : ''}
    </section>
    ${nearby.length ? html`
      <section class="section" aria-labelledby="h-more">
        ${sectionHead('radio', 'radio', t('moreStations'), 'h-more')}
        ${byLanguage(nearby, lang).slice(0, 20).map(stationCard)}
      </section>` : ''}`;
}

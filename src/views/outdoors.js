import { html } from '../ui.js';
import { t } from '../i18n.js';
import { trails as loadTrails, news, trailNews } from '../data.js';
import { pageHead, trailCard, empty, registry } from '../components.js';

// Explore › Outdoors: trails and greenways, closest first. Facts come from the
// towns' own trail pages; if a town headline mentions a trail (e.g. a closure),
// it shows on that trail's card.
export async function outdoors(ctx) {
  const [list, items] = await Promise.all([loadTrails(ctx.loc).catch(() => []), news().catch(() => [])]);
  registry.clear();
  return html`
    ${pageHead(t('explore'), t('outdoorsLede'), ctx, 'explore', 'outdoors')}
    <div class="stack">${list.length ? list.map((tr) => trailCard(tr, trailNews(tr, items))) : empty(t('noResults'))}</div>
    <p class="note" style="margin-top:16px">${t('trailsNote')}</p>`;
}

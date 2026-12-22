import { html, icon } from '../ui.js';
import { t } from '../i18n.js';
import { news, newsFor, civic } from '../data.js';
import { pageHead, newsList, resourceList, registry } from '../components.js';

// Town › Schools & libraries, and Town › Getting around.
// Official headlines (linked, never rewritten) plus the official places to check.
export async function schools(ctx) {
  const [items, res] = await Promise.all([news().catch(() => []), civic().catch(() => ({}))]);
  registry.clear();
  return html`
    ${pageHead(t('town'), t('schoolsLede'), ctx, 'town', 'schools')}
    <section class="section" aria-labelledby="h-sn">
      <h2 id="h-sn" class="h2-plain">${icon('alert', 18)} ${t('latestOfficial')}</h2>
      ${newsList(newsFor(items, 'schools', 'libraries'), { emptyText: t('noOfficialNews') })}
    </section>
    <section class="section" aria-labelledby="h-sd">
      <h2 id="h-sd" class="h2-plain">${t('schoolDistricts')}</h2>
      <p class="meta" style="margin:-4px 0 10px">${t('closingsTip')}</p>
      ${resourceList((res.schools || []).map((s) => ({ ...s, area: `${s.short} · ${s.area}` })))}
    </section>
    <section class="section" aria-labelledby="h-lib">
      <h2 id="h-lib" class="h2-plain">${icon('book', 18)} ${t('libraries')}</h2>
      ${resourceList(res.libraries || [])}
    </section>`;
}

export async function around(ctx) {
  const [items, res] = await Promise.all([news().catch(() => []), civic().catch(() => ({}))]);
  registry.clear();
  return html`
    ${pageHead(t('town'), t('aroundLede'), ctx, 'town', 'around')}
    <section class="section" aria-labelledby="h-an">
      <h2 id="h-an" class="h2-plain">${icon('car', 18)} ${t('latestOfficial')}</h2>
      ${newsList(newsFor(items, 'around'), { emptyText: t('noOfficialNews') })}
    </section>
    <section class="section" aria-labelledby="h-ar">
      <h2 id="h-ar" class="h2-plain">${t('whereToCheck')}</h2>
      ${resourceList(res.around || [])}
    </section>`;
}

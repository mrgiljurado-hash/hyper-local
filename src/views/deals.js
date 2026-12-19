import { html } from '../ui.js';
import { t } from '../i18n.js';
import { deals as loadDeals, endsToday } from '../data.js';
import { pageHead, chips, dealCard, empty, registry } from '../components.js';

const FILTERS = {
  all: () => true,
  students: (d) => Boolean(d.students),
  today: (d) => endsToday(d),
  food: (d) => (d.category || '') === 'food',
  es: (d) => (d.languages || []).includes('es'),
};

export async function deals(ctx) {
  const all = await loadDeals(ctx.loc).catch(() => []);
  const active = ctx.filters.deals in FILTERS ? ctx.filters.deals : 'all';
  const shown = all.filter(FILTERS[active]);

  registry.clear();
  return html`
    ${pageHead(t('deals'), t('dealsLede'), ctx)}
    ${chips('deals', [
      { id: 'all', label: `${t('all')} · ${all.length}` },
      { id: 'students', label: t('students') },
      { id: 'today', label: t('endsToday') },
      { id: 'food', label: t('food') },
      { id: 'es', label: t('inSpanish') },
    ], active)}
    <div class="stack">${shown.length ? shown.map((d) => dealCard(d, endsToday(d))) : empty(t('noResults'))}</div>`;
}

import { html, icon } from '../ui.js';
import { t, getLang } from '../i18n.js';
import { events as loadEvents, sponsor as loadSponsor } from '../data.js';
import { mailto } from '../config.js';
import { pageHead, chips, eventCard, sponsoredCard, dayLabel, empty, registry } from '../components.js';

const FILTERS = {
  all: () => true,
  free: (e) => Boolean(e.free),
  family: (e) => (e.tags || []).some((x) => /family|familia/i.test(x)) || Boolean(e.family),
  es: (e) => (e.languages || []).includes('es'),
};

export async function events(ctx) {
  const [all, sp] = await Promise.all([loadEvents(ctx.loc).catch(() => []), loadSponsor(ctx.loc).catch(() => null)]);
  const active = ctx.filters.events in FILTERS ? ctx.filters.events : 'all';
  const shown = all.filter(FILTERS[active]);

  // Group by day so the list reads like a calendar.
  const groups = [];
  for (const ev of shown) {
    const label = dayLabel(ev.start);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(ev);
    else groups.push({ label, items: [ev] });
  }

  registry.clear();
  return html`
    ${pageHead(t('explore'), t('eventsLede'), ctx, 'explore', 'events')}
    ${chips('events', [
      { id: 'all', label: `${t('all')} · ${all.length}` },
      { id: 'free', label: t('free') },
      { id: 'family', label: t('family') },
      { id: 'es', label: t('inSpanish') },
    ], active)}
    ${groups.length ? groups.map((g, i) => html`
      <section class="section" style="margin-top:12px">
        <h2 style="font-size:16px">${g.label}</h2>
        ${g.items.map(eventCard)}
      </section>
      ${i === 0 && sp ? sponsoredCard(sp) : ''}`) : empty(t('noResults'))}
    <a class="cta" href="${mailto(getLang() === 'es' ? 'Evento para Hyper Local' : 'Event for Hyper Local')}">
      <span class="round" style="border:0;background:var(--ink);color:#fff">${icon('calendar', 20)}</span>
      <span class="grow"><span class="title">${t('submitEvent')}</span><span class="meta">${t('submitEventSub')}</span></span>
    </a>`;
}

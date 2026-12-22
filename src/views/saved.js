import { html, icon, safeUrl } from '../ui.js';
import { t } from '../i18n.js';
import { allHearts } from '../store.js';
import { pageHead, heartButton, empty, registry } from '../components.js';

const ICON = { station: 'radio', episode: 'mic', event: 'calendar', deal: 'tag', spot: 'store', trail: 'tree' };

// Saved items. Shown inside You (embedded) and at #/saved for old links.
export async function saved(ctx, { embedded = false } = {}) {
  const items = allHearts();
  if (!embedded) registry.clear();
  items.forEach((it) => registry.set(`${it.type}:${it.id}`, { heart: it }));
  const list = html`
    <div class="stack">
      ${items.length ? items.map((it) => html`
        <div class="card">
          <span class="tile ${it.type === 'episode' ? 'teal' : ''}">${icon(ICON[it.type] || 'heart', 24)}</span>
          <a class="grow ext" href="${safeUrl(it.href || '#/')}">
            <span class="title">${it.title}</span>
            ${it.sub ? html`<span class="meta">${it.sub}</span>` : ''}
          </a>
          ${heartButton(`${it.type}:${it.id}`, it.title)}
        </div>`) : empty(t('savedEmpty'))}
    </div>`;
  return embedded ? list : html`${pageHead(t('saved'), t('savedLede'), ctx)}${list}`;
}

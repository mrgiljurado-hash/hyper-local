import { html, icon } from '../ui.js';
import { t, getLang } from '../i18n.js';
import { pageHead, registry } from '../components.js';
import { INTERESTS, getInterests } from '../prefs.js';
import { saved } from './saved.js';

// You: language, area, what you love, and everything you saved.
export async function you(ctx) {
  const lang = getLang();
  const mine = new Set(getInterests() || []);
  registry.clear();
  const savedList = await saved(ctx, { embedded: true });
  return html`
    ${pageHead(t('you'), null, ctx)}
    <section class="section" aria-labelledby="h-lang">
      <h2 id="h-lang" class="h2-plain">${t('language')}</h2>
      <div class="lang big" role="group" aria-label="${t('language')}">
        <button type="button" data-action="lang" data-lang="en" aria-pressed="${String(lang === 'en')}">English</button>
        <button type="button" data-action="lang" data-lang="es" aria-pressed="${String(lang === 'es')}">Español</button>
      </div>
    </section>
    <section class="section" aria-labelledby="h-area">
      <h2 id="h-area" class="h2-plain">${t('yourArea')}</h2>
      <div class="card"><span class="grow"><span class="title">${icon('pin', 16)} ${ctx.loc.precise ? t('nearYou') : ctx.loc.label}</span></span>
        ${ctx.loc.precise ? '' : html`<button type="button" class="chip-btn" data-action="locate">${t('useLocation')}</button>`}</div>
    </section>
    <section class="section" aria-labelledby="h-love">
      <h2 id="h-love" class="h2-plain">${t('whatYouLove')}</h2>
      <p class="meta" style="margin:-4px 0 10px">${t('whatYouLoveSub')}</p>
      <div class="chips interest-chips">${INTERESTS.map((i) => html`
        <button type="button" class="chip-btn toggle" data-action="interest" data-value="${i}" aria-pressed="${String(mine.has(i))}">${t(`love_${i}`)}</button>`)}</div>
    </section>
    <section class="section" aria-labelledby="h-saved">
      <h2 id="h-saved" class="h2-plain">${icon('heart', 18)} ${t('saved')}</h2>
      ${savedList}
    </section>`;
}

// App shell: routing (#/radio, #/podcasts, #/events, ...), shared state, the persistent
// mini player, the tab bar and one delegated click handler for the whole app.

import { html, icon, playIcon, pauseIcon, heartFill } from './ui.js';
import { t, getLang, setLang } from './i18n.js';
import { getLocation, requestLocation, DEFAULT_LOCATION } from './geo.js';
import { toggleHeart } from './store.js';
import { play, togglePlay, stop, getPlayer, onPlayerChange } from './player.js';
import { registry, skeleton } from './components.js';
import { home } from './views/home.js';
import { radio } from './views/radio.js';
import { podcasts, podcast } from './views/podcasts.js';
import { events } from './views/events.js';
import { spots, spot } from './views/spots.js';
import { townhall } from './views/townhall.js';
import { outdoors } from './views/outdoors.js';
import { schools, around } from './views/civic.js';
import { you } from './views/you.js';
import { toggleInterest, setInterests } from './prefs.js';
import { saved } from './views/saved.js';

const ROUTES = { '': home, radio, podcasts, podcast, events, spots, spot, outdoors, townhall, schools, around, you, saved };
const ALIASES = { listen: 'radio', deals: 'spots', explore: 'events', town: 'townhall', today: '' }; // old and short links keep working
// Five tabs: Today · Listen · Explore · Town · You
const TABS = [
  { route: '', icon: 'sun', label: 'today' },
  { route: 'radio', icon: 'headphones', label: 'listen', also: ['podcasts', 'podcast'] },
  { route: 'events', icon: 'compass', label: 'explore', also: ['spots', 'spot', 'outdoors'] },
  { route: 'townhall', icon: 'landmark', label: 'town', also: ['schools', 'around'] },
  { route: 'you', icon: 'user', label: 'you', also: ['saved'] },
];

const ctx = { loc: getLocation(), filters: { events: 'all', podcasts: 'all', spotsCat: 'all', spotsOn: new Set(), town: 'carrboro' }, notice: null, query: new URLSearchParams(), expanded: {} };
const viewEl = document.getElementById('view');
const tabsEl = document.getElementById('tabs');
const playerEl = document.getElementById('player');

function parseHash() {
  const [raw, query = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const path = ALIASES[raw] || raw;
  return { route: path in ROUTES ? path : '', query: new URLSearchParams(query) };
}

let token = 0;
async function render({ quiet = false } = {}) {
  const mine = ++token;
  const { route, query } = parseHash();
  ctx.query = query;
  if (route === 'spots' && query.has('students')) ctx.filters.spotsOn = new Set(['students']);
  renderTabs(route);
  if (!quiet) viewEl.innerHTML = String(skeleton());
  try {
    const out = await ROUTES[route](ctx);
    if (mine !== token) return; // a newer render started
    const y = window.scrollY;
    viewEl.innerHTML = String(out);
    if (quiet) window.scrollTo(0, y);
  } catch (err) {
    console.error(err);
    if (mine === token) {
      viewEl.innerHTML = String(html`<p class="empty">${t('error')}</p><p style="text-align:center"><button class="chip-btn" data-action="retry">${t('retry')}</button></p>`);
    }
  }
}

function renderTabs(active) {
  tabsEl.innerHTML = String(html`${TABS.map((tab) => html`
    <a href="#/${tab.route}" ${tab.route === active || (tab.also || []).includes(active) ? html`aria-current="page"` : ''}>${icon(tab.icon)}${t(tab.label)}</a>`)}`);
}

function renderPlayer({ current, status }) {
  document.body.classList.toggle('has-player', Boolean(current));
  playerEl.hidden = !current;
  if (!current) { playerEl.innerHTML = ''; return; }
  const busy = status === 'playing' || status === 'loading';
  const sub = status === 'error' ? t('streamError') : status === 'loading' ? '…' : current.subtitle;
  playerEl.innerHTML = String(html`
    <span class="grow" aria-live="polite">
      <span class="t">${current.title}</span>
      <span class="s">${sub || ''}</span>
    </span>
    <button type="button" class="pp" data-action="player-toggle" aria-label="${busy ? t('pause') : t('play')}">${busy ? pauseIcon(20) : playIcon(20)}</button>
    <button type="button" class="x" data-action="player-stop" aria-label="${t('stop')}">${icon('close', 20)}</button>`);
}

// Keep play buttons on the page in sync without re-rendering the whole view.
function syncPlayButtons({ current, status }) {
  document.querySelectorAll('[data-action="play"]').forEach((btn) => {
    const on = current && current.key === btn.dataset.key && (status === 'playing' || status === 'loading');
    const big = btn.classList.contains('big');
    btn.classList.toggle('playing', Boolean(on) && !big);
    btn.innerHTML = String(on ? pauseIcon(big ? 22 : 18) : playIcon(big ? 22 : 18));
    btn.setAttribute('aria-label', btn.getAttribute('aria-label').replace(/^[^:]+:/, `${on ? t('pause') : t('play')}:`));
  });
}

document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;

  if (action === 'lang') {
    setLang(el.dataset.lang);
    render({ quiet: true });
    renderPlayer(getPlayer());
  } else if (action === 'filter') {
    ctx.filters[el.dataset.group] = el.dataset.value;
    render({ quiet: true });
  } else if (action === 'interest') {
    toggleInterest(el.dataset.value);
    el.setAttribute('aria-pressed', String(el.getAttribute('aria-pressed') !== 'true'));
  } else if (action === 'interest-pick') {
    el.setAttribute('aria-pressed', String(el.getAttribute('aria-pressed') !== 'true'));
  } else if (action === 'interests-done') {
    const picked = [...document.querySelectorAll('[data-action="interest-pick"][aria-pressed="true"]')].map((b) => b.dataset.value);
    setInterests(picked);
    render({ quiet: true });
  } else if (action === 'toggle') {
    const set = ctx.filters[el.dataset.group] || new Set();
    if (set.has(el.dataset.value)) set.delete(el.dataset.value); else set.add(el.dataset.value);
    ctx.filters[el.dataset.group] = set;
    render({ quiet: true });
  } else if (action === 'more') {
    ctx.expanded[el.dataset.group] = true;
    render({ quiet: true });
  } else if (action === 'play') {
    const entry = registry.get(el.dataset.key);
    if (entry?.play) play(entry.play);
  } else if (action === 'heart') {
    const entry = registry.get(el.dataset.key);
    if (!entry?.heart) return;
    const on = toggleHeart(entry.heart);
    if (parseHash().route === 'saved') { render({ quiet: true }); return; }
    document.querySelectorAll(`[data-action="heart"][data-key="${CSS.escape(el.dataset.key)}"]`).forEach((b) => {
      b.setAttribute('aria-pressed', String(on));
      b.innerHTML = String(on ? heartFill() : icon('heart'));
    });
  } else if (action === 'locate') {
    ctx.notice = t('locating');
    render({ quiet: true });
    try {
      ctx.loc = await requestLocation();
      ctx.notice = null;
    } catch {
      ctx.loc = DEFAULT_LOCATION;
      ctx.notice = t('locationDenied');
    }
    render({ quiet: true });
  } else if (action === 'player-toggle') {
    togglePlay();
  } else if (action === 'player-stop') {
    stop();
  } else if (action === 'retry') {
    render();
  }
});

onPlayerChange((state) => { renderPlayer(state); syncPlayButtons(state); });

window.addEventListener('hashchange', () => {
  ctx.expanded = {}; // lists start short again on each visit
  render();
  window.scrollTo(0, 0);
  viewEl.focus({ preventScroll: true });
});

document.documentElement.lang = getLang();
render();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

import { html, icon, safeUrl } from '../ui.js';
import { t, pick, locale, getLang } from '../i18n.js';
import { townhall as loadTownHall } from '../data.js';
import { pageHead, empty, registry } from '../components.js';

// Town Hall: each town's council meetings and its OWN official recap.
// Recaps are shown in the town's words with the source named and linked.
// No AI summaries: if a town hasn't posted a recap, we say so and link the agenda and video.

const dateText = (iso, withTime) => new Date(iso).toLocaleString(locale(), {
  weekday: 'long', month: 'long', day: 'numeric', ...(withTime ? { hour: 'numeric', minute: '2-digit' } : {}),
});
const shortDate = (iso) => new Date(iso).toLocaleDateString(locale(), { weekday: 'short', month: 'short', day: 'numeric' });
const fullDate = (ymd) => new Date(`${ymd}T12:00:00`).toLocaleDateString(locale(), { month: 'long', day: 'numeric', year: 'numeric' });

function linkBtn(href, label, iconName) {
  if (!href) return '';
  return html`<a class="mini-link" href="${safeUrl(href)}" target="_blank" rel="noopener">${icon(iconName, 16)} ${label}</a>`;
}

function meetingLinks(m, extra = '') {
  return html`<span class="mini-links">${extra}
    ${linkBtn(m.agendaUrl, t('agenda'), 'calendar')}
    ${linkBtn(m.minutesUrl, t('minutes'), 'globe')}
    ${linkBtn(m.videoUrl, t('video'), 'play')}
    ${!m.agendaUrl && !m.minutesUrl && !m.videoUrl ? linkBtn(m.detailUrl, t('meetingDetails'), 'ext') : ''}
  </span>`;
}

function recapCard(r, town) {
  return html`
    <article class="card col recap">
      <span class="official-label">${icon('check', 14)} ${t('officialRecapFrom', { source: r.sourceLabel || town.sourceLabel })}</span>
      ${r.posted ? html`<span class="meta recap-date">${t('postedOn', { date: fullDate(r.posted) })}</span>` : ''}
      ${r.intro ? html`<p class="recap-intro">${r.intro}</p>` : ''}
      ${r.items.length ? html`<ul class="recap-list">
        ${r.items.map((it) => html`<li>${it.title ? html`<b>${it.title}</b>${it.text ? html`<br>` : ''}` : ''}${it.text}</li>`)}
      </ul>` : ''}
      ${getLang() === 'es' ? html`<p class="note">${t('recapEnglishOnly')}</p>` : ''}
      <a class="mini-link" href="${safeUrl(r.url)}" target="_blank" rel="noopener">${icon('ext', 16)} ${t('readOfficial')}</a>
    </article>`;
}

export async function townhall(ctx) {
  const { towns, live } = await loadTownHall();
  registry.clear();
  if (!towns.length) return html`${pageHead(t('town'), t('townHallLede'), ctx, 'town', 'townhall')}${empty(t('error'))}`;
  const active = towns.find((x) => x.id === ctx.filters.town) || towns[0];
  const next = active.upcoming.find((m) => !m.cancelled);
  const latestPast = active.past[0];
  const recap = active.recaps[0];
  // The town's latest recap is older than its latest meeting: say so, and show that meeting's links.
  const recapIsBehind = Boolean(recap && recap.posted && latestPast && recap.posted < latestPast.date);

  return html`
    ${pageHead(t('town'), t('townHallLede'), ctx, 'town', 'townhall')}
    <div class="chips" role="group" aria-label="${t('town')}">
      ${towns.map((x) => html`<button type="button" class="chip-btn" data-action="filter" data-group="town" data-value="${x.id}" aria-pressed="${String(x.id === active.id)}">${x.name}</button>`)}
    </div>

    <section class="section" aria-labelledby="h-next">
      <h2 id="h-next" class="h2-plain">${t('nextMeeting')}</h2>
      ${next ? html`
        <div class="card col meeting next">
          <span class="kicker">${active.name} ${active.body}${next.kind ? html` · ${next.kind}` : ''}</span>
          <span class="title" style="font-size:18px">${dateText(next.start, next.timeKnown)}</span>
          ${next.location ? html`<span class="meta">${next.location}</span>` : ''}
          ${meetingLinks(next, linkBtn(active.watch, t('watchLive'), 'play'))}
        </div>`
        : recap?.next ? html`
        <div class="card col meeting next">
          <span class="kicker">${active.name} ${active.body}</span>
          <span class="title" style="font-size:18px">${recap.next}</span>
          <span class="meta">${t('nextFromUpdate')}</span>
          <span class="mini-links">${linkBtn(active.watch, t('watchLive'), 'play')}${linkBtn(active.portal, t('allMeetings'), 'calendar')}</span>
        </div>`
        : html`<div class="card col meeting"><span class="meta">${live && active.meetingsOk !== false ? t('noUpcoming') : t('meetingsOffline')}</span>
            <span class="meta">${pick(active.schedule)}</span>
            ${linkBtn(active.portal, t('allMeetings'), 'calendar')}</div>`}
    </section>

    <section class="section" aria-labelledby="h-recap">
      <h2 id="h-recap" class="h2-plain">${t('whatTheyDecided')}</h2>
      ${recapIsBehind ? html`
        <div class="card col behind">
          <span class="meta">${t('recapBehind', { town: active.name, date: shortDate(latestPast.start) })}</span>
          ${meetingLinks(latestPast)}
        </div>` : ''}
      ${recap ? recapCard(recap, active) : html`
        <div class="card col">
          <span class="meta">${t('noRecapYet', { town: active.name })}</span>
          ${latestPast ? html`<span class="title">${shortDate(latestPast.start)}</span>${meetingLinks(latestPast)}` : ''}
          ${linkBtn(active.portal, t('allMeetings'), 'calendar')}
        </div>`}
      ${active.recaps.slice(1).length ? html`<details class="more-recaps"><summary>${t('earlierRecaps')}</summary>${active.recaps.slice(1).map((r) => recapCard(r, active))}</details>` : ''}
    </section>

    <section class="section" aria-labelledby="h-say">
      <h2 id="h-say" class="h2-plain">${t('haveYourSay')}</h2>
      <div class="card col say">
        <span>${pick(active.comment)}</span>
        <span class="meta">${pick(active.schedule)}</span>
        ${active.contactEmail ? html`<a class="mini-link" href="mailto:${active.contactEmail}">${icon('globe', 16)} ${active.contactEmail}</a>` : ''}
        ${pick(active.language) ? html`<span class="meta">${pick(active.language)}</span>` : ''}
      </div>
    </section>

    ${active.past.length ? html`
      <section class="section" aria-labelledby="h-past">
        <h2 id="h-past" class="h2-plain">${t('recentMeetings')}</h2>
        ${active.past.slice(0, 6).map((m) => html`
          <div class="card col meeting">
            <span class="title">${shortDate(m.start)}${m.kind ? html` · <span class="meta">${m.kind}</span>` : ''}</span>
            ${meetingLinks(m)}
          </div>`)}
        ${linkBtn(active.portal, t('allMeetings'), 'calendar')}
      </section>` : ''}

    <p class="note" style="margin-top:16px">${t('townHallNote')}</p>`;
}

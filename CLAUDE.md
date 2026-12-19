# Hyper Local: notes for Claude Code

Owner: Gabriel (bilingual EN/ES, Triangle NC). Product: a local discovery app for
radio, podcasts, events and deals. Business model: local businesses pay for deals,
featured placement and (Phase 2) job posts. Listeners never pay.

## Architecture (keep it this simple until there's a reason not to)
- Static web app, **no build step, no npm dependencies**. Plain ES modules in `src/`.
- Hash routing (`#/radio`, `#/podcasts`, `#/podcast?id=…`). Each screen is an async function in `src/views/` that
  returns `html\`\`` markup; `src/app.js` renders it and handles all clicks through
  `data-action` attributes.
- Templating is `html\`\`` from `src/ui.js`, which escapes every interpolated value.
  Feed and API data is untrusted: never build markup by string concatenation, and pass
  links through `safeUrl()`.
- Boolean attributes need `String(x)` inside templates (`aria-pressed="${String(on)}"`),
  because `html\`\`` drops `true` and `false`.
- Server code lives in `api/` as Vercel Node functions; helpers go in `api/_lib/`
  (the underscore keeps them from becoming endpoints).
- Curated content is JSON in `data/`. Live sources (Radio Browser, `/api/podcasts`,
  `/api/events`) are optional layers. The app must keep working when any of them fails.

## Rules
- Every user-facing string goes in both languages in `src/i18n.js`.
- Audio must be **https**, because browsers block http audio on an https site.
- Never play a station by fuzzy name match outside NC (see `resolveStream`).
- Touch targets are at least 44px. Keep color contrast at 4.5:1 or better.
- Changing app-shell files means bumping `VERSION` in `sw.js` and updating its `SHELL` list.
- Deals: no time-limited or 2-for-1 drink specials (NC ABC rules).
- Reviews (Phase 2 and later): verified customers only, and never suppress a review for
  being negative (FTC rule). Paying partners can reply but can't remove reviews.

## Test before you commit
```bash
npm test                         # unit tests (node:test)
python3 tests/e2e_smoke.py       # browser smoke test, EN + ES, third parties blocked
```

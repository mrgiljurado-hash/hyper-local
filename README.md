# Hyper Local

**Only local. Only here.** / *Solo local. Solo aquí.*

Local radio, podcasts, events and deals near you, in English and Spanish.
Starting in the Triangle (Raleigh, Durham, Chapel Hill, Carrboro, Cary).

This is **Phase 1**: a web app that works in any phone browser and can be
installed to the home screen. There is no build step and no dependencies to install.

## Layout (five tabs)

| Tab | What's inside |
|---|---|
| Today | Greeting, heads-ups (urgent official news), live radio, tonight's events, a spot, the latest council recap, a trail and local shows, matched to what the person loves |
| Listen | Live (radio) · Shows (podcasts) |
| Explore | Things to do (events) · Places (local spots) · Outdoors (trails) |
| Town | Council (official recaps) · Schools (school districts, libraries) · Getting around (parking, road closures) |
| You | Language, area, interests, saved items |

Official headlines for Town and heads-ups come from `/api/news` (Carrboro, Chapel Hill, Orange County news pages). Trails are in `data/trails.json`; school, library and parking links in `data/civic.json`.

## What's in Phase 1

| Screen | What it does |
| --- | --- |
| Home | Clearly labeled sections: Live radio, Podcasts, Upcoming events, Deals |
| Radio | 6 stations first (featured ones on top), then **Load more** shows the full list |
| Podcasts | Grid of show covers: 6 featured first, **Load more** shows every local show; tap a cover to see and play its episodes |
| Events | Next month; filters: Free, Family-friendly, In Spanish. Repeating events ("2nd Friday", "every Monday") fill in their own dates |
| Local spots | Locally owned places in 7 categories (Eat, Coffee & sweets, Drink, Experiences, Shop, Wellness, Services) with filters; Free, Featured and Sponsor levels; a page per place with directions and hours |
| Town Hall | Carrboro and Chapel Hill council meetings (Legistar) with agenda, minutes and video; each town's own official recap of its latest meeting; how to give public comment. No AI summaries |
| Saved | Everything the user hearted (heart button at the top of every screen) |

Also included: an English/Spanish switch, "Use my location", a player that keeps playing
while you move between screens (with lock-screen controls), and offline support for
the app shell.

## Run it on your computer

```bash
npm start                 # http://localhost:5173 (no live podcasts/events)
npx vercel dev            # full app, including /api functions
npm test                  # unit tests for the server functions
npm run test:e2e          # browser smoke test (needs: pip install playwright && playwright install chromium)
```

## Put it online (free, about 10 minutes)

1. Create a free account at vercel.com and choose **Add New → Project**.
2. Import this GitHub repository. Leave every setting at its default.
3. Optional: in **Settings → Environment Variables**, add `TICKETMASTER_API_KEY`
   (free key from developer.ticketmaster.com) to show ticketed events.
4. Deploy. Every push to `main` redeploys automatically.

## Edit the content

All curated content is in `data/`. Edit the JSON and push; the site updates in about a minute.

| File | Holds | Notes |
| --- | --- | --- |
| `data/stations.json` | Featured stations | Put the official **https** stream in `streamUrl`. If empty, the app looks the station up in Radio Browser and only accepts a North Carolina match |
| `data/townhall.json` | Towns for Town Hall | Legistar name, schedule, how to comment, where the official recaps are published |
| `data/calendars.json` | Public event calendars pulled in automatically (`.ics` subscription links), e.g. the Town of Carrboro's Community Events Calendar | Add another calendar's subscription link in the same shape |
| `data/podcasts.json` | Local podcasts | `"featured": true` puts a show in the first 6; `description` and `topic` in both languages (`{"en": "…", "es": "…"}`), `feedUrl` (RSS) for the built-in player, or `spotifyShowId` for Spotify's player |
| `data/events.json` | Curated events | One-time: `"start": "2027-01-15T19:00:00-05:00"`. Repeating: `"recurrence": {"freq": "monthly", "nth": 2, "weekday": 5, "time": "18:00"}` (weekday 0 = Sunday). Credit the source with `sourceLabel` |
| `data/spots.json` | Local spots | `level`: `free`, `featured` or `sponsor`. Paid levels can add `description`, `deal` and (Sponsor) `sponsorLine`. Owner-declared only: `spanish`, `ownedBy`. `hours`: `{"daily": "07:00-21:00"}` or per day (`mon`…`sun`). Mark made-up businesses `"sample": true` |

Mark nothing as `"sample": true` in real content. Sample items show a "Sample" badge on purpose.

## Before launch checklist

- [ ] Replace every item marked `"sample": true` in `data/`.
- [ ] Get permission from WCOM, Little Raleigh Radio, WHUP and Oak 93.5, plus each one's official **https** stream URL (Oak 93.5's published stream is http and won't play).
- [ ] Get The Carrborean's permission to list its events (currently test only), and confirm event times.
- [ ] Add the TAOL Podcast and Brain Wealth RSS feeds to `data/podcasts.json`.
- [ ] Set a real inbox in `src/config.js` (`contactEmail`).
- [ ] Publish a privacy policy (location is used only on the device and never stored on a server).
- [ ] Get your employer's outside-business approval.
- [ ] Never post drink deals that break NC ABC rules (no happy hours, no 2-for-1 drinks).

## Project layout

```
index.html            app shell
src/app.js            routing, state, player bar, click handling
src/views/            one file per screen
src/components.js     shared cards and buttons
src/data.js           all data loading (curated JSON + live sources)
src/player.js         audio player
src/i18n.js           English/Spanish UI strings
api/podcasts.js       GET /api/podcasts — reads RSS feeds
api/events.js         GET /api/events — Ticketmaster events near a point
api/_lib/             server helpers (RSS parser, Ticketmaster, fetch)
data/                 curated content
tests/                unit tests and browser smoke test
```

## Roadmap

- **Phase 2:** Jobs from partner businesses, business accounts and self-serve deal posting
  (Supabase for the database and sign-in, Stripe for payments), server-side heart counts,
  verified "Would you go back?" ratings and community tags.
- **Phase 3:** Verified reviews by category, a smoothed score and reviewer weighting; App Store
  and Google Play apps built from this same code with Capacitor; partner publishers
  (for example, a Carrboro channel).

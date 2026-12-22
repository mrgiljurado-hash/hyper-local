"""Smoke test: serves the app locally and drives it in a phone-sized browser.

Run:  python3 tests/e2e_smoke.py [--shots DIR]
Needs: pip install playwright && playwright install chromium
Live third-party sources (Radio Browser, fonts) are blocked on purpose, so the
test also proves the app degrades gracefully when they are down.
"""
import argparse
import functools
import http.server
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright, expect

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve():
    handler = functools.partial(QuietHandler, directory=ROOT)
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://127.0.0.1:{httpd.server_address[1]}/"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--shots", default="")
    args = ap.parse_args()
    if args.shots:
        os.makedirs(args.shots, exist_ok=True)

    httpd, base = serve()
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for lang in ("en", "es"):
            ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
            ctx.add_init_script(f"try {{ localStorage.setItem('hl.lang', '{lang}') }} catch (e) {{}}")
            ctx.route("**/*", lambda route: route.continue_() if route.request.url.startswith(base) else route.abort())
            page = ctx.new_page()
            page.on("console", lambda m: errors.append(f"[{lang}] {m.text}") if m.type == "error" and "Failed to load resource" not in m.text else None)
            page.on("pageerror", lambda e: errors.append(f"[{lang}] pageerror: {e}"))

            def shot(name):
                if args.shots:
                    page.screenshot(path=os.path.join(args.shots, f"{lang}-{name}.png"), full_page=True)

            # Home
            page.goto(base + "#/")
            expect(page.locator("h1")).to_have_text("Only local. Only here." if lang == "en" else "Solo local. Solo aquí.")
            expect(page.locator(".hero-sub")).to_contain_text("locally owned" if lang == "en" else "negocios locales")
            expect(page.locator(".live")).to_be_visible()
            expect(page.locator(".tabs a")).to_have_count(5)
            # Home has one clearly labeled section per kind of content
            for sid in ("#h-radio", "#h-pods", "#h-up", "#h-spots"):
                expect(page.locator(sid)).to_be_visible()
            expect(page.locator("#h-up")).to_contain_text("Upcoming events" if lang == "en" else "Próximos eventos")
            expect(page.locator(".pod-tile")).to_have_count(3)
            expect(page.locator(".live .sub").first).to_contain_text("Volunteer-powered" if lang == "en" else "hecha por voluntarios")
            shot("home")

            # Live radio with the directory down: player shows a clear error, no crash.
            page.locator(".live [data-action=play]").click()
            expect(page.locator("#player")).to_be_visible()
            expect(page.locator("#player .s")).to_contain_text("isn't available" if lang == "en" else "no está disponible", timeout=10000)
            page.locator("[data-action=player-stop]").click()
            expect(page.locator("#player")).to_be_hidden()

            # Radio (old #/listen links still land here)
            page.goto(base + "#/listen")
            expect(page.locator("h1")).to_have_text("Radio")
            expect(page.locator("#h-st")).to_be_visible()
            expect(page.locator(".more-btn")).to_have_count(0)  # 4 stations: nothing more to load
            expect(page.locator("#view .note").first).to_be_visible()  # directory offline note
            assert page.locator("[data-action=play]").count() >= 2, "stations with https streams have play buttons"
            expect(page.locator("a.round[target=_blank]")).to_have_count(2)  # http-only stations link to their website
            shot("radio")

            # Podcasts: a grid of show covers, then a show page with its episodes
            page.goto(base + "#/podcasts")
            cards = page.locator(".pod-grid-item")
            expect(cards).to_have_count(3)
            expect(page.locator(".more-btn")).to_have_count(0)  # only 3 shows: nothing more to load
            for i in range(3):
                assert cards.nth(i).locator(".desc").inner_text().strip(), "each show has a short description"
            shot("podcasts")
            page.locator("[data-group=podcasts][data-value=es]").click()
            expect(page.locator(".pod-grid-item")).to_have_count(2)  # Latinoamérica + bilingual Brain Wealth
            page.locator(".pod-grid-item").first.click()
            expect(page.locator(".pod-head h1")).to_be_visible()
            expect(page.locator(".back-link")).to_be_visible()
            expect(page.locator(".tabs a[aria-current=page]")).to_have_attribute("href", "#/podcasts")
            shot("podcast-show")

            # Events: Spanish filter shows only Spanish-language events
            page.goto(base + "#/events")
            expect(page.locator(".card").first).to_be_visible()
            total = page.locator(".card").count()
            page.locator("[data-group=events][data-value=es]").click()
            expect(page.locator("[data-group=events][data-value=es]")).to_have_attribute("aria-pressed", "true")
            spanish = page.locator(".card").count()
            assert 0 < spanish < total, f"Spanish filter: {spanish} of {total}"
            shot("events")

            # Local spots (old #/deals links land here): categories, filters, place page
            page.goto(base + "#/deals")
            expect(page.locator("h1")).to_have_text("Local spots" if lang == "en" else "Lugares locales")
            expect(page.locator(".card.spot")).to_have_count(12)  # first page
            expect(page.locator(".more-btn")).to_be_visible()
            expect(page.locator(".card.spot.featured").first).to_be_visible()  # paid levels on top
            page.locator("[data-group=spotsCat][data-value=coffee]").click()
            n_coffee = page.locator(".card.spot").count()
            assert 0 < n_coffee < 12, f"coffee: {n_coffee}"
            page.locator("[data-group=spotsCat][data-value=all]").click()
            page.locator("[data-group=spotsOn][data-value=students]").click()
            cards = page.locator(".card.spot")
            expect(cards).to_have_count(4)
            assert page.locator(".deal-badge").count() == 4
            page.locator("[data-group=spotsOn][data-value=spanish]").click()  # combine: students + Spanish
            expect(cards).to_have_count(2)
            page.locator("[data-group=spotsOn][data-value=spanish]").click()
            shot("spots-students")

            # Hearts persist into Saved
            cards.first.locator("[data-action=heart]").click()
            expect(cards.first.locator("[data-action=heart]")).to_have_attribute("aria-pressed", "true")

            # A real, unclaimed place: directions link and claim button
            page.goto(base + "#/spot?id=open-eye-cafe")
            expect(page.locator(".spot-head h1")).to_contain_text("Open Eye Cafe")
            assert "google.com/maps" in page.locator(".info-row").first.get_attribute("href")
            expect(page.locator(".hours > span")).to_have_count(7)
            expect(page.locator(".deal-box")).to_have_count(0)  # free listing: no deal
            expect(page.locator(".tabs a[aria-current=page]")).to_have_attribute("href", "#/spots")
            shot("spot-page")

            # Sponsored placements are labeled
            expect(page.locator(".card.sponsored")).to_have_count(0)
            page.goto(base + "#/events")
            expect(page.locator(".card.sponsored .sponsored-label")).to_have_text("Sponsored" if lang == "en" else "Patrocinado")

            # Town Hall without its live data: still shows schedule, how to comment, links
            page.goto(base + "#/")
            page.locator(".townhall-card").click()
            expect(page.locator("h1")).to_have_text("Town Hall" if lang == "en" else "Gobierno local")
            expect(page.locator(".card.say")).to_contain_text("publiccomment@carrboronc.gov")
            page.locator("[data-group=town][data-value=chapel-hill]").click()
            expect(page.locator(".card.say")).to_contain_text("405 Martin Luther King")

            # The hearted spot shows in Saved
            page.goto(base + "#/saved")
            expect(page.locator(".card")).to_have_count(1)  # the spot hearted above
            shot("saved")

            # Language toggle switches the UI live
            other = "es" if lang == "en" else "en"
            page.goto(base + "#/")
            page.locator(f"[data-action=lang][data-lang={other}]").click()
            expect(page.locator("h1")).to_have_text("Solo local. Solo aquí." if other == "es" else "Only local. Only here.")
            ctx.close()
        # "Load more" with longer lists: 12 nearby stations and 9 podcasts (stubbed)
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        ctx.add_init_script("try { localStorage.setItem('hl.lang', 'en') } catch (e) {}")
        ctx.route("**/*", lambda route: route.continue_() if route.request.url.startswith(base) else route.abort())
        rb = [{"name": f"Test FM {i}", "url_resolved": f"https://example.org/{i}.mp3", "stationuuid": f"u{i}",
               "state": "North Carolina", "language": "english", "tags": "community", "favicon": ""} for i in range(12)]
        ctx.route("**/stations/search**", lambda route: route.fulfill(json=rb))
        pods = [{"id": f"p{i}", "name": f"Show {i}", "host": "Host", "topic": {"en": "Local", "es": "Local"},
                 "description": {"en": "A local show.", "es": "Un show local."}, "languages": ["en"],
                 "featured": i in (7, 8), "episodes": [], "hasFeed": False} for i in range(9)]
        ctx.route("**/api/podcasts", lambda route: route.fulfill(json={"podcasts": pods}))
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(f"[more] pageerror: {e}"))
        page.goto(base + "#/radio")
        expect(page.locator(".station")).to_have_count(6)
        expect(page.locator(".more-btn")).to_have_text("Load more (10)")
        if args.shots:
            page.screenshot(path=os.path.join(args.shots, "more-radio.png"), full_page=True)
        page.locator(".more-btn").click()
        expect(page.locator(".station")).to_have_count(16)
        expect(page.locator(".more-btn")).to_have_count(0)
        page.goto(base + "#/podcasts")
        expect(page.locator(".pod-grid-item")).to_have_count(6)
        expect(page.locator(".pod-grid-item .title").first).to_have_text("Show 7")  # featured first
        expect(page.locator(".more-btn")).to_have_text("Load more (3)")
        if args.shots:
            page.screenshot(path=os.path.join(args.shots, "more-podcasts.png"), full_page=True)
        page.locator(".more-btn").click()
        expect(page.locator(".pod-grid-item")).to_have_count(9)
        page.goto(base + "#/")
        page.goto(base + "#/podcasts")
        expect(page.locator(".pod-grid-item")).to_have_count(6)  # short again on the next visit
        # Town Hall with live data (stubbed): next meeting, official recap, meeting in Events
        import datetime as _dt
        soon = (_dt.date.today() + _dt.timedelta(days=5)).isoformat()
        last = (_dt.date.today() - _dt.timedelta(days=7)).isoformat()
        town = lambda tid, name, label: {"id": tid, "name": name, "body": "Town Council", "sourceLabel": label,
            "portal": "https://example.org/portal", "watch": "https://example.org/watch",
            "schedule": {"en": "Most Tuesdays at 6 p.m.", "es": "Casi todos los martes a las 6 p.m."},
            "comment": {"en": "Speak for up to 3 minutes.", "es": "Habla hasta 3 minutos."},
            "upcoming": [{"id": f"{tid}-1", "town": tid, "body": "Town Council", "kind": "", "date": soon,
                          "start": soon + "T23:00:00.000Z", "timeKnown": True, "location": "Council Chambers",
                          "agendaUrl": "https://example.org/agenda.pdf", "minutesUrl": "", "videoUrl": "", "detailUrl": "https://example.org/d", "cancelled": False}],
            "past": [{"id": f"{tid}-0", "town": tid, "body": "Town Council", "kind": "", "date": last, "start": last + "T23:00:00.000Z",
                      "timeKnown": True, "location": "", "agendaUrl": "https://example.org/a0.pdf", "minutesUrl": "", "videoUrl": "https://example.org/v0", "detailUrl": "", "cancelled": False}],
            "recaps": [{"intro": f"The {name} Town Council met on Tuesday and took the following actions:", "source": "official", "sourceLabel": label,
                        "items": [{"text": "Approved the 2027 legislative agenda"}, {"title": "Greenway update", "text": "Received an update on the Bolin Creek Greenway"}],
                        "url": "https://example.org/recap", "posted": (_dt.date.today() - _dt.timedelta(days=30)).isoformat()}] if tid == "carrboro" else []}
        th = {"towns": [town("carrboro", "Carrboro", "Town of Carrboro"), town("chapel-hill", "Chapel Hill", "Town of Chapel Hill")]}
        ctx.route("**/api/townhall", lambda route: route.fulfill(json=th))
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(f"[townhall] pageerror: {e}"))
        page.goto(base + "#/townhall")
        expect(page.locator(".card.meeting.next")).to_be_visible()
        expect(page.locator(".official-label")).to_contain_text("Official recap from the Town of Carrboro")
        expect(page.locator(".recap-list li")).to_have_count(2)
        expect(page.locator(".recap-date")).to_contain_text("Posted")
        expect(page.locator(".card.behind")).to_be_visible()  # recap older than the last meeting: say so
        if args.shots:
            page.screenshot(path=os.path.join(args.shots, "townhall.png"), full_page=True)
        page.locator("[data-group=town][data-value=chapel-hill]").click()
        expect(page.locator(".official-label")).to_have_count(0)  # no recap yet: no AI stand-in
        expect(page.get_by_text("hasn't posted its recap")).to_be_visible()
        page.goto(base + "#/events")
        expect(page.get_by_text("Carrboro Town Council").first).to_be_visible()

        ctx.close()

        browser.close()
    httpd.shutdown()

    if errors:
        print("Console errors:\n  " + "\n  ".join(errors))
        sys.exit(1)
    print("E2E smoke test passed (en + es).")


if __name__ == "__main__":
    main()

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def exercise(page):

    assert "Bricklin" in page.inner_text("#car")
    page.select_option("#province", "Saskatchewan")
    assert "Regina" in page.inner_text("#car")
    page.click("#reset")
    page.fill("#q", "Oshawa")
    assert "Oshawa" in page.inner_text("#car")
    page.select_option("#compare", "1975-bricklin-sv-1")
    assert "Saint John" in page.inner_text("#other")
    page.click("#shareCars")
    page.reload()
    page.wait_for_selector("#work")
    assert "Oshawa" in page.inner_text("#car") and "Saint John" in page.inner_text(
        "#other"
    )
    page.fill("#q", "zznomatch")
    assert not page.is_visible("#car")
    page.click("#reset")
    page.click("#step")
    assert "Frame 1" in page.inner_text("#frame") and "backwards" in page.inner_text(
        "#answer"
    )
    page.click("#still")
    assert "frozen" in page.inner_text("#answer")
    page.click("#forward")
    assert "forwards" in page.inner_text("#answer")
    page.click("#share")
    page.reload()
    page.wait_for_selector("#work")
    assert page.input_value("#rpm") == "270"


def main():
    with ThreadingHTTPServer(
        ("127.0.0.1", 0), partial(Quiet, directory=root / "dist")
    ) as server, sync_playwright() as p:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = p.chromium.launch()
        for width in [1280, 360]:
            page = browser.new_page(viewport={"width": width, "height": 900})
            errors = []
            foreign = []
            page.on("pageerror", lambda e: errors.append(str(e)))

            def route(req):
                if req.request.url.startswith("http://127.0.0.1:"):
                    req.continue_()
                else:
                    foreign.append(req.request.url)
                    req.abort()

            page.route("**/*", route)
            page.goto(f"http://127.0.0.1:{server.server_port}/")
            page.wait_for_selector("#work", timeout=10000)
            assert page.locator("#sources a").count() > 0
            page.screenshot(path=root / f"browser-checks/{width}.png", full_page=True)
            exercise(page)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert not errors and not foreign, (errors, foreign)
            page.close()
        browser.close()
        server.shutdown()


if __name__ == "__main__":
    main()

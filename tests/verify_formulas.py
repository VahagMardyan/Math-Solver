"""Optional UI checks. Requires Playwright with Chromium, independent of the app runtime."""
import os
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / "assets"
MODES = [("distributions", "distKind", 14), ("regression", "fitKind", 9), ("statistics", "statKind", 4)]


def serve(route):
    url = urlparse(route.request.url)
    path = (ASSETS / url.path.lstrip("/")).resolve()
    if path.is_file() and ASSETS in path.parents:
        route.fulfill(path=path)
    else:
        route.abort()


def formulas(page):
    return page.eval_on_selector_all(".formulaBook [data-latex]", "els=>els.map(e=>e.dataset.latex)")


def check(browser, width, lang, mobile):
    ctx = browser.new_context(viewport={"width": width, "height": 800}, is_mobile=mobile, has_touch=mobile)
    errors = []
    page = ctx.new_page()
    page.on("pageerror", lambda error: errors.append(str(error)))
    ctx.route("**/*", serve)
    host = "appassets.androidplatform.net" if mobile else "localhost"
    page.goto("https://" + host + "/index.html")
    page.evaluate("window.MathClipboard={copy(s){window.copiedFormula=s;return true}}")
    page.select_option("#language", lang)
    distinct = set()
    for mode, select_id, expected in MODES:
        page.select_option("#mode", mode)
        keys = page.eval_on_selector_all("#" + select_id + " option", "opts=>opts.map(o=>o.value)")
        assert len(keys) == expected
        for key in keys:
            page.select_option("#" + select_id, key)
            book = page.locator(".formulaBook")
            lead = book.locator(".formulaLead [data-latex]").get_attribute("data-latex")
            assert lead
            assert book.locator("summary").inner_text().strip() == ("Բանաձևեր" if lang == "hy" else "Formulas")
            if not book.locator("details").evaluate("e=>e.open"):
                book.locator("summary").click()
            book.locator(".formulaRow").first.wait_for()
            for tab in book.locator(".formulaTabs button").all():
                tab.evaluate("e=>e.click()")
                assert tab.get_attribute("aria-pressed") == "true"
                page.evaluate("document.fonts.ready")
                rows = formulas(page)
                assert rows[0] == lead and len(rows) > 1
                distinct.update(rows)
                bad = book.evaluate("""book=>[...book.querySelectorAll('.texLine')].filter(e=>{
                    const math=e.querySelector('[data-latex]')
                    return !math || e.scrollWidth>e.clientWidth+1 || math.querySelector('.ML__error,.ML__placeholder')
                }).map(e=>e.textContent)""")
                assert not bad, (key, width, bad)
            book.locator(".formulaLead .copyBtn").evaluate("e=>e.click()")
            assert page.evaluate("window.copiedFormula") == lead
            if key == "normal":
                assert r"\mu" in lead and r"\sigma" in lead and lead.startswith("f(x)=")
                original = formulas(page)
                page.fill("#q_p0", "2.375")
                page.fill("#q_p1", "1.412")
                assert formulas(page) == original
                page.fill("#q_p1", "-1")
                assert page.locator(".labWarning").is_visible() and formulas(page) == original
                page.fill("#q_p1", "1")
            if key in ("poly2", "raw", "weights", "freq", "pair"):
                original = formulas(page)
                page.locator("#example").evaluate("e=>e.click()")
                book.locator(".formulaRow").first.wait_for()
                assert original == formulas(page)
                assert page.locator(".metricPanel").count() > 0
                for panel in page.locator(".metricPanel").all():
                    panel.locator("summary").evaluate("e=>e.click()")
                    panel.locator(".formulaRow [data-latex]").first.wait_for()
    bad = page.evaluate("a=>a.filter(s=>MathLive.validateLatex(s).length)", sorted(distinct))
    assert not bad, bad
    assert not errors, errors
    ctx.close()
    print(lang, width, len(distinct), "distinct symbolic lines passed")
    return distinct


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        mobile = check(browser, 320, "hy", True)
        desktop = check(browser, 1280, "en", False)
        assert mobile == desktop
        browser.close()

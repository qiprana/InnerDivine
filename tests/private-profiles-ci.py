import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = getattr(p, sys.argv[1]).launch()
    page = browser.new_page()
    page.goto("http://127.0.0.1:8765/tests/indexed-vault.html")
    page.wait_for_function("document.body.dataset.testStatus", timeout=120000)
    print(page.locator("#results").inner_text())
    assert page.locator("body").get_attribute("data-test-status") == "passed"
    for path in ["index.html", "affirmations.html", "reflections.html", "why-affirmations.html", "about.html", "acknowledgements.html"]:
        page.goto("http://127.0.0.1:8765/" + path)
        trigger = page.get_by_role("button", name="My Space", exact=True)
        assert trigger.is_visible(), path
        assert not page.locator(".my-space-dialog").is_visible()
        trigger.click()
        assert page.locator(".my-space-dialog").is_visible()
        page.frame_locator(".my-space-dialog iframe").get_by_role("heading", name="My Space", exact=True).wait_for()
        page.get_by_role("button", name="Close My Space").click()
        assert not page.locator(".my-space-dialog").is_visible()
        print("PASS optional navigation", path)
    browser.close()

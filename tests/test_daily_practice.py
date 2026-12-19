"""Browser regressions for InnerDivine using isolated synthetic test data."""
import json
import os
import re
import threading
import unittest
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
BROWSER = os.environ.get("INNERDIVINE_BROWSER", "chromium")
SIZE = os.environ.get("INNERDIVINE_VIEWPORT", "desktop")
VIEWPORT = {"width": 390, "height": 844} if SIZE == "mobile" else {"width": 1440, "height": 900}
ARTIFACTS = ROOT / "test-results" / (BROWSER + "-" + SIZE)
JOURNEY = "innerDivine21DayJourneyV3"
FAVORITES = "innerDivineFavoritesV1"
NOTES = "innerDivineNotesV1"
PERSONAL = "innerdivine.personalizedAffirmations.v1"


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


class DailyPractice(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT)))
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.base = "http://127.0.0.1:" + str(cls.server.server_port)
        cls.pw = sync_playwright().start()
        cls.browser = getattr(cls.pw, BROWSER).launch(headless=True, **({"executable_path": os.environ["INNERDIVINE_BROWSER_PATH"]} if os.getenv("INNERDIVINE_BROWSER_PATH") else {}))

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.server.shutdown()
        cls.server.server_close()

    def setUp(self):
        self.context = self.browser.new_context(viewport=VIEWPORT, accept_downloads=True)
        self.page = self.context.new_page()
        self.errors = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        self.page.on("dialog", lambda dialog: dialog.accept())
        self.page.route("**/*", self.route)
        self.page.set_default_timeout(12000)
        ARTIFACTS.mkdir(parents=True, exist_ok=True)

    def route(self, route):
        request = route.request
        parsed = urlparse(request.url)
        if parsed.netloc != urlparse(self.base).netloc:
            route.abort()
        elif parsed.path.endswith("/affirmations-experience.html"):
            # Isolate the separately supplied large player in storage/navigation
            # tests. Its real file and embedding contract are checked separately.
            route.fulfill(status=200, content_type="text/html", body="<title>Player test fixture</title>")
        elif request.resource_type == "media":
            route.abort()
        else:
            route.continue_()

    def tearDown(self):
        try:
            self.assertEqual([], self.errors, "Uncaught JavaScript errors: " + repr(self.errors))
        finally:
            if not self.page.is_closed():
                try:
                    self.page.screenshot(path=str(ARTIFACTS / (self._testMethodName + ".png")), timeout=5000)
                except Exception:
                    pass
            self.context.close()

    def open(self, fragment="#journey"):
        self.page.goto(self.base + "/affirmations.html" + fragment, wait_until="domcontentloaded")

    def stored(self, key):
        return self.page.evaluate("(key) => JSON.parse(localStorage.getItem(key))", key)

    def assert_journey(self):
        expect(self.page.locator("#journeySection")).to_be_visible()
        expect(self.page.locator("#journeyDayList .journey-day-button")).to_have_count(21)
        expect(self.page.locator("#journeyWords")).not_to_have_text("")
        expect(self.page.locator("#journeyDayTitle")).not_to_have_text("")
        journey = self.stored(JOURNEY)
        self.assertEqual(21, len(journey["sequence"]))
        self.assertEqual(21, len(set(journey["sequence"])))
        return journey

    def select_tab(self, name, target):
        self.page.get_by_role("tab", name=name, exact=True).click()
        expect(self.page.locator(target)).to_be_visible()
        # Content must not land behind either sticky header.
        self.page.wait_for_function(
            """(selector) => {
              const element = document.querySelector(selector);
              const tabs = document.querySelector('#dailyPracticeNav');
              const site = document.querySelector('.site-nav');
              const r = element.getBoundingClientRect();
              const bottom = Math.max(0, tabs.getBoundingClientRect().bottom,
                site ? site.getBoundingClientRect().bottom : 0);
              return r.top >= bottom - 3 && r.top < innerHeight - 40;
            }""", arg=target, timeout=10000
        )

    def test_01_fresh_journey_and_layout(self):
        self.open()
        self.assert_journey()
        expect(self.page.locator("#affirmationTabs [role=tab]")).to_have_count(3)
        expect(self.page.locator("#journeyCount")).to_have_text("0 of 21 days complete")
        self.assertTrue(self.page.evaluate("""() =>
          [...document.querySelectorAll('#affirmationTabs button')].every(el => {
            const r = el.getBoundingClientRect();
            return r.left >= -2 && r.right <= innerWidth + 2 && r.width > 0;
          })"""), "Tabs must fit the viewport")
        self.page.locator("#journeyNext").click()
        expect(self.page.locator("#journeyDayLabel")).to_contain_text("Day 2 of 21")
        self.page.locator("#journeyPrevious").click()
        expect(self.page.locator("#journeyDayLabel")).to_contain_text("Day 1 of 21")

    def test_02_collections_and_search(self):
        self.open("#explore")
        expect(self.page.locator("#universalFeature")).to_be_hidden()
        topics = self.page.locator("#exploreTopics .explore-primary-collections button")
        expect(topics).to_have_count(4)
        self.assertEqual(["universal", "custom", "self", "personal"], topics.evaluate_all("(buttons) => buttons.map(b => b.dataset.topic)"))
        expect(self.page.locator("#universalFeature iframe")).to_have_count(0)
        self.page.locator('[data-topic="custom"]').click()
        expect(self.page.locator("#exploreMatchCount")).to_have_text("10 affirmations")
        self.page.locator('[data-topic="self"]').click()
        expect(self.page.locator("#universalFeature")).to_be_hidden()
        self.page.locator('[data-topic="universal"]').click()
        expect(self.page.locator("#universalFeature")).to_be_hidden()
        expect(self.page.locator("#exploreMatchCount")).not_to_have_text("0 affirmations")
        self.page.locator("#exploreSearch").fill("core")
        expect(self.page.locator("#exploreMatchCount")).not_to_have_text("0 affirmations")
        self.page.locator("#exploreSearch").fill("Divine Alignment")
        expect(self.page.locator("#exploreTitle")).to_contain_text("Divine Alignment")
        self.select_tab("21-Day Journey", "#journeySection")
        self.assert_journey()

    def test_07_shared_practice_history_and_repeats(self):
        self.open("#explore")
        self.page.locator("#exploreSearch").fill("Divine Alignment")
        button = self.page.locator("#exploreComplete")
        button.click()
        expect(button).to_contain_text("Practiced today (1)")
        button.click()
        expect(button).to_contain_text("Practiced today (2)")
        self.assertEqual(2, len(self.stored("innerDivinePracticeLogV1")))
        expect(self.page.locator("#exploreSection #practiceHistory")).to_be_visible()
        self.select_tab("21-Day Journey", "#journeySection")
        expect(self.page.locator("#journeyCount")).to_have_text("0 of 21 days complete")
        self.page.locator("#journeyComplete").click()
        self.page.locator("#journeyComplete").click()
        expect(self.page.locator("#journeyCount")).to_have_text("1 of 21 days complete")
        self.assertEqual(4, len(self.stored("innerDivinePracticeLogV1")))
        expect(self.page.locator("#journeySection #practiceHistory")).to_be_visible()
        self.open("#write")
        expect(self.page.locator("#personalWorkspace #practiceHistory")).to_be_visible()
        self.page.locator("#practiceHistory summary").click()
        expect(self.page.locator("#practiceHistoryList .history-row")).to_have_count(2)
        repeats = self.page.locator("#practiceHistoryList .history-repeat").all_text_contents()
        self.assertEqual(["× 2", "× 2"], repeats)
        self.page.locator("#practiceHistoryList .history-clear").click()
        self.assertEqual([], self.stored("innerDivinePracticeLogV1"))
        self.assertEqual(1, len(self.stored(JOURNEY)["completed"]), "Clearing history must retain journey progress")
        self.page.reload(wait_until="domcontentloaded")
        self.assertEqual([], self.stored("innerDivinePracticeLogV1"), "Cleared history must remain cleared after reload")

    def test_03_completion_persistence_and_reshuffle(self):
        self.open()
        before = self.assert_journey()
        self.page.locator("#journeyComplete").click()
        expect(self.page.locator("#journeyCount")).to_have_text("1 of 21 days complete")
        saved = self.stored(JOURNEY)
        self.assertIn("1", saved["completed"])
        self.page.reload(wait_until="domcontentloaded")
        self.assert_journey()
        expect(self.page.locator("#journeyCount")).to_have_text("1 of 21 days complete")
        if SIZE == "mobile":
            self.page.locator("#journeySidebarToggle").click()
        self.page.locator("#journeyShuffle").click()
        after = self.assert_journey()
        self.assertEqual(before["sequence"][0], after["sequence"][0], "Completed day must not be replaced")
        self.assertEqual(saved["completed"], after["completed"], "Reshuffle must preserve progress")
        self.page.reload(wait_until="domcontentloaded")
        self.assertEqual(after["sequence"], self.assert_journey()["sequence"])

    def test_04_favorites_lists_and_reflections(self):
        self.open()
        self.assert_journey()
        self.page.locator("#journeyFavorite").click()
        expect(self.page.locator("#journeyFavorite")).to_have_attribute("aria-pressed", "true")
        self.page.locator("#journeyLists").click()
        panel = self.page.locator("#journeyFavoritePanel")
        expect(panel).to_be_visible()
        panel.get_by_label("New favorite list name").fill("Regression favorites")
        panel.get_by_role("button", name="Create list", exact=True).click()
        favorites = self.stored(FAVORITES)
        self.assertTrue(any(x["name"] == "Regression favorites" for x in favorites["lists"]))
        self.page.locator("#journeyReflect").click()
        reflection = self.page.locator("#journeyNotesPanel")
        reflection.locator("textarea").fill("A synthetic regression reflection.")
        reflection.get_by_role("button", name="Save reflection", exact=True).click()
        expect(reflection.locator(".reflection-entry")).to_have_count(1)
        self.page.reload(wait_until="domcontentloaded")
        self.assert_journey()
        expect(self.page.locator("#journeyFavorite")).to_have_attribute("aria-pressed", "true")
        self.page.locator("#journeyReflect").click()
        expect(self.page.locator("#journeyNotesPanel")).to_contain_text("A synthetic regression reflection.")
        self.assertEqual(1, len(self.stored(NOTES)))
        self.select_tab("Explore Affirmations", "#exploreSection")
        self.page.locator("#exploreFavoritesButton").click()
        expect(self.page.locator("#exploreResults .explore-result").first).to_be_visible()
        self.page.locator("#exploreListsButton").click()
        self.page.locator("#exploreListsChoices").get_by_role("button", name=re.compile("Regression favorites")).click()
        expect(self.page.locator("#exploreResults .explore-result").first).to_be_visible()

    def test_05_create_save_edit_and_legacy_link(self):
        self.open()
        self.assert_journey()
        self.select_tab("Write Your Own", "#createSection")
        expect(self.page.locator("#personalizedKeyIdea")).to_be_visible()
        self.assertTrue(self.page.evaluate("""() =>
          document.querySelector('#personalizedKeyIdea').compareDocumentPosition(
            document.querySelector('#personalized-library')) & Node.DOCUMENT_POSITION_FOLLOWING
        """))
        self.page.locator("#personalized-situation").fill("A challenging conversation")
        self.page.locator("#personalized-intention").fill("Patience; listen before responding")
        expect(self.page.locator("#personalized-intention")).to_have_value("Patience; listen before responding")
        self.page.locator("#personalized-title").fill("Regression affirmation")
        self.page.locator("#personalized-text").fill("I am grateful for the patience to listen.")
        self.page.locator("[data-pa-save]").click()
        expect(self.page.locator("[data-pa-items] .personalized-item")).to_have_count(1)
        self.assertEqual(1, len(self.stored(PERSONAL)))
        self.open("#my")
        card = self.page.locator("#savedAffirmations .personalized-item")
        expect(card).to_be_visible()
        expect(card).to_contain_text("I am grateful for the patience to listen.")
        card.get_by_role("button", name=re.compile("^Edit")).click()
        self.page.locator("#personalized-text").fill("I am grateful for patient listening.")
        self.page.locator("[data-pa-save]").click()
        expect(card).to_contain_text("I am grateful for patient listening.")
        self.assertEqual(1, len(self.stored(PERSONAL)))

    def test_06_home_entry_points(self):
        self.page.goto(self.base + "/index.html", wait_until="domcontentloaded")
        expect(self.page.locator("header.hero h1")).to_have_text("JoyWithin")
        for fragment in ("start", "journal", "understand", "nourishing", "express"):
            self.assertGreater(self.page.locator('a[href="reflections.html#' + fragment + '"]').count(), 0)
        self.open("#journey")
        self.assert_journey()


    def test_10_reorganized_navigation(self):
        for path in ("index.html", "affirmations.html", "reflections.html", "about.html", "why-affirmations.html", "acknowledgements.html"):
            self.page.goto(self.base + "/" + path, wait_until="domcontentloaded")
            links = self.page.locator(".jw-primary-nav > a:not(.brand)")
            expect(links).to_have_count(3)
            self.assertEqual(["Reconnect", "Explore Within", "My Journal"], links.all_text_contents())
            expect(self.page.locator(".jw-footer-nav a")).to_have_count(4)
            self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth + 2"), path + " must fit viewport")
            if path == "affirmations.html":
                expect(self.page.locator("#exploreSection")).to_be_visible()
                expect(self.page.locator("header.hero h1")).to_have_text("Affirm & Embody")
            if path == "reflections.html":
                expect(self.page.locator("#drStart")).to_be_visible()
                expect(self.page.locator("header.hero h1")).to_have_text("Explore Within")

    def test_11_reconnect_and_journal(self):
        self.page.goto(self.base + "/index.html", wait_until="domcontentloaded")
        self.page.locator(".jw-four-needs [data-need=reconnect]").click()
        expect(self.page.locator("#drStart")).to_be_visible()
        self.page.locator("[data-jw-journal]").click()
        expect(self.page.locator("#drJournal")).to_be_visible()
        self.page.locator("#jwJournalTitle").fill("Test journal entry")
        self.page.locator("#jwJournalText").fill("A moment to myself.")
        self.page.locator("#jwJournalSave").click()
        expect(self.page.locator("#drSavedEntries")).to_contain_text("A moment to myself.")
        self.page.reload(wait_until="domcontentloaded")
        expect(self.page.locator("#drSavedEntries")).to_contain_text("Test journal entry")
        self.page.goto(self.base + "/reflections.html#explore", wait_until="domcontentloaded")
        self.page.locator("#drReader textarea").fill("A guided insight.")
        self.page.locator("#drReader").get_by_role("button", name="Save reflection", exact=True).click()
        self.page.locator("[data-jw-journal]").click()
        expect(self.page.locator("#drSavedEntries")).to_contain_text("A guided insight.")
        self.page.goto(self.base + "/reflections.html#write", wait_until="domcontentloaded")
        self.page.locator("#drFreeWriting").fill("Release only.")
        self.page.locator("#drRelease").click()
        expect(self.page.locator("#drFreeWriting")).to_have_value("")
        self.page.locator("[data-jw-journal]").click()
        expect(self.page.locator("#drSavedEntries")).not_to_contain_text("Release only.")

    def test_12_four_needs_and_inner_parts(self):
        self.page.goto(self.base + "/index.html", wait_until="domcontentloaded")
        expect(self.page.locator(".jw-four-needs .jw-path-link")).to_have_count(4)
        self.page.locator(".jw-four-needs [data-need=understand]").click()
        expect(self.page.locator("#drUnderstand")).to_be_visible()
        expect(self.page.locator('.jw-need-tabs [data-area=understand]')).to_have_attribute("aria-current", "page")
        self.page.locator("#drUnderstand a[href='#parts']").click()
        expect(self.page.locator("#jwPartsReader textarea")).to_be_visible()
        expect(self.page.locator("#jwPartsReader textarea")).to_have_count(1)
        self.page.locator("#jwPartsReader textarea").fill("A synthetic example of noticing an inner part.")
        self.page.locator("#jwPartsReader").get_by_role("button", name="Save reflection", exact=True).click()
        self.page.locator("#jwPartsReader").get_by_role("link", name="View my journal").click()
        expect(self.page.locator("#drSavedEntries")).to_contain_text("A synthetic example of noticing an inner part.")
        self.page.locator('.jw-need-tabs [data-area=nourishing]').click()
        expect(self.page.locator("#drNourishing")).to_be_visible()
        self.page.locator('#drNourishing a[href="#nourish"]').click()
        expect(self.page.locator("#nourishPaths .nourish-path")).to_have_count(8)
        self.page.locator('.jw-need-tabs [data-area=express]').click()
        expect(self.page.locator("#drExpress")).to_be_visible()
        expect(self.page.locator('#drExpress a[href="#write"]')).to_be_visible()

    def test_08_nourishing_wisdom_paths(self):
        self.page.goto(self.base + "/reflections.html#nourish", wait_until="domcontentloaded")
        expect(self.page.locator("#nourishPaths .nourish-path")).to_have_count(8)
        self.assertEqual(129, self.page.evaluate("window.INNERDIVINE_NOURISH.dimensions.reduce((n,d)=>n+d.cards.length,0)"))
        for path in ("body", "breath", "emotions", "mind", "intellect", "self"):
            self.page.locator('#nourishPaths [data-path="' + path + '"]').click()
            reader = self.page.locator("#nourishReader")
            expect(reader.locator(".nourish-verse")).to_be_visible()
            expect(reader.locator(".nourish-iast")).not_to_have_text("")
            expect(reader.locator(".nourish-list li").first).to_be_visible()
            self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth + 2"), path + " must fit viewport")
            if path == "body":
                self.page.get_by_role("button", name="Ayurvedic awareness", exact=True).click()
                expect(reader.locator(".dr-question")).not_to_have_text("")
                direct = self.page.url
                self.page.reload(wait_until="domcontentloaded")
                expect(reader.locator(".nourish-source")).to_be_visible()
                self.assertEqual(direct, self.page.url)
                reader.locator("textarea").fill("Synthetic wisdom reflection.")
                reader.get_by_role("button", name="Save reflection", exact=True).click()
                expect(reader).to_contain_text("Synthetic wisdom reflection.")
            self.page.locator("#nourishBack").click()
        self.page.locator('#nourishPaths [data-path="wisdom"]').click()
        expect(self.page.locator("#drExploreCount")).to_have_text("18 reflection prompts")
        expect(self.page.locator("#drReader .gita-verse")).to_be_visible()
        self.page.goto(self.base + "/reflections.html#write", wait_until="domcontentloaded")
        expect(self.page.locator("#drFreeWriting")).to_be_visible()
        self.page.locator("[data-jw-journal]").click()
        expect(self.page.locator("#drSavedEntries")).to_contain_text("Synthetic wisdom reflection.")

    def test_09_nourishing_reconnect_and_new_frame(self):
        self.page.goto(self.base + "/reflections.html#nourish", wait_until="domcontentloaded")
        self.page.locator('#nourishPaths [data-path="awareness"]').click()
        expect(self.page.locator("#nourishPractices .nourish-path")).to_have_count(14)
        self.page.locator("#nourishPractices .nourish-path").first.click()
        expect(self.page.locator("#nourishPractices")).to_contain_text("Step 1 of 3")
        self.page.get_by_role("button", name="Continue →", exact=True).click()
        expect(self.page.locator("#nourishPractices")).to_contain_text("Step 2 of 3")
        self.page.get_by_role("button", name="Continue →", exact=True).click()
        self.page.get_by_role("button", name="Finish", exact=True).click()
        expect(self.page.locator("#nourishPractices .nourish-path")).to_have_count(14)
        self.page.goto(self.base + "/reflections.html#journey", wait_until="domcontentloaded")
        expect(self.page.locator("#drJourney")).to_be_visible()
        self.assertEqual("4px", self.page.locator("#drJourneyReader .dr-card").evaluate("(el) => getComputedStyle(el).borderTopWidth"))
        self.open("#journey")
        expect(self.page.locator("#journeyReader")).to_be_visible()
        self.assertEqual("4px", self.page.locator("#journeyReader").evaluate("(el) => getComputedStyle(el).borderTopWidth"))


if __name__ == "__main__":
    unittest.main(verbosity=2)

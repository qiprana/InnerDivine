# InnerDivine regression checks

Run before approving any Daily Practice or Home change. These tests launch real
Playwright browsers against the repository's static files, with isolated synthetic
test data and no access to a user's browser storage.

## Run locally

    python -m pip install playwright==1.51.0
    python -m playwright install chromium webkit
    python -m unittest discover -s tests -p 'test_*.py' -v

Set INNERDIVINE_BROWSER=webkit to test the Safari engine, or
INNERDIVINE_VIEWPORT=mobile to test a 390-pixel mobile viewport.

## Coverage

- Uncaught JavaScript exceptions, fresh load, 21 unique journey days and populated words.
- Three tab destinations, sticky-header landing and viewport fit.
- Gratitude and Self-Affirmations collections, all seven and twelve original cards, search.
- Completion and progress across reload, reshuffle preserving completed days.
- Favorites, named lists, reflections, and persistence across reload.
- Personalized guidance before creation, save and edit, and legacy saved-affirmation links.
- Home heading and entry-point links.
- Original player embedding and file presence. The large embedded player is isolated in these
  tests; actual audio/video playback, Safari compatibility and PDF export/restore still
  require dedicated functional checks.

The GitHub Actions workflow runs on preview pushes, working branches named
innerdivine-*, and pull requests targeting preview or main. It captures screenshots
for desktop/mobile Chromium and WebKit. A passing workflow is a prerequisite for
future promotion decisions; it does not itself change Cloudflare's automatic
deployment settings or repository branch protection. Review failures and screenshots
before approving changes. Never merge a failing build.

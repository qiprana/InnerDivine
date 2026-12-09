# Private profiles: implementation and release checklist

Branch: private-profiles. Never merge to preview or main without explicit approval.
Use synthetic data until browser tests and privacy review pass.

| Phase | Issue | Current evidence |
|---|---|---|
| 1. Storage foundation | #3 | IndexedDB prototype, lock transaction abort, isolated browser tests committed; runtime verification pending |
| 2. Guest-first UI | #4 | Standalone My Space screen exists; navigation/dialog integration pending |
| 3. Persistent session | #5 | Pending; memory-only key, persistent shell design |
| 4. Data service | #6 | Pending; existing pages still use legacy localStorage |
| 5. Guest save | #7 | Pending; preserve draft until successful committed transaction |
| 6. Privacy and diagnostics | #8 | Read-only report and encrypted dump committed; full integration pending |
| 7. Accessibility/release | #9 | Pending; all gates must pass |

## Acceptance matrix

- Storage: two profiles, correct/incorrect passphrases, reload/reopen, ciphertext only, fresh IV, duplicate restore, tamper, stale concurrent write, lock during save, quota/transaction failure, blocked database upgrades.
- Guest UI: home and public content load without login; optional My Space; cancel/escape and focus restoration; no accidental guest persistence; original layout and player preserved.
- Session: navigation across every practice page retains correct active profile; refresh/close locks; timed lock with warning and unsaved-draft handling; switch never shows previous profile; cross-tab changes invalidate stale sessions.
- Data: create/read/update/delete and reload for personal affirmations, favorites, collections, journey, reflections, emotions and preferences; no direct plaintext writes to localStorage or sessionStorage.
- Guest save: preserve draft on open/cancel; unlock or create then commit exactly once; wrong passphrase, failed save and switching never lose draft or claim success.
- Backup: encrypted download, restore on fresh browser, wrong passphrase/tamper/duplicate rejection, explicit restore conflicts, passphrase change, confirmed deletion, no plaintext in exports.
- Accessibility: keyboard, focus, screen-reader labels, 48px targets, mobile at 320/375/768 widths, 200% zoom, readable contrast, text sizes, Safari/Chrome/Firefox and original player regression.
- Diagnostics: no writes to live DB, no secrets or names in redacted report, encrypted dump explicitly confirmed, missing DB handled, no automatic upload.
- Release: CI evidence for each browser, manual Safari checks, branch preview validation and user approval.

## How to run the current storage suite

Open /tests/indexed-vault.html on the private branch preview (HTTPS). It creates randomly named temporary databases, uses synthetic values, and deletes them afterward. Read the PASS/FAIL lines. Do not treat a syntax check as a passed browser test.

## Troubleshooting

Open /db-diagnostics.html on exactly the same origin/browser profile as the application. Check database, then download the redacted diagnostic report. This excludes personal data, names, IDs, salts and ciphertext. Storage estimates are origin-wide, not exact DB file sizes.

For advanced troubleshooting, download the encrypted database dump after confirmation. It includes all encrypted records plus visible profile names and IDs, so keep it private. It is not the ordinary per-profile backup format. Do not upload to GitHub issues or share passphrases/keys. Individual encrypted backups are restored using My Data & Privacy.

Chrome: DevTools > Application > IndexedDB > InnerDivineDB > profiles. Safari: enable developer features in Settings > Advanced; Develop > Show Web Inspector > Storage > IndexedDB. UI labels vary by version. Refresh the inspector after a write. Inspect only, do not clear or edit live data. Capture error names and reproduction steps without journal text.

On a save failure, keep the page open and preserve the draft. Check quota and persistent-storage status, close competing tabs if database upgrade blocked, and export a safe backup before attempting repairs. Never delete browser data as the first troubleshooting step.

Known gaps: runtime suite not executed in this session; full app still not integrated; legacy data unchanged; current prototype uses passphrase-derived AES-GCM encryption with no recovery key. The branch is not approved for sensitive data.

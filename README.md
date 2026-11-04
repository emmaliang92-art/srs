# 学中文 Mandarin SRS

Spaced-repetition Mandarin flashcards (FSRS-5, Again/Good). A single-page offline web app with sync through
Firebase Realtime Database.

Live: https://emmaliang92-art.github.io/srs/

- `index.html` is the whole app (styles, 307 notes and code inlined). It is **generated** from the
  `mandarin-srs` project: edit `mandarin-srs/pwa/*` or `mandarin-srs/decks/*` and run
  `powershell -ExecutionPolicy Bypass -File mandarin-srs\tools\build-pwa.ps1`.
- `sw.js` is the offline cache. **Bump `APP_VERSION` (pwa/app.js) and `CACHE_VERSION` (pwa/sw.js) together on every update**
  (strings like `'1.1'`: major `X.0` or minor `1.X`), and add a `CHANGELOG` entry in `pwa/app.js`. The changelog
  feeds Settings → Version and the "what's new" pop-up shown once after an update.
- `database.rules.json` holds the Realtime Database rules (paste them into Firebase → Realtime Database → Rules).

Data is stored on the device first (localStorage) and synced under `users/{uid}` when online. Each card keeps
its own review history; when two devices disagree, the most recently reviewed copy wins. A backup is
taken daily on the device (5 days) and in the cloud (7 days); restore from Settings → Backup & restore.

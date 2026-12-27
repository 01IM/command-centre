# Command Centre: notes for Claude

These notes are for any Claude session working on this repo, whether in Claude Code or the claude.ai chat. The owner moves between the two, so **this file is the shared memory**. Update the "Recent changes" log whenever you push.

This repo is **public**. Never write personal data into it, including this file: no names, emails, phone numbers, addresses, calendar links, keys, tokens or passwords. Personal details live only in each user's own settings on their devices, synced end-to-end encrypted.

## What the app is
A free personal dashboard covering meetings, to-dos, plans, weather, prayer times, goals, finances, a files vault, document expiry dates, travel (trips and flights), Fitbit sleep and heart rate, notes, a Rubik's cube timer and an Overwatch season countdown.
- **Windows app:** Tauri 2 (Rust shell in `src-tauri/`) wrapping the plain HTML/CSS/JS in `web/`. It runs on the owner's HP Victus laptop.
- **iPhone/iPad:** the same `web/` folder as a PWA on GitHub Pages: https://01im.github.io/command-centre/
- **Everything must stay free:** Open-Meteo (weather and city search), Aladhan (prayer times), Google Health API (Fitbit), ICS/CalDAV calendars, Supabase free tier (sync), GitHub Actions and Pages.

## How the owner likes to work (important)
- **Show screenshots before pushing.** Make the change, screenshot it (laptop and phone sizes where relevant), wait for "push", then commit and push. If the owner explicitly says "push" up front, push directly.
- **Never change the Home layout or widget arrangement unless asked.** The same goes for anything else the owner has already settled.
- When asked for design options, show several mock-ups as screenshots, and don't apply any of them until the owner picks one.
- Keep replies short and direct. After pushing, reply straight away; don't wait for the ~4-minute Windows build.
- **Keep it light on GPU, CPU and RAM.** No shadows, blur, backdrop-filter, gradient text, animated backgrounds or spinning weather effects. Animations pause when the window is hidden (`html.idle`). The owner checks GPU usage in Task Manager.
- Temperatures in °C, distances in km.
- **Never send emails** on the owner's behalf.
- Rejected ideas (don't suggest them again unless asked):
  - an app lock or PIN
  - loading the UI remotely to avoid reinstalls
  - Spotify-, Instagram- or Claude-style redesigns
  - a smoothed heart-rate graph (keep the original sparkline)
  - a time `<select>`; keep `type=time` with `step=900`

## Commits
- Author: `01IM <01IM@users.noreply.github.com>`. Never use a personal email.
- End each message with:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  ```
  (plus a `Claude-Session:` line when the session provides one).
- **Bump `VERSION` in `web/sw.js` on every web change** (`cc-vNN`) so iPhones and iPads pick up the update.
- Delete temporary test files from `web/` (e.g. `_fl.csv`, `_th.csv`, `_pv/`) before committing.

## Build and deploy
- Pushing to `main` triggers two workflows:
  - `deploy-web.yml` publishes `web/` to the `gh-pages` branch, which serves the PWA.
  - `build-windows.yml` builds the installer with tauri-action, publishes release `v1.0.0-buildN`, and **deletes every older release and tag**.
- **Local dev (Claude Code on the laptop):**
  - Run the web version with `cd web && python -m http.server 8765` and open http://localhost:8765. The web build stands in for iPad/iPhone (`isApp()` is false).
  - Run the desktop app with `cargo tauri dev` from the repo root. That needs Rust and the Tauri CLI; if they're missing, ask before installing.
- Don't change the Tauri `identifier` (`com.imranali.commandcentre`) or the IndexedDB name in `store.js`. Changing either wipes everyone's local data.

## Code map (`web/js/`)
- `app.js`: everything UI.
  - Views: `VIEWS` and `VIEW_RENDER`. Rendering: `render()`/`doRender()`. Event wiring: `bindView()`. Forms: `openForm()`. Startup: `start()`.
  - `deviceType()` returns desktop, tablet or phone. `HIDDEN_ON` hides files/weather/prayer/cube on phone and files/weather/prayer on tablet.
  - `hasFeature(f)` also respects the user's `widgets` setting.
  - `migrateExisting()` gives installs that predate the generic version the owner's original defaults, so they never see the welcome screen.
- `welcome.js`: first-run onboarding.
  - Steps: name (required), location (required, city search), photo, calendars, widgets and world clocks.
  - Static graphics only.
- `places.js`: Open-Meteo city search (`cityPicker`), plus currency and prayer-method defaults by country.
- `store.js`: IndexedDB state.
  - Collections are listed in `COLLECTIONS`. Settings use `setSetting`. Device-only values use `kvGet`/`kvSet`.
  - `publicSettings()` controls what goes into backups.
- `sync.js`: Supabase sync, AES-GCM encrypted with the user's passphrase. Only keys in `SYNC_SETTINGS` sync.
  - **Secrets never sync:** the CalDAV password (`calsecret:<id>`), the Google client secret and tokens.
- `services.js`: weather, prayer times, `loc()` / `DEFAULT_LOCATION`, Overwatch `DEFAULT_SEASONS`.
- `integrations.js`: calendars (ICS and CalDAV, CalDAV refreshes every 6 h), Fitbit through Google Health (full 24 h heart rate compressed to per-minute averages), Microsoft To Do (hidden).
- `holidays.js`: Kuwait fixed holidays and Islamic (Umm al-Qura) holidays worked out on the device. `setHolidayRegion('KW' | 'islamic' | 'none')`, with per-month moon-sighting shifts in `hijriShifts`.
- `layout.js`: Home grid editor. Laptop can move and resize widgets; phone and tablet can only move them. Layouts are saved per device type.
- `titlebar.js`: custom Windows title bar.
  - App icon on the left, a date·time·sync pill in the middle, round window buttons flush in the top-right corner.
  - Needs `decorations:false` in `tauri.conf.json`.
- `net.js`: `netFetch` (Rust `net_request` in the app, `fetch` on the web). `caldav.js`, `ical.js`, `oauth.js`, `vault.js` (Files), `cube.js`, `visuals.js` (clocks, weather art), `crypto.js`.
- `styles.css`: the "Midnight" theme (navy `#060a14`, indigo `#7c93ff`, teal `#2dd4bf`, bundled Inter font). Later sections override earlier ones, so append rather than rewrite.

## Settings keys worth knowing
- `displayName`, `onboarded`
- `location {name,label,lat,lon,tz,country,cc}`
- `worldClocks [{name,tz}] ×3`
- `widgets {weather,prayer,health,budget,files,cube,overwatch}`
- `holidayRegion`, `currency`, `prayerMethod`, `calendars`
- `homeLayout_desktop|tablet|phone`, `hijriShifts`

## Testing
- The cloud chat sessions used Playwright with Chrome and mocked APIs: routes for open-meteo, aladhan, calendar ICS, Google Health and the geocoding API.
- Check at laptop size (1536×824) and iPhone size (402×874), and iPad where relevant.
- After any change to settings or migration, confirm that an "existing install" still skips the welcome screen and keeps its clocks and location.

## Features and behaviour already decided (keep them)
- **To-do**
  - Recurring tasks (daily, weekly, or Mon–Thu) sit at the bottom of the list.
  - A finished recurring task disappears for the day and comes back the next day.
  - The "recurring" checkbox only shows while adding a task.
- **Calendar**
  - Manual meetings carry a tag (suggested from calendar names and past tags) and an optional Zoom link. They're added from the Calendar page, not Home.
  - Holidays show as "Holiday", with an "Upcoming holidays" list covering 5 years.
  - The calendar refresh button is in Settings → Calendars only.
  - Plan and meeting times move in 15-minute steps.
- **Phone Home:** a small expand icon on Meetings today. No cube timer on the phone.
- **Travel**
  - Trips are one big list (not grouped by year). Country names are written in full (UK → United Kingdom). Cities and trip reasons are clickable filters, all in the same colour.
  - Country drop-down: countries you've visited come first.
  - Flights tab: an Upcoming flights section, a small "+" to import a myFlightradar24 CSV (there's no API), and aircraft types grouped by family.
- **Overwatch:** mid-season shows as "Season N (Midseason)". There's no battle-pass note. The icon is a user image stored in kv `owIcon`.
- **Fitbit widget:** shows only "updated", not the check time. It refreshes hourly.
- **Settings (laptop):** three columns of cards at their natural height; the last card in each column stretches. Controls and tabs are evenly spaced.
- **Footer:** small "Made by Claude" and "GitHub" (links to the repo).

## Recent changes (newest first)
- Vault files upload faster and resume: `syncFiles` uploads 3 at a time, saves its progress (`_files` rows, `sync:knownFiles`/`haveFiles`) every 10 files so an interrupted sync carries on instead of starting over, skips a failed file and retries it next time, and Settings shows "files: X of Y uploaded" (`status.filesProgress`).
- Sync no longer looks stuck: the last error stays visible while retrying, automatic retries back off (1, 2, 4, 8, then 10 min; "Sync now" bypasses), an attempt the watchdog gave up on stops at its next step, and download progress (`sync:since`) is saved before uploading.
- Sync can't hang: every step is watched (90 s) and named in the error, failed IndexedDB saves reject (`onabort`), and vault files sync separately after the data (`runFiles`, queue in kv `sync:pendingFiles`).
- Sync requests time out (45 s, files 10 min) and retry instead of hanging forever; clearer message when Supabase can't be reached.
- Keep-awake job: `.github/workflows/keep-awake.yml` contacts Supabase every other day so the free project doesn't pause. Uses the repo secrets `SUPABASE_URL` and `SUPABASE_ANON_KEY`; never write either in the repo.
- 1742ea3: Shareable app.
  - Welcome screen, Clocks & location (city search, 3 world clocks), Widgets & extras toggles, holiday regions.
  - Existing installs migrated unchanged. Personal wording removed. Even spacing for controls and tabs.
- 5347cd9: Times in 15-minute steps, country drop-down with visited countries first, app icon as the title-bar logo.
- ba9a8ac: Upcoming flights section.

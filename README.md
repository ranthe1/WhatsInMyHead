# מה שיש לי בראש

A private daily life tracker with an end-of-day journal, for iPhone. The whole app is in Hebrew and laid out right-to-left.

## What it does

- **Daily check-in**: your own trackers, of two kinds:
  - **Yes / no** checkmarks, e.g. *Worked out*, *Meditated*
  - **Amounts** with a +/− stepper or typed value, e.g. *Spanish: 30 min*, *Water: 6 glasses*

  Add, rename, reorder or remove them under Settings → *Edit trackers* (or *Edit* on the Today screen). Removing a tracker hides it but keeps its history. It starts with *התאמנתי* (yes/no) and *ספרדית* (minutes, ±15).
- **Mood**: not a scale but options; one per day: 😁 יום טוב · 🤓 ראש בוגר · 😕 לא משהו · 🤯 הזיה · 🙄 שעמום · 🫩 עייף · 💩 חרא · 😡 מתסכל · 👑 מצוין. The Journal shows each day's mood on the calendar and a monthly count.
- **End-of-day journal**: free writing that saves as you type, plus photos and place. The same page lets you fix the checkmarks for any past day.
- **Day switch**: the app's day changes at 6:00 by default, not midnight, so writing at 1 AM goes to the day you lived. Between midnight and the switch, Today shows a note ("עדיין יום שבת…"). It's adjustable in Settings → יום (00:00–12:00).
- **Journal tab**: a month calendar showing each day's mood emoji (a dot marks days with only checkmarks), monthly stats per tracker (*Worked out 12 of 28 days*, *Spanish 6h 30m on 9 days*), every logged day, and search.
- **Evening reminder** (native app only): one notification at a time you choose, skipped on days you've already journaled.
- **Privacy**: everything stays on the phone (SQLite plus a photos folder). Settings exports everything as a CSV spreadsheet (one row per day, one column per tracker, plus mood, place and journal text) that opens in Excel, Numbers or Google Sheets.

## Hebrew & RTL

- Every string is written in gender-neutral Hebrew (first person like *התאמנתי*, infinitives, or impersonal phrasing).
- Dates use the `he-IL` locale and weeks start on Sunday (א׳).
- RTL is forced natively with the `expo-localization` config plugin (`forcesRTL`). In Expo Go, which ignores that setting, `src/app/_layout.tsx` calls `I18nManager.forceRTL` and reloads once on first launch.

Palette ("relaxing, dark", always dark): espresso browns `#1E1712` / `#2A211A`, beige text `#E8DCC6`, leaf green `#A3C293` for actions, and the silvery grey-green of זוטא לבנה `#A9B3A2` for secondary buttons.

Fonts: **Drugulin CLM Bold** (Culmus, GPL-2) for titles and **Miriam Libre** (OFL) for everything else. See `assets/fonts/README.md`.

## The web app (main way to use it)

The app runs in Safari and installs to the iPhone home screen. It's free, with no App Store and no computer needed after setup.

- **Install on iPhone:** open the site in Safari, tap Share, then *Add to Home Screen*. It opens full-screen with its own icon and works offline.
- **Automatic backup (recommended):** Settings → *גיבוי אוטומטי ל-GitHub*. The app saves everything (photos included) to `whatsinmyhead-backup.json` in a **private** repo you choose, about 15 seconds after each change and when you leave the app. Every save is a commit, so the repo keeps the full history. It needs a fine-grained token with *Contents: read and write* on that one repo, stored only on the phone. Public repos are refused, and an empty, freshly installed app never overwrites an existing backup; it offers to restore it instead.
- **Data:** stored in the browser on that phone (IndexedDB, with photos resized to at most 1600px). Settings → *שמירת גיבוי מלא* saves one file with everything, photos included. *שחזור מגיבוי* restores it. Deleting the home-screen icon or clearing Safari's website data deletes the journal, so turn on the automatic backup.
- **Export:** Settings → *ייצוא לטבלה (אקסל)* creates a CSV spreadsheet (UTF-8 with BOM, so Hebrew shows correctly in Excel).
- **Not in the web version:** reminders, and GPS place lookup (turning coordinates into a city name would need an outside service). You type the place yourself.

### Hosting (free)

- **GitHub Pages:** `.github/workflows/deploy-web.yml` builds and publishes on every push to `main`. Set it up once under Settings → Pages → Source: *GitHub Actions*. The site is `https://<user>.github.io/WhatsInMyHead/`. Free Pages requires a **public** repo. The repo contains only code; your journal never leaves your phone.
- **Netlify** (works with a private repo): connect the repo at netlify.com and `netlify.toml` supplies the settings.

### Build it yourself

```bash
npm install
npm run build:web                                    # → dist/, served from /
WEB_BASE_URL=/WhatsInMyHead npm run build:web        # → dist/, served from /WhatsInMyHead/
```

## Native iPhone app (optional, not in use)

The same code still builds as a native iOS app (SQLite, reminders, GPS). You can run it in **Expo Go** with `npx expo start`, or, with an Apple Developer account, `npx eas-cli@latest build --platform ios`.

## Code map

| Path | What |
| --- | --- |
| `src/app/(tabs)/index.tsx` | Today: check-in, mood, journal call-out |
| `src/app/(tabs)/journal.tsx` | Calendar, monthly stats, history and search |
| `src/app/(tabs)/settings.tsx` | Trackers link, reminder time, export |
| `src/app/trackers.tsx` | Add, edit, reorder and remove trackers |
| `src/app/entry/[date].tsx` | One day: check-in, mood, writing, photos, place |
| `src/components/trackers.tsx` | The checkmark and stepper rows |
| `src/lib/db.ts` / `db.web.ts` | Storage: SQLite (native) and IndexedDB (web), same API |
| `src/lib/backup.web.ts` | Full backup and restore (web) |
| `src/lib/cloud-backup.web.ts` | Automatic backup to a private GitHub repo |
| `scripts/build-web.js` | Web build: PWA tags, manifest, offline service worker |
| `scripts/make-icons.py` | App icons from `assets/icon-logo.png` (hair and beard from the oil-pastel portrait) |
| `src/lib/reminders.ts` | Evening notifications |
| `src/constants/theme.ts` | Colours and mood scale |

# מה שיש לי בראש

A private daily life tracker with an end-of-day journal, for iPhone. The whole app is in Hebrew and laid out right-to-left.

## What it does

- **Daily check-in**: your own trackers, of two kinds:
  - **Yes / no** checkmarks, e.g. *Worked out*, *Meditated*
  - **Amounts** with a +/− stepper or typed value, e.g. *Spanish: 30 min*, *Water: 6 glasses*

  Add, rename, reorder or remove them under Settings → *Edit trackers* (or *Edit* on the Today screen). Removing a tracker hides it but keeps its history. It starts with *התאמנתי* (yes/no) and *ספרדית* (minutes, ±15).
- **Mood**: one tap, five levels.
- **End-of-day journal**: free writing that saves as you type, plus photos and place. The same page lets you fix the checkmarks for any past day.
- **Journal tab**: a month calendar coloured by mood (a dot marks days with checkmarks), monthly stats per tracker (*Worked out 12 of 28 days*, *Spanish 6h 30m on 9 days*), every logged day, and search.
- **Evening reminder**: one notification at a time you choose, skipped on days you've already journaled. Tapping it opens that day.
- **Privacy**: everything stays on the phone (SQLite plus a photos folder). Settings exports everything as a CSV spreadsheet (one row per day, one column per tracker, plus mood, place and journal text) that opens in Excel, Numbers or Google Sheets.

## Hebrew & RTL

- Every string is written in gender-neutral Hebrew (first person like *התאמנתי*, infinitives, or impersonal phrasing).
- Dates use the `he-IL` locale and weeks start on Sunday (א׳).
- RTL is forced natively with the `expo-localization` config plugin (`forcesRTL`). In Expo Go, which ignores that setting, `src/app/_layout.tsx` calls `I18nManager.forceRTL` and reloads once on first launch.

Palette: Etruscan Red `#C55347`, Ecru `#C2AE93`, Madder Brown `#762C19`, Taupe Brown `#7A4456`.

## Run it on your iPhone (quickest)

1. Install **Expo Go** from the App Store.
2. On a computer with Node 20+:
   ```bash
   npm install
   npx expo start
   ```
3. Scan the QR code with the iPhone camera. The phone and computer need to be on the same Wi-Fi; otherwise use `npx expo start --tunnel`.

Data entered in Expo Go lives inside Expo Go. For a real install with its own icon and storage, use `npx eas-cli@latest build --profile preview --platform ios` (requires an Apple Developer account), or `npx expo run:ios --device` on a Mac with Xcode.

## Code map

| Path | What |
| --- | --- |
| `src/app/(tabs)/index.tsx` | Today: check-in, mood, journal call-out |
| `src/app/(tabs)/journal.tsx` | Calendar, monthly stats, history and search |
| `src/app/(tabs)/settings.tsx` | Trackers link, reminder time, export |
| `src/app/trackers.tsx` | Add, edit, reorder and remove trackers |
| `src/app/entry/[date].tsx` | One day: check-in, mood, writing, photos, place |
| `src/components/trackers.tsx` | The checkmark and stepper rows |
| `src/lib/db.ts` | SQLite schema, migrations and queries |
| `src/lib/reminders.ts` | Evening notifications |
| `src/constants/theme.ts` | Colours and mood scale |

# Daybook

A small, private journal for iPhone. One page per day, a prompt to get you started, and a gentle reminder each evening.

## What it does

- **Today**: the day's prompt (tap *Another* to swap it), a one-tap mood, a preview of today's page, and an "on this day" memory from a year, a month or a week ago.
- **Writing page**: free writing that saves as you type, plus mood, photos (library or camera) and place (GPS turned into "City, Country", or typed by hand).
- **Journal**: a month calendar coloured by mood, the list of that month's pages, and search across everything.
- **Reminders**: one local notification a day at the time you choose. Each reminder shows *that day's* prompt and is skipped on days you've already written. Tapping it opens the day's page.
- **Prompts**: about 185 hand-written prompts in 9 themes, each of which you can switch off in Settings.
- **Privacy**: everything is stored on the phone (SQLite plus a photos folder). There is no account or server. Settings → *Export as JSON* gives you a copy of your writing.

## Run it on your iPhone (quickest)

1. Install **Expo Go** from the App Store.
2. On a computer with Node 20+:
   ```bash
   npm install
   npx expo start
   ```
3. Scan the QR code with the iPhone camera. The phone and computer need to be on the same Wi-Fi; otherwise use `npx expo start --tunnel`.

Expo Go is fine for trying the app, but the journal lives inside Expo Go's sandbox while you're using it that way.

## Install it as a real app

To get Daybook on your home screen with its own icon and storage, build it with EAS:

```bash
npx eas-cli@latest build --profile preview --platform ios
```

This requires an Apple Developer account. Alternatively, with a Mac and Xcode, plug in the phone and run `npx expo run:ios --device`.

## Code map

| Path | What |
| --- | --- |
| `src/app/(tabs)/index.tsx` | Today screen |
| `src/app/(tabs)/journal.tsx` | Calendar, list and search |
| `src/app/(tabs)/settings.tsx` | Reminder time, prompt themes, export |
| `src/app/entry/[date].tsx` | The writing page |
| `src/data/prompts.ts` | All prompts and the daily-pick logic, so add your own here |
| `src/lib/reminders.ts` | Schedules one notification per day, 60 days ahead |
| `src/lib/db.ts` | SQLite schema and queries |
| `src/lib/photos.ts` | Copies photos into app storage |

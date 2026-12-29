# Activity Tracker

A calm, mobile-first daily activity tracker to help you remember tasks, recurring routines, and upcoming events.

## Features
- **Today view:** Progress bar, category filter chips, and clear **Overdue**, **Up next**, and **Completed** sections.
- **Upcoming view:** Interactive 7-day strip with activity dots and chronological groups.
- **Quick add bottom sheet:** Time presets (*In 30m*, *In 1h*, *Tonight 8 PM*, *Tomorrow 9 AM*), repeat rules (*Daily*, *Weekdays*, *Weekly*, *Monthly*), reminders, categories, priority, and notes.
- **Reliable reminders:** In-app alert banner + browser notifications while open, plus one-tap **Add to Calendar (`.ics`)** download so your phone’s native Calendar app alerts you even when the browser is closed.
- **Installable (PWA):** Open the live link on your phone and tap **Add to Home Screen**.
- **Light / Dark / Auto theme** + **JSON backup export/import**.

## Moving to Google Cloud (NestJS + Firestore) Later
All persistence is isolated behind the `ActivityStore` interface in [`src/services/activityStore.ts`](./src/services/activityStore.ts). Today it uses `LocalStorageActivityStore`; later you can swap that single instance for an API-backed store calling your NestJS `/api/activities` endpoints backed by Firestore.

## Development
```bash
npm install
npm run dev
npm run build
```

## Deployment
Pushing to `main` automatically deploys to GitHub Pages via [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml).

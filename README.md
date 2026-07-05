# Clean Bharat

Offline-first citizen garbage reporting MVP built with Expo SDK 56 for Android.

## Requirements

- Node.js >= 20.19.4
- npm
- Android device or emulator with Expo Go (SDK 56)

## Setup

```bash
npm install
npx expo start
```

Android:

```bash
npm run start:android
```

## Report Flow

1. Open app
2. Tap **Report Garbage**
3. Grant camera and location permissions if prompted
4. Capture photo (camera only, no gallery)
5. Report is saved locally with GPS + timestamp
6. Success screen shows saved details

## Architecture

- **Expo Router** — `app/index.tsx`, `app/capture.tsx`, `app/success.tsx`
- **Feature module** — `src/features/report/`
- **Repository pattern** — `SQLiteReportRepository` behind `ReportRepository` interface
- **SQLite + Drizzle ORM** — offline storage with migrations in `drizzle/`
- **Zustand** — last report cache for success screen
- **React Native Paper** — Material Design 3 government-style UI

## Database Migrations

After schema changes:

```bash
npm run db:generate
```

## Project Structure

```
app/
  _layout.tsx
  index.tsx
  capture.tsx
  success.tsx
src/
  features/report/
    components/
    screens/
    repository/
    database/
    models/
    hooks/
  services/
  database/
  utils/
  constants/
  types/
  theme/
  store/
drizzle/
```

## Offline Scope

No authentication, backend, API calls, or cloud sync in this MVP. All reports stay on-device with `synced: false`.

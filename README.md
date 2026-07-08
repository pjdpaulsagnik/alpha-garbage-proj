# AirSeen — Citizen App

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

### One-shot: backend + app, ready to scan

```bash
./scripts/dev.sh   # or: npm run dev:qr
```

This detects your Mac's LAN IP, starts the backend with `docker compose`,
waits for it to be healthy, writes `EXPO_PUBLIC_API_BASE_URL` into `.env`
pointing at that IP, then runs `npx expo start`. Scan the printed QR code
with Expo Go on a phone on the **same Wi-Fi** and reports will sync to the
backend automatically. Requires Docker Desktop running; if it can't detect
your IP, re-run with `DEV_LAN_IP=<your-ip> ./scripts/dev.sh`.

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

Reports are always saved locally first (offline-first). If a backend is
configured (`EXPO_PUBLIC_API_BASE_URL`, see `.env.example`), the app also
tries to upload each report in the background and marks it `synced: true` on
success; unsynced reports can be retried from the "All Reports" screen. See
`server/README.md` for the backend (Node.js + MongoDB + Docker), which also
serves an ops dashboard with a live heatmap of report hotspots.

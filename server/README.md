# Clean Bharat — Backend

Node.js/Express API backed by MongoDB. Stores each garbage report with a
GeoJSON point (`2dsphere` index), so hotspot/heatmap queries are done natively
in Mongo — no Redis needed. Uploaded photos are written to disk under
`UPLOADS_DIR`, which is a Docker volume in production so they survive
container restarts. A small MapLibre + OpenStreetMap dashboard (`dashboard/`)
is served from the same process at `/`.

## Run with Docker (recommended)

From the repo root:

```bash
docker compose up --build
```

- API: http://localhost:3000
- Dashboard: http://localhost:3000
- Mongo data persists in the `mongo-data` volume, uploaded photos in `uploads`.

## Run locally with nix-shell (API only, Mongo via Docker)

nixpkgs' `mongodb` package is unfree (SSPL) and slow to build from source on
darwin, so Mongo itself runs as a plain Docker container; `nix-shell` just
pins Node.js for the API:

```bash
docker run -d --name cb-mongo -p 27017:27017 mongo:7

cd server
nix-shell -p nodejs_22   # or just `nix-shell`, which reads shell.nix
cp .env.example .env
npm install
npm run dev
```

## API

| Method | Path                          | Purpose                                    |
|--------|-------------------------------|---------------------------------------------|
| POST   | /api/reports                  | multipart: `photo`, `latitude`, `longitude`, `clientId`, `reportedAt` |
| GET    | /api/reports?status=pending\|cleaned | list reports |
| GET    | /api/reports/near?lat&lng&radiusMeters | geospatial query |
| GET    | /api/reports/:id              | single report |
| PATCH  | /api/reports/:id/status       | `{ status: 'pending' \| 'cleaned' }` |
| PATCH  | /api/reports/:id/assign       | `{ workerId }` |
| GET    | /api/workers                  | list workers |
| POST   | /api/workers                  | `{ name, phone }` |
| GET    | /api/heatmap?status=pending\|cleaned\|all | GeoJSON FeatureCollection for the map heatmap layer |
| GET    | /api/heatmap/hotspots         | grid-bucketed hotspot ranking |
| GET    | /api/analytics/summary        | totals + 14-day trend |
| GET    | /uploads/:filename            | serves stored report photos |

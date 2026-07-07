#!/usr/bin/env bash
# One-shot dev bootstrap: start the backend, point the app at this Mac's LAN
# IP (so a phone on the same Wi-Fi can reach it), and launch Expo for QR scan.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if ! command -v npx >/dev/null 2>&1; then
  echo "[dev] node/npx not on PATH — re-running inside nix-shell..."
  exec nix-shell -p nodejs_22 --run "bash '$0' $*"
fi

if ! docker info >/dev/null 2>&1; then
  echo "[dev] Docker isn't running. Start Docker Desktop and try again." >&2
  exit 1
fi

LAN_IP="${DEV_LAN_IP:-}"
if [ -z "$LAN_IP" ]; then
  for iface in en0 en1 en2; do
    LAN_IP="$(ipconfig getifaddr "$iface" 2>/dev/null || true)"
    [ -n "$LAN_IP" ] && break
  done
fi

if [ -z "$LAN_IP" ]; then
  echo "[dev] Could not auto-detect a LAN IP. Re-run with DEV_LAN_IP=<your-ip> ./scripts/dev.sh" >&2
  exit 1
fi

echo "[dev] LAN IP: $LAN_IP  (phone must be on the same Wi-Fi)"

echo "[dev] Starting backend (docker compose)..."
docker compose up -d --build

echo -n "[dev] Waiting for backend health check"
ok=false
for _ in $(seq 1 30); do
  if curl -sf "http://localhost:3000/health" >/dev/null 2>&1; then
    ok=true
    break
  fi
  echo -n "."
  sleep 1
done
echo

if [ "$ok" != true ]; then
  echo "[dev] Backend did not become healthy in time. Check: docker compose logs api" >&2
  exit 1
fi
echo "[dev] Backend is up."

ENV_FILE="$ROOT_DIR/.env"
touch "$ENV_FILE"
grep -v '^EXPO_PUBLIC_API_BASE_URL=' "$ENV_FILE" > "$ENV_FILE.tmp" 2>/dev/null || true
mv "$ENV_FILE.tmp" "$ENV_FILE"
echo "EXPO_PUBLIC_API_BASE_URL=http://${LAN_IP}:3000" >> "$ENV_FILE"

echo "[dev] EXPO_PUBLIC_API_BASE_URL=http://${LAN_IP}:3000 (written to .env)"
echo "[dev] Ops dashboard: http://${LAN_IP}:3000"
echo "[dev] Starting Expo — scan the QR code with Expo Go (same Wi-Fi as this Mac)."
echo

exec npx expo start

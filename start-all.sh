#!/usr/bin/env bash
# Starts the whole Pehchaan prototype:
#   backend        Spring Boot API     http://localhost:8081   (runs Flyway migrations on start)
#   worker-portal  React (Vite)        http://localhost:5173
#   web            Next.js             http://localhost:3000   ← open this one
# Ctrl-C stops all three.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"

for f in backend/.env worker-portal/.env.local web/.env; do
  [[ -f "$ROOT/$f" ]] || { echo "Missing $f — see HOW_TO_OPERATE.md (step 2)"; exit 1; }
done
[[ -d "$ROOT/web/node_modules" ]] || (cd "$ROOT/web" && npm install)
[[ -d "$ROOT/worker-portal/node_modules" ]] || (cd "$ROOT/worker-portal" && npm install)

pids=()
cleanup() { echo; echo "Stopping…"; kill "${pids[@]}" 2>/dev/null || true; wait 2>/dev/null || true; }
trap cleanup EXIT INT TERM

prefix() { sed -u "s/^/[$1] /"; }

(cd "$ROOT/backend" && set -a && source ./.env && set +a && ./gradlew bootRun --no-daemon -q 2>&1 | prefix backend) &
pids+=($!)
(cd "$ROOT/worker-portal" && npm run dev -- --port 5173 --strictPort 2>&1 | prefix portal) &
pids+=($!)
(cd "$ROOT/web" && npm run dev -- --port 3000 2>&1 | prefix web) &
pids+=($!)

echo "Starting… open http://localhost:3000 once [web] says Ready (backend takes ~20s)."
wait

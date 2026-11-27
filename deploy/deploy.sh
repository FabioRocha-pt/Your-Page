#!/usr/bin/env bash
# Build and (re)start YourPage on a plain Linux VPS.
# Run from the repo root on the server:  bash deploy/deploy.sh
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -f .env.production ]; then
  echo "Falta .env.production — copia deploy/env.production.template e preenche." >&2
  exit 1
fi

git pull --ff-only
# devDependencies are needed by `next build` (typescript, @types/*).
NODE_ENV=development npm ci --include=dev --no-audit --no-fund
npm run build

if pm2 describe yourpage >/dev/null 2>&1; then
  pm2 reload yourpage
else
  pm2 start deploy/ecosystem.config.cjs
  pm2 save
fi
echo "OK — $(grep '^NEXT_PUBLIC_APP_URL=' .env.production | cut -d= -f2)"

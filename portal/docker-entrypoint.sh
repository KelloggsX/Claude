#!/bin/sh
set -e

echo "== Migracje bazy"
npx prisma migrate deploy

echo "== Kategorie i sprzedawca (bezpieczne przy każdym starcie)"
npx prisma db seed

# Build tylko przy pierwszym starcie danego kontenera (po każdym wdrożeniu powstaje nowy)
if [ ! -f .next/BUILD_OK ]; then
  echo "== Budowanie portalu (1-3 minuty)"
  npm run build
  cp -r public .next/standalone/ 2>/dev/null || true
  cp -r .next/static .next/standalone/.next/
  touch .next/BUILD_OK
fi

mkdir -p "$UPLOAD_DIR"
echo "== Start"
exec node .next/standalone/server.js

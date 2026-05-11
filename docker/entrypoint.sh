#!/bin/sh
set -e

echo "[entrypoint] Applying database migrations..."
npx --no-install prisma migrate deploy

echo "[entrypoint] Starting app: $*"
exec "$@"

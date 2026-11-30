#!/bin/sh
# Builds Prisma's connection URLs from the plain DB_* settings in the root .env,
# URL-encoding the password (Supabase passwords often contain @, # or %).
set -e
if [ -z "$DATABASE_URL" ] && [ -n "$DB_HOST" ]; then
  ENC_USER=$(node -e 'process.stdout.write(encodeURIComponent(process.env.DB_USER || "postgres"))')
  ENC_PASS=$(node -e 'process.stdout.write(encodeURIComponent(process.env.DB_PASSWORD || ""))')
  DB="${DB_NAME:-postgres}"
  export DATABASE_URL="postgresql://${ENC_USER}:${ENC_PASS}@${DB_HOST}:${DB_POOLER_PORT:-6543}/${DB}?pgbouncer=true&connection_limit=5&sslmode=require"
  export DIRECT_URL="postgresql://${ENC_USER}:${ENC_PASS}@${DB_HOST}:${DB_PORT:-5432}/${DB}?sslmode=require"
fi
exec "$@"

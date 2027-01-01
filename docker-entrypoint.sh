#!/usr/bin/env bash
set -e

cd /app

# Create .env if missing
if [ ! -f .env ]; then
  cp .env.example .env
fi

# Default to SQLite preview when DB_CONNECTION is sqlite (no PostgreSQL server needed)
if [ "${DB_CONNECTION:-sqlite}" = "sqlite" ]; then
  export DB_CONNECTION=sqlite
  export DB_DATABASE="${DB_DATABASE:-/app/database/database.sqlite}"
  mkdir -p "$(dirname "$DB_DATABASE")"
  touch "$DB_DATABASE"
fi

# Ensure APP_KEY is set
if [ -z "${APP_KEY:-}" ]; then
  export APP_KEY="base64:$(php -r 'echo base64_encode(random_bytes(32));')"
fi

# Link public storage for uploaded GRN/BAST/QC/Kasbon/Logo files
php artisan storage:link --force >/dev/null 2>&1 || true

# Run migrations safely
php artisan migrate --force --no-interaction

# Seed demo data only if users table is empty (idempotent across restarts)
USER_COUNT=$(php -r '
  require "vendor/autoload.php";
  $app = require "bootstrap/app.php";
  $app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
  try {
    echo App\Models\User::count();
  } catch (Throwable $e) {
    echo "0";
  }
')

if [ "$USER_COUNT" = "0" ]; then
  echo "Seeding initial ProcureFlow demo data (7 RBAC users, projects, POs, tax & ledger)..."
  php artisan db:seed --force --no-interaction
fi

# Cache config/routes/views cleanly for speed
php artisan config:clear >/dev/null 2>&1 || true
php artisan view:cache >/dev/null 2>&1 || true

echo "Starting ProcureFlow PO v2.0 on 0.0.0.0:${PORT:-8080} (DB=${DB_CONNECTION})..."
exec php artisan serve --host=0.0.0.0 --port="${PORT:-8080}"

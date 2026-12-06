#!/usr/bin/env bash
#
# Restore a Ritel POS database backup produced by `php artisan backup:database`.
#
# Usage:
#   ./deploy/restore-backup.sh /path/to/backup-YYYY-MM-DD_HHMMSS.sql.gz
#   ./deploy/restore-backup.sh /path/to/backup.sql.gz --yes
#
# The script refuses to run without an explicit --yes flag, because restoring
# overwrites the live database. Take a fresh backup of the current state first
# (`php artisan backup:database`) so a bad restore can itself be undone.

set -euo pipefail

BACKUP_FILE="${1:-}"
CONFIRM="${2:-}"

if [[ -z "$BACKUP_FILE" || ! -f "$BACKUP_FILE" ]]; then
    echo "Usage: $0 <backup.sql.gz> --yes"
    echo "Error: backup file not found: ${BACKUP_FILE:-<empty>}"
    exit 1
fi

if [[ "$CONFIRM" != "--yes" ]]; then
    echo "This will OVERWRITE the live database with: $BACKUP_FILE"
    echo "Re-run with --yes to confirm."
    exit 1
fi

# Read connection details from the app itself so this script stays in sync
# with .env instead of duplicating credentials.
APP_DIR="${APP_DIR:-/var/www/ritel.edusuma.id}"
cd "$APP_DIR"

DB_NAME=$(php artisan tinker --execute="echo config('database.connections.mysql.database');" | tr -d '\r')
DB_USER=$(php artisan tinker --execute="echo config('database.connections.mysql.username');" | tr -d '\r')
DB_HOST=$(php artisan tinker --execute="echo config('database.connections.mysql.host');" | tr -d '\r')
DB_PASS=$(php artisan tinker --execute="echo config('database.connections.mysql.password');" | tr -d '\r')

echo "==> Verifying backup integrity"
gzip -t "$BACKUP_FILE"
echo "    OK: archive is not corrupt"

echo "==> Taking a safety backup of the current state"
php artisan backup:database --keep=30

echo "==> Putting the application into maintenance mode"
php artisan down --render="errors::503" || true

echo "==> Restoring into database: $DB_NAME @ $DB_HOST"
MYSQL_PWD="$DB_PASS" mysql \
    --host="$DB_HOST" \
    --user="$DB_USER" \
    --default-character-set=utf8mb4 \
    "$DB_NAME" < <(gzip -dc "$BACKUP_FILE")

echo "==> Running migrations (restore may be older than the current schema)"
php artisan migrate --force

echo "==> Clearing caches"
php artisan optimize:clear

echo "==> Bringing the application back up"
php artisan up

echo "==> Smoke check"
curl --silent --show-error --location --max-time 20 -o /dev/null -w "    / -> HTTP %{http_code}\n" https://ritel.edusuma.id/

echo "Restore complete."

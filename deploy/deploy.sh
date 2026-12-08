#!/usr/bin/env bash
#
# Atomic release deployment for Ritel POS.
#
# Why this exists: the previous flow pulled into the live directory and ran
# `composer install` / `npm run build` in place. If any step failed (or the
# build produced a broken bundle), the site was left serving a half-updated
# codebase with no way back except a manual git reset.
#
# This script instead:
#   1. builds the new release in its own timestamped directory,
#   2. smoke-tests it,
#   3. flips a `current` symlink (an atomic rename) to publish it,
#   4. keeps the last N releases for `rollback.sh`.
#
# Layout expected on the server:
#
#   /var/www/ritel/
#     releases/20260119-101500/     <- one directory per deploy
#     shared/.env                   <- persisted between releases
#     shared/storage/               <- uploads, logs, backups
#     current -> releases/2026...   <- symlink nginx/apache serves
#
# Usage:
#   ./deploy/deploy.sh [git-ref]
#
set -euo pipefail

APP_DIR="${APP_DIR:-/var/www/ritel}"
REPO_URL="${REPO_URL:-}"
GIT_REF="${1:-main}"
KEEP_RELEASES="${KEEP_RELEASES:-5}"
PHP_BIN="${PHP_BIN:-php}"
COMPOSER_BIN="${COMPOSER_BIN:-composer}"
NPM_BIN="${NPM_BIN:-npm}"

RELEASES_DIR="$APP_DIR/releases"
SHARED_DIR="$APP_DIR/shared"
CURRENT_LINK="$APP_DIR/current"
STAMP="$(date +%Y%m%d-%H%M%S)"
RELEASE_DIR="$RELEASES_DIR/$STAMP"

log() { printf '\n==> %s\n' "$1"; }

if [[ ! -d "$APP_DIR" ]]; then
    echo "Error: APP_DIR not found: $APP_DIR" >&2
    exit 1
fi

mkdir -p "$RELEASES_DIR" "$SHARED_DIR/storage"

log "Creating release $STAMP from '$GIT_REF'"
git clone --depth 1 --branch "$GIT_REF" "$REPO_URL" "$RELEASE_DIR"

log "Linking shared state"
ln -sfn "$SHARED_DIR/.env" "$RELEASE_DIR/.env"
rm -rf "$RELEASE_DIR/storage"
ln -sfn "$SHARED_DIR/storage" "$RELEASE_DIR/storage"

log "Installing PHP dependencies"
cd "$RELEASE_DIR"
"$COMPOSER_BIN" install --no-dev --no-interaction --prefer-dist --no-progress --optimize-autoloader

log "Installing and building frontend assets"
export PUPPETEER_SKIP_DOWNLOAD=true
"$NPM_BIN" ci --no-audit --no-fund
"$NPM_BIN" run build

log "Preparing application"
"$PHP_BIN" artisan storage:link || true
"$PHP_BIN" artisan config:cache
"$PHP_BIN" artisan route:cache
"$PHP_BIN" artisan view:cache
"$PHP_BIN" artisan event:cache

# Migrations are additive-only by policy, so they run BEFORE the symlink flip:
# the old release keeps working with the new schema during the switch.
log "Running migrations"
"$PHP_BIN" artisan migrate --force

log "Publishing release"
ln -sfn "$RELEASE_DIR" "$CURRENT_LINK.tmp"
mv -Tf "$CURRENT_LINK.tmp" "$CURRENT_LINK"

log "Reloading workers"
"$PHP_BIN" artisan queue:restart

log "Smoke check"
HTTP_CODE="$(curl --silent --show-error --location --max-time 20 -o /dev/null \
    -w '%{http_code}' "${SMOKE_URL:-https://ritel.edusuma.id/}" || echo 000)"

if [[ "$HTTP_CODE" != "200" ]]; then
    echo "Smoke check FAILED (HTTP $HTTP_CODE). Rolling back." >&2
    "$APP_DIR/deploy/rollback.sh" || true
    exit 1
fi
echo "    OK: HTTP $HTTP_CODE"

log "Pruning old releases (keeping $KEEP_RELEASES)"
cd "$RELEASES_DIR"
ls -1dt */ | tail -n +$((KEEP_RELEASES + 1)) | while read -r old; do
    echo "    removing $old"
    rm -rf "${RELEASES_DIR:?}/$old"
done

echo
echo "Deployed $STAMP successfully."
echo "Rollback with: $APP_DIR/deploy/rollback.sh"

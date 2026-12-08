#!/usr/bin/env bash
#
# Roll back to the previous release created by deploy.sh.
#
# The symlink flip is atomic, so rollback is a single `mv -Tf` away. Migrations
# are NOT reverted: the project follows an additive-only migration policy, so
# the previous release still works against the newer schema.
#
# Usage:
#   ./deploy/rollback.sh              # previous release
#   ./deploy/rollback.sh 20260119-101500
#
set -euo pipefail

APP_DIR="${APP_DIR:-/var/www/ritel}"
RELEASES_DIR="$APP_DIR/releases"
CURRENT_LINK="$APP_DIR/current"
PHP_BIN="${PHP_BIN:-php}"

log() { printf '\n==> %s\n' "$1"; }

if [[ ! -d "$RELEASES_DIR" ]]; then
    echo "Error: no releases directory at $RELEASES_DIR" >&2
    exit 1
fi

CURRENT_TARGET="$(readlink -f "$CURRENT_LINK" 2>/dev/null || true)"
TARGET_NAME="${1:-}"

if [[ -z "$TARGET_NAME" ]]; then
    # Second-newest release directory (the first is the current one).
    TARGET_NAME="$(cd "$RELEASES_DIR" && ls -1dt */ | sed -n '2p' | tr -d '/')"
fi

if [[ -z "$TARGET_NAME" || ! -d "$RELEASES_DIR/$TARGET_NAME" ]]; then
    echo "Error: release not found: ${TARGET_NAME:-<none>}" >&2
    echo "Available releases:" >&2
    (cd "$RELEASES_DIR" && ls -1dt */ | tr -d '/') >&2
    exit 1
fi

log "Current release: ${CURRENT_TARGET##*/}"
log "Rolling back to: $TARGET_NAME"

ln -sfn "$RELEASES_DIR/$TARGET_NAME" "$CURRENT_LINK.tmp"
mv -Tf "$CURRENT_LINK.tmp" "$CURRENT_LINK"

log "Reloading workers"
cd "$RELEASES_DIR/$TARGET_NAME"
"$PHP_BIN" artisan queue:restart || true

log "Smoke check"
HTTP_CODE="$(curl --silent --show-error --location --max-time 20 -o /dev/null \
    -w '%{http_code}' "${SMOKE_URL:-https://ritel.edusuma.id/}" || echo 000)"
echo "    HTTP $HTTP_CODE"

if [[ "$HTTP_CODE" != "200" ]]; then
    echo "Warning: rolled-back release is not answering 200." >&2
    exit 1
fi

echo
echo "Rolled back to $TARGET_NAME."

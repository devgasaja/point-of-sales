---
description: Run the full pre-PR verification suite and report real results
---

# Verify Before Done

Run from the repository root. `vendor/` and `node_modules/` must be installed first (`composer install`, `PUPPETEER_SKIP_DOWNLOAD=true npm install`).

## Steps

1. `vendor/bin/pint` — auto-fixes PHP style. Then re-run `vendor/bin/pint --test` to confirm clean (this is what CI checks).
2. `npm run lint` — runs with `--max-warnings=0`, so any warning fails.
3. `npm run test` — Vitest.
4. `php artisan test` — full suite. Use `php artisan test --filter=<TestName>` for a focused run while iterating, but run the full suite before declaring done.
5. `PUPPETEER_SKIP_DOWNLOAD=true npm run build` — confirms the frontend actually compiles.

## Reporting

- Report the **actual** output. Never state that tests pass without having run them.
- If a step cannot run (missing `vendor/`, missing `node_modules/`, missing PHP/Node), say so explicitly instead of skipping silently.
- If a failure is pre-existing and unrelated to your change, prove it: show the same failure on the unmodified code (e.g. `git stash`) and state that clearly.
- Paste the failing assertion or lint message, not a paraphrase.

## Common failures and their real causes

| Symptom | Cause |
|---|---|
| `ControllerStructureTest` fails | Controller or form request placed in the wrong directory — see `.clinerules/01-backend-laravel.md` |
| `no-restricted-imports` in `Components/UI/**` | A `UI/` primitive imports Inertia, axios, `Services/*`, or `Utils/*` |
| API test returns 403 | Missing Sanctum ability — `Sanctum::actingAs($user, ['*'])` or check the ability table in `AGENTS.md` |
| Auth test redirects to login | `markEmailAsVerified()` not called before `actingAs()` |
| Tax assertion off | `tax_rate` not set to `0` on the test product |
| SQLite syntax error | Migration uses MySQL-only SQL |

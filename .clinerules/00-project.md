# Project Rules (always active)

`AGENTS.md` is the single source of truth for this repository. Read it before starting any task. The files in this directory add tool-specific detail only — if anything here contradicts `AGENTS.md`, `AGENTS.md` wins and this file should be fixed.

## Stack

Laravel (PHP 8.4) + Inertia/React (Node 22), multi-warehouse POS, plus an optional standalone Node.js WhatsApp gateway in `whatsapp-service/`.

## Hard constraints

- `product_warehouse.stock` is operational stock; `products.stock` is an aggregate. Update both in one transaction, locking rows first.
- Never run the demo seeder (`php artisan seed:demo`, `DemoSeeder`) against anything but a local throwaway database — it truncates data.
- Use npm and the committed `package-lock.json`. Never add an alternative lockfile, and do not hand-edit `composer.lock` or `package-lock.json`.
- Tests run on SQLite `:memory:` — never assume MySQL behavior.
- Preserve Sanctum abilities and Spatie permissions when changing API authorization.

## Do not touch without explicit instruction

`composer.lock`, `package-lock.json`, existing migrations, `LICENSE`, `brand/`, `.github/workflows/deploy.yml`.

## Boundaries

- Do not push to `main` or `development`. Work on a feature branch; PRs target `development`.
- Do not refactor outside the scope of the task — unrelated cleanup belongs in its own PR.
- Do not add a Composer or npm dependency when the framework already covers the need; propose it first.
- Do not claim a task is done without running the verification commands below.

## Verification (all must pass)

```
vendor/bin/pint
npm run lint
npm run test
php artisan test
```

CI additionally runs `composer validate --no-check-publish`, `vendor/bin/pint --test`, and `npm run build`. See the "CI" section of `AGENTS.md` for the exact pipeline.

## Multi-step work

For tasks touching roughly 3+ files or multiple modules: write the plan to `docs/superpowers/plans/YYYY-MM-DD-<slug>.md` before implementing, then work through it. Design rationale goes to `docs/superpowers/specs/YYYY-MM-DD-<slug>-design.md`. Check existing plans and specs in those directories first — a feature may already have one.

## Where to look

| Need | Path |
|---|---|
| Architecture, middleware, service layer | `docs/architecture-overview.md` |
| Module index | `docs/feature-index.md` |
| Per-feature detail | `docs/features/` |
| Env, payments, tax, printer config | `docs/configuration.md` |
| Manual QA (QRIS, ESC/POS, offline sync) | `docs/testing-manual.md` |
| Architecture decisions | `docs/adr/` |
| Plans and specs | `docs/superpowers/` |

## Route naming gotchas

- Price list sidebar link is `price-lists.index`, **not** `settings.price-lists.index`.
- Profile URL is `/dashboard/profile`, **not** `/apps/profile`.
- Public invoice: `/share/transactions/{invoice}?token={access_token}`.

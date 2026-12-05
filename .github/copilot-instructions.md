# Copilot Instructions

The single source of truth for this repository is [`AGENTS.md`](../AGENTS.md). Read it before proposing or generating changes.

Quick reminders (full detail in `AGENTS.md`):

- Laravel + Inertia/React POS. `app/Services/` holds domain logic; `app/Http/Controllers/Apps/` holds dashboard modules.
- `product_warehouse.stock` is operational stock; `products.stock` is a synced aggregate — update both in one transaction and lock inventory rows.
- Tests use SQLite `:memory:` and PHPUnit. Seed `PermissionSeeder` → `RoleSeeder` first; add `UserSeeder` only when the test needs the demo accounts.
- Before claiming done: `vendor/bin/pint`, `npm run lint`, `npm run test`, `php artisan test`.
- Do not edit `composer.lock`, `package-lock.json`, existing migrations, `brand/`, or the CI workflow without explicit instruction.

---
paths:
  - "app/**"
  - "database/migrations/**"
  - "routes/**"
  - "tests/Feature/**"
---

# Backend (Laravel) Rules

`AGENTS.md` is the source of truth. This file only covers what matters while editing backend code.

## Layering

- Controllers stay thin. Domain logic belongs in `app/Services/`.
- Dashboard controllers live in `app/Http/Controllers/Apps/`; API controllers under `Apps/Api/`; report controllers under `Apps/Reports/`.
- **Form requests must live in domain directories** (`app/Http/Requests/<Domain>/`), never at the `app/Http/Requests/` root. `tests/Feature/Architecture/ControllerStructureTest.php` enforces this and will fail your build.
- Only `Controller.php` may exist at the `app/Http/Controllers/` root. No controllers directly under `app/Http/Controllers/Api/`.

See `docs/adr/0001-service-action-layering.md` and `docs/adr/0003-controller-request-structure.md` before introducing a new layer.

## Inventory invariants (highest risk area)

- `product_warehouse.stock` is the operational source of truth. `products.stock` is a global aggregate.
- Any stock mutation must update **both** inside a **single transaction** and **lock the affected rows first** (`lockForUpdate()`).
- Never write `products.stock` directly from a controller or form request.

## Authorization

- Sanctum abilities and Spatie permissions must be preserved when touching API authorization.
- API ability naming is documented in the "API Ability System" table in `AGENTS.md` — follow it exactly.
- `/api/v1/pos/*` requires `pos-access`.

## Migrations

- Never edit an existing migration. Add a new one.
- Migrations must run on SQLite `:memory:` (used by the test suite) — no MySQL-only SQL, no raw `ALTER` tricks that SQLite rejects.

## Tests

- Every test class uses `RefreshDatabase`.
- Seed `PermissionSeeder` → `RoleSeeder`; add `UserSeeder` **only** if you need the demo accounts (it is not in the root `DatabaseSeeder`).
- Call `markEmailAsVerified()` before `actingAs()` in HTTP controller tests.
- Set `tax_rate=0` on test products unless tax is what you are testing.
- PHPUnit 12: there is no `$faker` property. Use `static int $seq = 0` counters or `uniqid()`.
- For API tests: `Sanctum::actingAs($user, ['*'])` — abilities are explicit; TransientToken does not bypass the `abilities` middleware.

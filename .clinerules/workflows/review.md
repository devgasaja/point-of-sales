---
description: Review a diff for over-engineering and convention violations before submitting
---

# Review Diff

Use before opening a PR, or when asked to review changes.

## Steps

1. Get the diff: `git --no-pager diff` (unstaged), `git --no-pager diff --staged`, or `git --no-pager diff development...HEAD`.
2. Read `AGENTS.md` constraints that apply to the touched files, plus the matching file in `.clinerules/`.
3. Check against the list below. Report findings as file:line with a concrete fix.

## Over-engineering check

- New abstraction with a single caller — inline it.
- New dependency where Laravel, React, or Tailwind already covers the need — remove and justify.
- Config options, feature flags, or env vars nobody sets — remove.
- Interface or base class with one implementation — remove unless a test double genuinely needs it.
- Speculative "just in case" parameters, nullable handling, or error branches for states that cannot occur.
- Duplicated logic that should have been a service, or a service that should just be a private method.

## Correctness check

- Stock mutation without a transaction, or without locking rows, or updating only one of `product_warehouse.stock` / `products.stock`.
- Edited an existing migration instead of adding a new one.
- Controller containing domain logic that belongs in `app/Services/`.
- Form request at the `app/Http/Requests/` root instead of a domain directory.
- `resources/js/Components/UI/**` importing Inertia, axios, `Services/*`, `Utils/*`, or `Pages/*`.
- User-facing text hardcoded instead of added to both `id.json` and `en.json`.
- Authorization changed without preserving Sanctum abilities / Spatie permissions.
- Refactor or cleanup unrelated to the stated task.

## Test check

- New behavior without a test.
- Test not using `RefreshDatabase`.
- Test relying on `UserSeeder` without seeding it explicitly.
- `tax_rate` not set to `0` on a test product.

## Output

Group findings as **Must fix**, **Should fix**, **Nit**. If nothing is wrong, say so plainly — do not invent issues to look thorough.

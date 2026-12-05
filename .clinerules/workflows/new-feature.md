---
description: Add a new module or feature end-to-end following the project's layering and conventions
---

# New Feature

Use when adding a new dashboard module, page, or API endpoint.

## Steps

1. **Plan first.** Run the `create-plan` workflow if the task touches 3+ files. Do not start coding before the approach is agreed.
2. **Read the pattern.** Find a similar existing module and copy its structure. Look at:
   - a service in `app/Services/`
   - a controller in `app/Http/Controllers/Apps/`
   - its form request in `app/Http/Requests/<Domain>/`
   - the Inertia page in `resources/js/Pages/`
   - its test in `tests/Feature/<Area>/`
   Matching existing conventions beats inventing better ones.
3. **Check permissions.** New screens need a Spatie permission seeded in `PermissionSeeder` and granted to the right roles in `RoleSeeder`. New API routes need matching Sanctum abilities — see the ability table in `AGENTS.md`.
4. **Migration.** Add a new migration file. Never modify an existing one. Must run on SQLite `:memory:`.
5. **Routes.** Web routes in `routes/web.php`, REST in `routes/api.php`. Name web routes `<module>.<action>` (e.g. `price-lists.index`).
6. **i18n.** Add every user-facing string to both `resources/js/i18n/locales/id.json` and `en.json`.
7. **Tests.** Feature test covering the happy path plus at least one authorization failure.
8. **Verify.** Run the `verify` workflow.

## Checklist

- [ ] Service holds the domain logic, controller is thin
- [ ] Form request in `app/Http/Requests/<Domain>/`
- [ ] Permission added to `PermissionSeeder` + `RoleSeeder`
- [ ] New migration (not an edited one)
- [ ] Route named and registered
- [ ] Strings in `id.json` and `en.json`
- [ ] Feature test with an auth-failure case
- [ ] `vendor/bin/pint`, `npm run lint`, `npm run test`, `php artisan test` all pass

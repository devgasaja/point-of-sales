---
description: Create an implementation plan for a multi-step task before writing code
---

# Create Implementation Plan

Use when a task touches roughly 3+ files or spans multiple modules.

## Steps

1. Read `AGENTS.md`, then `docs/architecture-overview.md` and the relevant `docs/features/` file.
2. Check `docs/superpowers/plans/` and `docs/superpowers/specs/` — a plan may already exist for this feature. If so, update it rather than starting a new one.
3. Inspect the actual code involved. Do not plan from assumptions; confirm file paths, class names, and existing patterns first.
4. Write the plan to `docs/superpowers/plans/YYYY-MM-DD-<slug>.md` using the structure below.
5. Present the plan and **wait for approval** before implementing.

## Plan structure

```markdown
# <Feature> Implementation Plan

## Goal
One or two sentences. What changes for the user.

## Current behavior
What exists today, with file paths.

## Approach
Why this approach, and what alternatives were rejected.

## Changes

### Backend
- `app/Services/X.php` — what changes and why
- `app/Http/Controllers/Apps/Y.php` — ...

### Frontend
- `resources/js/Pages/...` — ...

### Database
- New migration `..._create_x_table.php` — columns, indexes, backfill

## Tests
- `tests/Feature/<Area>/XTest.php` — cases to cover

## Risks
- Inventory/transaction/permission implications

## Out of scope
- Explicitly deferred items
```

## Rules

- Prefer framework features over new dependencies. Justify any new package.
- Never edit existing migrations — plan a new one.
- If the task touches stock, every mutation must lock rows and update both `product_warehouse.stock` and `products.stock` in one transaction.

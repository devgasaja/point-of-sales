---
paths:
  - "resources/js/**"
---

# Frontend (Inertia + React) Rules

`AGENTS.md` is the source of truth. This file only covers what matters while editing `resources/js/`.

## Architecture

- Inertia + React. Vite entry is `resources/js/app.jsx`.
- Routing uses the Ziggy `route()` helper — it is a global, do not import it.
- Pages go in `resources/js/Pages/`, shared components in `resources/js/Components/`.
- See `docs/adr/0004-frontend-ui-structure.md` before adding a new structural layer.

## Presentational UI components (enforced by lint)

`resources/js/Components/UI/**` must remain **presentational only**. ESLint (`no-restricted-imports`) errors on:

- importing `@inertiajs/react` (so no `useForm`, `router`, `Link`)
- importing `axios`
- importing from `Services/*` or `Utils/*`
- importing from `Pages/*`

Data fetching and navigation belong in the page or a container component, never in a `UI/` primitive. `npm run lint` runs with `--max-warnings=0`, so a warning fails CI.

## Conventions

- **Icons**: `@tabler/icons-react`
- **Toasts/alerts**: `react-hot-toast` + `sweetalert2`
- **Charts**: `chart.js`
- **Tailwind tokens**: `primary` (indigo), `accent` (cyan), `success` (emerald), `warning` (amber), `danger` (rose) — use these instead of raw color classes.
- **i18n**: add strings to both `resources/js/i18n/locales/id.json` and `en.json`. Never hardcode user-facing Indonesian or English text in a component.

## Browser APIs that need care

- `resources/js/Utils/offlineDb.js` — IndexedDB queue for offline POS. Transactions flush on reconnect and are idempotent via `client_uuid`. Server price wins on conflict; do not "fix" that by trusting the client.
- `resources/js/Utils/escpos.js` — WebUSB, Chromium-only, falls back to `window.print()`. Guard for missing `navigator.usb`.

## Verify

`npm run lint` (zero warnings allowed) and `npm run test` (Vitest). There is no TypeScript typecheck script in the root `package.json` — do not add one as a side effect.

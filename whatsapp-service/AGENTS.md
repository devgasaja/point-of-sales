# WhatsApp Gateway

Standalone Node.js service that bridges the POS to WhatsApp. **Not** part of the Laravel app.

## Run

```bash
cd whatsapp-service
npm install
npm start
```

Requires its own process — `composer run dev` does **not** start it.

## Constraints

- Has its own `package.json` and `package-lock.json`. Use npm; do not add an alternative lockfile.
- Does not read Laravel's `.env`. It has its own environment.
- No test harness. Verify manually.
- Session/cache directories (`session/`, `.wwebjs_cache/`) are gitignored — never commit them.

See the root `AGENTS.md` for project-wide rules.

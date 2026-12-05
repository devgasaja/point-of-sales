---
paths:
  - "whatsapp-service/**"
---

# WhatsApp Gateway Rules

`whatsapp-service/` is a **standalone Node.js service**, not part of the Laravel app.

- It has its own `package.json` and its own `package-lock.json`. Install and run from inside the directory: `cd whatsapp-service && npm install && npm start`.
- It is **not** started by `composer run dev`. The Laravel dev stack and this service are separate processes.
- Do not import Laravel code, use Laravel helpers, or assume Laravel's `.env` is loaded here — it reads its own environment.
- Changes here do not affect the PHP test suite and are not covered by `php artisan test`. Verify manually.
- The entry point is `server.js`. Keep it dependency-light; there is no test harness for this service.

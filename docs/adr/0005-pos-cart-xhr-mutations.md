# ADR 0005 — POS cart mutations use XHR, not Inertia visits

- **Status:** Accepted
- **Date:** 2026-01-19
- **Supersedes:** nothing
- **Related:** ADR 0002 (API v1 decoupling), ADR 0004 (frontend UI structure)

## Context

Adding a product to the cart is the single most frequent action in the
application — a cashier performs it hundreds of times per shift, often by
barcode scan where a sub-100 ms response is expected.

The original implementation used Inertia for cart mutations:

```js
router.post(route('transactions.addToCart'), payload, { preserveScroll: true });
```

Every call therefore triggered a full Inertia visit. That means:

1. A full server round-trip that re-executed `TransactionController@index`,
   which rebuilds **every** page prop — products, categories, customers,
   salesmen, held carts, warehouses, payment gateways, bank accounts, dine
   tables and sessions.
2. A re-render of the whole POS page and every child component.
3. A second round-trip: `usePosPricing` reacted to the new cart by calling
   `transactions.pricing-preview` again.

So one scan cost two requests and a full page re-render. On a modest Android
tablet — the common hardware for UMKM — this was visibly sluggish.

## Decision

Cart mutations are sent over XHR through `resources/js/Services/transactions.js`:

```js
addToCart(payload);        // POST   transactions.addToCart
updateCart(cartId, data);  // PATCH  transactions.updateCart
destroyCart(cartId);       // DELETE transactions.destroyCart
```

The controller detects `$request->expectsJson()` and returns the new cart
state instead of a redirect:

```json
{
  "success": true,
  "message": "Product Added Successfully!.",
  "data": {
    "items": [ /* CartResource */ ],
    "carts_total": 120000,
    "pricing_preview": { "items": [], "summary": {} }
  }
}
```

The client adopts that payload directly (`onCartState`), so the cart, totals
and pricing preview all update from a **single** response.

### Compatibility

The Inertia path is preserved. When the request does *not* expect JSON (a
plain form post, or a browser without JS), the controller still returns
`redirect()->route('transactions.index')` exactly as before. This keeps the
webhook/legacy flow and any non-JS form working, and means the change is
strictly additive.

### Optimistic UI

`usePosCart` applies the line locally before the request resolves
(`applyOptimistic`), then reconciles with the server payload. On failure the
previous snapshot is restored and an error toast is shown. The server stays
authoritative for prices, promos, stock and loyalty — the optimistic value is
only a visual placeholder.

## Consequences

### Positive

- One request per scan instead of two; no page re-render.
- Cart payload is small (`CartResource` + pricing summary) versus the full
  page props.
- Pricing is computed once, server-side, in the same transaction context as
  the cart change.
- The API shape is reusable by the mobile/offline clients.

### Negative / risks

- Cart state is now duplicated (client state + server state). The rule is that
  the server payload always wins; page props re-sync only when the Inertia page
  itself is revisited (shift change, hold resume, etc.).
- `handleHoldCart` still uses an Inertia visit because it must refresh
  `heldCarts` — that is intentional.
- A regression here is silent (cart simply feels slow again), so
  `architecture.test.js` now fails if `router.post/patch/delete` is used with
  a `transactions.addToCart|updateCart|destroyCart` route inside
  `Pages/Dashboard/Transactions/`.

## Alternatives considered

1. **Inertia partial reloads** (`only: ['carts', 'carts_total']`).
   Rejected: still a full Inertia visit lifecycle, still re-runs `index`, and
   `initialPricingPreview` would need a second request anyway.
2. **`useForm` from Inertia with `preserveState`.**
   Rejected: same visit cost, plus it ties cart state to form state.
3. **Local-first cart (no server round-trip until checkout).**
   Rejected for now: stock validation, unit conversion, modifiers and pricing
   rules are all server-side, and duplicating them in JS would risk
   divergence between the cart and the invoice. Worth revisiting together with
   a proper offline queue.

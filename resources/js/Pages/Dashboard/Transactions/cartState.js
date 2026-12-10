/**
 * Pure helpers for the POS cart state.
 *
 * The cart lives in React state and is re-hydrated from the JSON payload the
 * server returns after every mutation (see docs/adr/0005-pos-cart-xhr-mutations.md).
 * These helpers are kept pure so the optimistic-update rules can be tested
 * without rendering the POS screen.
 */

/**
 * Build the temporary line shown before the server answers.
 *
 * It carries `__optimistic: true` so the UI can tell a placeholder apart from
 * a persisted line (the real line arrives with a numeric id).
 */
export function optimisticLine({ product, unit, extras }, now = Date.now()) {
    const qty = Number(extras?.qty ?? 1);

    return {
        id: `optimistic-${product.id}-${now}`,
        product,
        unit: unit ? { id: unit.unit_id, name: unit.code, symbol: unit.code } : null,
        qty,
        // `price` adalah total baris. Server mengirim total yang sudah dihitung
        // per gram untuk produk timbang, jadi jangan dikalikan qty di klien.
        price: Number(unit ? unit.sell_price : product.sell_price) || 0,
        note: extras?.note ?? null,
        modifiers: [],
        __optimistic: true,
    };
}

/**
 * Apply an optimistic cart action.
 *
 * Supported actions:
 *   { type: 'add', product, unit, extras }
 *   { type: 'qty', cartId, qty }
 *   { type: 'remove', cartId }
 *
 * Unknown actions return the cart unchanged.
 */
export function applyCartAction(carts, action) {
    if (!Array.isArray(carts)) return carts ?? [];

    switch (action?.type) {
        case 'add':
            return [...carts, optimisticLine(action)];
        case 'qty':
            return carts.map((line) =>
                line.id === action.cartId ? { ...line, qty: action.qty } : line
            );
        case 'remove':
            return carts.filter((line) => line.id !== action.cartId);
        default:
            return carts;
    }
}

/** Drop optimistic placeholders once the authoritative cart arrives. */
export function withoutOptimistic(carts = []) {
    return carts.filter((line) => !line.__optimistic);
}

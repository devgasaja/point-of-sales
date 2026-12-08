import { http } from './http';

export function pricingPreview(payload) {
    return http.post(route('transactions.pricing-preview'), payload);
}

/**
 * Cart mutations.
 *
 * These deliberately use XHR (not `router.post`) so the POS can update its cart
 * from the returned JSON payload. An Inertia visit would reload every page prop
 * (products, customers, salesmen, held carts, settings, ...) on each scan --
 * that is what made adding an item feel heavy.
 */
export function addToCart(payload) {
    return http.post(route('transactions.addToCart'), payload);
}

export function updateCart(cartId, payload) {
    return http.patch(route('transactions.updateCart', cartId), payload);
}

export function destroyCart(cartId) {
    return http.delete(route('transactions.destroyCart', cartId));
}

export function syncOfflineTransactions(transactions) {
    return http.post(
        '/api/v1/pos/transactions/sync',
        { transactions },
        { headers: { Accept: 'application/json' } },
    );
}
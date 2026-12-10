// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { applyCartAction, optimisticLine, withoutOptimistic } from './cartState';

const product = { id: 7, title: 'Kopi Susu', sell_price: 18000 };

describe('optimisticLine', () => {
    it('builds a placeholder priced from the product', () => {
        const line = optimisticLine({ product }, 1000);

        expect(line.id).toBe('optimistic-7-1000');
        expect(line.qty).toBe(1);
        expect(line.price).toBe(18000);
        expect(line.__optimistic).toBe(true);
    });

    it('prefers the unit price when a unit is given', () => {
        const line = optimisticLine(
            { product, unit: { unit_id: 3, code: 'BOX', sell_price: 95000 } },
            1000
        );

        expect(line.price).toBe(95000);
        expect(line.unit).toEqual({ id: 3, name: 'BOX', symbol: 'BOX' });
    });

    it('memakai gram utuh sebagai qty tanpa menskalakan harga di klien', () => {
        const line = optimisticLine(
            { product: { id: 9, title: 'Gula Curah', sell_price: 3750 }, extras: { qty: 250 } },
            1000
        );

        // 250 gram dikirim apa adanya karena kolom qty bertipe INTEGER.
        expect(line.qty).toBe(250);
        // Harga baris dihitung server (per gram), bukan dikalikan ulang di klien.
        expect(line.price).toBe(3750);
    });
});

describe('applyCartAction', () => {
    it('appends an added line', () => {
        const carts = applyCartAction([], { type: 'add', product });

        expect(carts).toHaveLength(1);
        expect(carts[0].product.id).toBe(7);
    });

    it('updates only the targeted quantity', () => {
        const carts = [
            { id: 1, qty: 1 },
            { id: 2, qty: 5 },
        ];

        expect(applyCartAction(carts, { type: 'qty', cartId: 2, qty: 3 })).toEqual([
            { id: 1, qty: 1 },
            { id: 2, qty: 3 },
        ]);
    });

    it('removes the targeted line', () => {
        const carts = [{ id: 1 }, { id: 2 }];

        expect(applyCartAction(carts, { type: 'remove', cartId: 1 })).toEqual([{ id: 2 }]);
    });

    it('ignores unknown actions', () => {
        const carts = [{ id: 1 }];

        expect(applyCartAction(carts, { type: 'nope' })).toBe(carts);
    });
});

describe('withoutOptimistic', () => {
    it('drops placeholders but keeps persisted lines', () => {
        const carts = [
            { id: 'optimistic-7-1', __optimistic: true },
            { id: 12 },
        ];

        expect(withoutOptimistic(carts)).toEqual([{ id: 12 }]);
    });
});

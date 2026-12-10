<?php

namespace App\Services;

use App\Exceptions\CartException;
use App\Http\Resources\CartResource;
use App\Models\Cart;
use App\Models\Product;
use App\Support\CartLineSignature;

/**
 * Owns the active-cart lifecycle: adding lines, changing quantity, removing
 * lines, and building the cart state the POS renders.
 *
 * Extracted from `TransactionController` (ADR 0001: controllers stay thin and
 * delegate to services). The POS calls these through XHR and renders the
 * returned state, so the shape produced by `stateFor()` is a contract with
 * `resources/js/Services/transactions.js`.
 */
class CartService
{
    public function __construct(
        private readonly PricingService $pricingService,
        private readonly LoyaltyService $loyaltyService,
        private readonly ModifierService $modifierService,
        private readonly UnitConversionService $unitConversionService,
        private readonly CashierShiftService $cashierShiftService,
    ) {}

    /** Active (non-held) cart lines for a cashier, newest first. */
    public function activeCarts(int $cashierId)
    {
        return Cart::with(['product', 'unit', 'modifiers'])
            ->where('cashier_id', $cashierId)
            ->active()
            ->latest()
            ->get();
    }

    /**
     * The payload the POS renders after a cart mutation.
     *
     * Kept in one place so add/update/remove all return an identical shape.
     */
    public function stateFor(int $cashierId, ?object $activeShift = null): array
    {
        $carts = $this->activeCarts($cashierId);

        $activeShift?->loadMissing('warehouse.outlet');
        $outlet = $activeShift?->warehouse?->outlet;

        $pricingPreview = $this->pricingService->previewCart($carts, null, null, $outlet);

        return [
            'items' => CartResource::collection($carts)->resolve(),
            'carts_total' => (float) $carts->sum('price'),
            'pricing_preview' => $this->loyaltyService->previewCheckout(
                $pricingPreview,
                null,
                ['manual_discount' => 0, 'shipping_cost' => 0, 'redeem_points' => 0],
                null,
                $outlet,
            ),
        ];
    }

    /** Active shift for a cashier, used to resolve the outlet for pricing. */
    public function activeShiftFor(int $cashierId): ?object
    {
        return $this->cashierShiftService->getActiveShiftForUser($cashierId);
    }

    /**
     * Add (or merge) a product line.
     *
     * @throws CartException when the product/unit/stock cannot satisfy the line
     */
    public function add(int $cashierId, ?int $warehouseId, array $data): Cart
    {
        $product = Product::whereId($data['product_id'])->first();

        if (! $product) {
            throw new CartException('Product not found.', 404);
        }

        $qty = $data['qty'];
        $modifierIds = $data['modifier_ids'] ?? [];
        $snapshot = $this->modifierService->selectionSnapshot($product, $modifierIds);
        $modifierDelta = $this->modifierService->deltaFor($snapshot);
        $note = $data['note'] ?? null;
        $lineSignature = CartLineSignature::make(array_column($snapshot, 'modifier_id'), $note);

        // Composite branch skips unit logic; a null unit_id is fine there.
        $unitId = null;
        $conversionFactor = 1;
        $pricePerUnit = $qty;

        if ($product->is_composite) {
            $product->load('components');

            foreach ($product->components as $component) {
                $needed = (float) $component->pivot->qty * $qty;
                $whProduct = $component->warehouses()->where('warehouse_id', $warehouseId)->first();
                $avail = $whProduct?->pivot->stock ?? 0;

                if ($avail < $needed) {
                    throw new CartException("Stok {$component->title} tidak mencukupi.");
                }
            }

            // Composite price = sum of component prices.
            $sellPrice = (int) $product->components->sum(fn ($c) => $c->sell_price * (float) $c->pivot->qty);
            $pricePerUnit = $qty;
        } else {
            $unitId = isset($data['unit_id']) ? (int) $data['unit_id'] : $product->baseUnit()?->id;

            // Reject an explicitly provided unit that does not belong to this product.
            if (! empty($data['unit_id'] ?? null) && ! $product->units()->whereKey($unitId)->exists()) {
                throw new CartException('Satuan tidak valid untuk produk ini.');
            }

            if ($product->tracksStock()) {
                $baseQty = $this->unitConversionService->toBaseUnit($product, $unitId, $qty);

                $availableStock = $warehouseId
                    ? (int) ($product->warehouses()->where('warehouse_id', $warehouseId)->first()?->pivot->stock ?? 0)
                    : (int) $product->stock;

                if ($availableStock < $baseQty) {
                    throw new CartException('Stok tidak mencukupi.');
                }
            }

            if ($product->is_weighted) {
                // Produk curah: `qty` adalah gram utuh (integer) dan
                // `products.sell_price` adalah harga per kilogram, sehingga
                // harga baris harus dihitung per gram agar tidak 1000x lipat.
                $qty = (int) round($qty);
                app(WeightedProductService::class)->assertWeight($qty);

                $sellPrice = (int) $product->sell_price;
                $conversionFactor = 1;
                $pricePerUnit = $qty / WeightedProductService::GRAMS_PER_UNIT;
            } else {
                $sellPrice = $this->unitConversionService->getSellPrice($product, $unitId);
                $conversionFactor = $product->units()->where('unit_id', $unitId)->first()?->pivot->conversion_factor ?? 1;
                $pricePerUnit = $qty;
            }
        }

        $unitPrice = $sellPrice + $modifierDelta;

        $cart = Cart::with(['product', 'modifiers'])
            ->where('product_id', $data['product_id'])
            ->where('cashier_id', $cashierId)
            ->where('unit_id', $unitId)
            ->where('line_signature', $lineSignature)
            ->active()
            ->first();

        if ($cart) {
            $cart->increment('qty', $qty);
            $cart->refresh();

            // Harga dihitung ulang dari total qty baris, bukan hanya penambahannya.
            // Produk timbang memakai gram, jadi dibagi 1000 agar tetap per gram.
            $totalUnits = $product->is_weighted
                ? $cart->qty / WeightedProductService::GRAMS_PER_UNIT
                : $cart->qty;

            $cart->price = (int) round($unitPrice * $totalUnits);
            $cart->save();

            return $cart;
        }

        $cart = Cart::create([
            'cashier_id' => $cashierId,
            'warehouse_id' => $warehouseId,
            'product_id' => $data['product_id'],
            'unit_id' => $unitId,
            'conversion_factor' => $conversionFactor,
            'qty' => $qty,
            'price' => (int) round($unitPrice * $pricePerUnit),
            'note' => $note,
            'line_signature' => $lineSignature,
        ]);

        $cart->modifiers()->createMany($snapshot);

        return $cart;
    }

    /** Change the quantity of one active line, re-checking stock. */
    public function updateQuantity(int $cashierId, int $cartId, $qty, ?int $warehouseId): Cart
    {
        $cart = Cart::with('product')
            ->whereId($cartId)
            ->where('cashier_id', $cashierId)
            ->first();

        if (! $cart) {
            throw new CartException('Cart item not found', 404);
        }

        $product = $cart->product;

        if (! $product) {
            throw new CartException('Produk tidak ditemukan', 404);
        }

        $cart->loadMissing('modifiers');
        $modifierDelta = (int) $cart->modifiers->sum('price_delta');

        if ($product->is_composite) {
            $product->load('components');
        }

        if ($product->is_composite || $product->tracksStock()) {
            $baseQty = $product->is_composite
                ? (int) $qty
                : $this->unitConversionService->toBaseUnit($product, $cart->unit_id, $qty);

            $availableStock = $warehouseId
                ? (int) ($product->warehouses()->where('warehouse_id', $warehouseId)->first()?->pivot->stock ?? 0)
                : (int) $product->stock;

            if ($availableStock < $baseQty) {
                throw new CartException('Stok tidak mencukupi. Tersedia: '.$availableStock);
            }
        }

        $baseUnitPrice = $product->is_composite
            ? (int) $product->components->sum(fn ($c) => $c->sell_price * (float) $c->pivot->qty)
            : $this->unitConversionService->getSellPrice($product, $cart->unit_id);

        $cart->qty = $qty;
        $cart->price = ($baseUnitPrice + $modifierDelta) * $qty;
        $cart->save();

        return $cart;
    }

    /** Remove one active line. */
    public function remove(int $cashierId, int $cartId): void
    {
        $cart = Cart::whereId($cartId)
            ->where('cashier_id', $cashierId)
            ->active()
            ->first();

        if (! $cart) {
            throw new CartException('Cart not found', 404);
        }

        $cart->delete();
    }
}

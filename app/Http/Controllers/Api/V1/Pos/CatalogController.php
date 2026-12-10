<?php

namespace App\Http\Controllers\Api\V1\Pos;

use App\Http\Controllers\Controller;
use App\Http\Requests\Pos\ScanProductRequest;
use App\Http\Resources\ProductResource;
use App\Http\Traits\ApiResponder;
use App\Models\Product;
use App\Services\CashierShiftService;
use App\Services\WeightedProductService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CatalogController extends Controller
{
    use ApiResponder;

    public function __construct(
        private readonly CashierShiftService $cashierShiftService,
        private readonly WeightedProductService $weightedProductService,
    ) {}

    public function products(Request $request): JsonResponse
    {
        $shift = $this->cashierShiftService->getActiveShiftForUser($request->user()->id);
        $warehouseId = $shift?->warehouse_id;

        $products = Product::query()
            // Induk varian tidak dijual langsung — stoknya nol dan tidak punya
            // harga final, jadi harus hilang dari katalog kasir.
            ->where('is_variant_parent', false)
            ->with(['category', 'modifierGroups.modifiers', 'modifierOverrides'])
            ->when($warehouseId, function ($q) use ($warehouseId) {
                $q->where(function ($sub) use ($warehouseId) {
                    $sub->where('track_stock', false)
                        ->orWhereHas('warehouses', fn ($w) => $w->where('product_warehouse.warehouse_id', $warehouseId)
                            ->where('product_warehouse.stock', '>', 0));
                });
            }, function ($q) {
                $q->where(fn ($sub) => $sub->where('track_stock', false)->orWhere('stock', '>', 0));
            })
            ->when($request->string('search')->toString(), function ($q, $search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('title', 'like', "%{$search}%")
                        ->orWhere('barcode', 'like', "%{$search}%")
                        ->orWhere('sku', 'like', "%{$search}%");
                });
            })
            ->when($request->integer('category_id'), fn ($q, $id) => $q->where('category_id', $id))
            ->latest()
            ->paginate($this->perPage());

        $products->through(function (Product $product) use ($warehouseId) {
            $data = (new ProductResource($product))->resolve();
            $data['stock'] = $warehouseId
                ? (int) ($product->warehouses()->where('warehouse_id', $warehouseId)->first()?->pivot->stock ?? 0)
                : (int) $product->stock;

            return $data;
        });

        return $this->paginated($products);
    }

    public function scan(ScanProductRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $shift = $this->cashierShiftService->getActiveShiftForUser($request->user()->id);
        $warehouseId = $shift?->warehouse_id;

        $product = Product::whereRaw('LOWER(barcode) = ?', [strtolower($validated['barcode'])])
            ->where('is_variant_parent', false)
            ->when($warehouseId, fn ($q) => $q->whereHas('warehouses', fn ($w) => $w->where('product_warehouse.warehouse_id', $warehouseId)))
            ->first();

        if (! $product) {
            return $this->notFound('Produk dengan barcode tersebut tidak ditemukan.');
        }

        $stock = $warehouseId
            ? (int) ($product->warehouses()->where('warehouse_id', $warehouseId)->first()?->pivot->stock ?? 0)
            : (int) $product->stock;

        $data = (new ProductResource($product->load(['category', 'modifierGroups.modifiers', 'modifierOverrides'])))->resolve();
        $data['stock'] = $stock;
        $data['units'] = $product->units()->get()->map(fn ($u) => [
            'id' => $u->id,
            'name' => $u->name,
            'conversion_factor' => (float) $u->pivot->conversion_factor,
        ]);

        // Produk timbang: kasir butuh harga per kg + preset berat untuk
        // menghitung langsung setelah scan, tanpa membuka layar lain.
        if ($product->is_weighted) {
            $data['weight'] = $this->weightedProductService->describe($product);
        }

        return $this->ok($data, 'Produk ditemukan');
    }
}

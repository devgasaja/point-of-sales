<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Http\Requests\Product\StoreProductVariantRequest;
use App\Http\Requests\Product\UpdateProductWeightRequest;
use App\Models\Category;
use App\Models\Product;
use App\Services\AuditLogService;
use App\Services\ProductVariantService;
use App\Services\WeightedProductService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Varian produk & produk timbang.
 *
 * Dipisah dari `ProductController` karena alurnya berbeda: induk varian tidak
 * punya stok sendiri, dan produk timbang punya aturan harga per kilogram.
 */
class ProductVariantController extends Controller
{
    public function __construct(
        private readonly ProductVariantService $variantService,
        private readonly WeightedProductService $weightedService,
        private readonly AuditLogService $auditLogService,
    ) {}

    /**
     * Daftar produk induk varian + produk timbang dalam satu layar.
     */
    public function index(): Response
    {
        return Inertia::render('Dashboard/Products/Variants', [
            'parents' => Product::where('is_variant_parent', true)
                ->with(['variants' => fn ($q) => $q->with('category')])
                ->withCount('variants')
                ->orderBy('title')
                ->get(),
            'weighted' => Product::weighted()
                ->where('is_variant_parent', false)
                ->with('category')
                ->orderBy('title')
                ->get(),
            'categories' => Category::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function store(StoreProductVariantRequest $request): RedirectResponse
    {
        $parent = $this->variantService->createParent($request->validated());

        $this->auditLogService->log(
            event: 'product.variant_parent.created',
            module: 'products',
            auditable: $parent,
            description: "Induk varian {$parent->title} dibuat",
            after: $parent->only(['title', 'sku', 'category_id']),
        );

        return back()->with('success', "Produk varian {$parent->title} berhasil dibuat.");
    }

    /**
     * Perbarui struktur varian sebuah induk.
     */
    public function sync(StoreProductVariantRequest $request, Product $product): RedirectResponse
    {
        abort_unless($product->is_variant_parent, 404);

        $this->variantService->syncVariants($product, $request->validated()['variants']);

        $this->auditLogService->log(
            event: 'product.variant_parent.synced',
            module: 'products',
            auditable: $product,
            description: "Varian {$product->title} diperbarui",
            meta: ['variant_count' => count($request->validated()['variants'])],
        );

        return back()->with('success', "Varian {$product->title} berhasil diperbarui.");
    }

    /**
     * Tandai produk sebagai produk timbang (harga dibaca per kilogram).
     */
    public function updateWeight(UpdateProductWeightRequest $request, Product $product): RedirectResponse
    {
        abort_if($product->is_variant_parent, 422, 'Induk varian tidak bisa dijual per berat.');

        $before = ['is_weighted' => $product->is_weighted, 'weight_presets' => $product->weight_presets];

        $product->update([
            'is_weighted' => $request->boolean('is_weighted'),
            'weight_presets' => $request->boolean('is_weighted')
                ? $request->input('weight_presets')
                : null,
        ]);

        $this->auditLogService->log(
            event: 'product.weight.updated',
            module: 'products',
            auditable: $product,
            description: $product->is_weighted
                ? "Produk {$product->title} diatur sebagai produk timbang"
                : "Produk {$product->title} tidak lagi dijual per berat",
            before: $before,
            after: ['is_weighted' => $product->is_weighted, 'weight_presets' => $product->weight_presets],
        );

        return back()->with('success', 'Pengaturan produk timbang disimpan.');
    }

    /**
     * Data pendukung untuk kalkulator timbang di POS.
     */
    public function calculator(Product $product): JsonResponse
    {
        $this->weightedService->assertWeighted($product);

        return response()->json($this->weightedService->describe($product));
    }
}

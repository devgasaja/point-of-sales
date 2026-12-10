<?php

namespace Tests\Feature\Products;

use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use App\Services\ProductVariantService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class ProductVariantTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;

    protected Category $category;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);
        $this->admin = User::where('email', 'arya@gmail.com')->first();
        $this->admin->markEmailAsVerified();

        $this->category = Category::create([
            'name' => 'Mie Instan',
            'description' => 'Kategori varian',
            'image' => 'category.png',
        ]);
    }

    protected function parentPayload(array $variantOverrides = []): array
    {
        return [
            'title' => 'Indomie',
            'sku' => 'IDM-001',
            'category_id' => $this->category->id,
            'buy_price' => 2500,
            'sell_price' => 3000,
            'variants' => [
                array_merge([
                    'variant_name' => 'Goreng',
                    'sku' => 'IDM-GRG',
                    'barcode' => '8991111111111',
                    'buy_price' => 2600,
                    'sell_price' => 3200,
                ], $variantOverrides[0] ?? []),
                array_merge([
                    'variant_name' => 'Soto',
                    'sku' => 'IDM-SOT',
                    'barcode' => '8992222222222',
                    'buy_price' => 2500,
                    'sell_price' => 3100,
                ], $variantOverrides[1] ?? []),
            ],
        ];
    }

    public function test_admin_can_create_variant_parent_with_variants(): void
    {
        $response = $this->actingAs($this->admin)
            ->post(route('product-variants.store'), $this->parentPayload());

        $response->assertRedirect();
        $response->assertSessionHasNoErrors();

        $parent = Product::where('sku', 'IDM-001')->first();
        $this->assertNotNull($parent);
        $this->assertTrue($parent->is_variant_parent);
        $this->assertCount(2, $parent->variants);

        // Varian mewarisi kategori induk agar laporan kategori tidak pecah.
        foreach ($parent->variants as $variant) {
            $this->assertSame($this->category->id, $variant->category_id);
            $this->assertFalse($variant->is_variant_parent);
            $this->assertSame(0, $variant->stock);
        }
    }

    public function test_variant_parent_is_excluded_from_sellable_scope(): void
    {
        $this->actingAs($this->admin)
            ->post(route('product-variants.store'), $this->parentPayload());

        $sellable = Product::sellable()->get();

        // Induk tidak boleh muncul di katalog POS, varian harus muncul.
        $this->assertCount(2, $sellable);
        $this->assertEqualsCanonicalizing(
            ['Goreng', 'Soto'],
            $sellable->pluck('variant_name')->all()
        );
        $this->assertFalse($sellable->contains('is_variant_parent', true));
    }

    public function test_duplicate_variant_barcode_is_rejected(): void
    {
        $payload = $this->parentPayload([
            ['barcode' => '8991111111111'],
            ['barcode' => '8991111111111'],
        ]);

        $response = $this->actingAs($this->admin)
            ->post(route('product-variants.store'), $payload);

        $response->assertSessionHasErrors('variants.1.barcode');
        $this->assertSame(0, Product::count());
    }

    public function test_variant_barcode_clashing_with_existing_product_is_rejected(): void
    {
        Product::create([
            'category_id' => $this->category->id,
            'title' => 'Produk Lain',
            'sku' => 'LAIN-001',
            'barcode' => '8991111111111',
            'buy_price' => 1000,
            'sell_price' => 1500,
            'stock' => 0,
        ]);

        $response = $this->actingAs($this->admin)
            ->post(route('product-variants.store'), $this->parentPayload());

        $response->assertSessionHasErrors('variants.0.barcode');
    }

    public function test_sync_variants_updates_adds_and_removes(): void
    {
        $service = app(ProductVariantService::class);
        $parent = $service->createParent($this->parentPayload());
        $goreng = $parent->variants->firstWhere('variant_name', 'Goreng');
        $soto = $parent->variants->firstWhere('variant_name', 'Soto');

        $service->syncVariants($parent, [
            ['id' => $goreng->id, 'variant_name' => 'Goreng Spesial', 'sku' => 'IDM-GRG', 'sell_price' => 3500],
            ['variant_name' => 'Ayam Bawang', 'sku' => 'IDM-AB', 'sell_price' => 3300],
        ]);

        $parent->refresh();
        $this->assertCount(2, $parent->variants);
        $this->assertSame('Goreng Spesial', $goreng->fresh()->variant_name);

        // Varian yang dihapus dari form ikut terhapus karena stoknya nol.
        $this->assertNull($soto->fresh());
        $this->assertNotNull($parent->variants->firstWhere('variant_name', 'Ayam Bawang'));
    }

    public function test_variant_with_stock_cannot_be_deleted(): void
    {
        $service = app(ProductVariantService::class);
        $parent = $service->createParent($this->parentPayload());
        $goreng = $parent->variants->firstWhere('variant_name', 'Goreng');

        $goreng->update(['stock' => 5]);

        $this->expectException(ValidationException::class);

        $service->detachVariant($goreng);
    }

    public function test_variants_page_renders_with_parents(): void
    {
        $service = app(ProductVariantService::class);
        $service->createParent($this->parentPayload());

        $response = $this->actingAs($this->admin)->get(route('product-variants.index'));

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('Dashboard/Products/Variants')
            ->has('parents', 1)
            ->has('parents.0.variants', 2)
            ->has('weighted', 0)
            ->has('categories')
        );
    }

    public function test_calculator_endpoint_returns_presets_for_weighted_product(): void
    {
        $product = Product::create([
            'category_id' => $this->category->id,
            'title' => 'Gula Pasir',
            'sku' => 'GLA-001',
            'buy_price' => 12000,
            'sell_price' => 15000,
            'stock' => 50,
            'is_weighted' => true,
            'weight_presets' => [500, 1000],
        ]);

        $response = $this->actingAs($this->admin)
            ->getJson(route('product-variants.calculator', $product));

        $response->assertOk();
        $response->assertJsonPath('price_per_kg', 15000);
        $response->assertJsonCount(2, 'presets');
    }

    public function test_calculator_rejects_non_weighted_product(): void
    {
        $product = Product::create([
            'category_id' => $this->category->id,
            'title' => 'Produk Biasa',
            'sku' => 'B-001',
            'buy_price' => 1000,
            'sell_price' => 1500,
            'stock' => 5,
        ]);

        $this->actingAs($this->admin)
            ->getJson(route('product-variants.calculator', $product))
            ->assertStatus(422);
    }

    public function test_variant_created_without_flag_is_not_treated_as_weighted(): void
    {
        // Regresi: varian dan produk curah berbagi tabel & resource. Varian biasa
        // tidak boleh ikut ditandai curah, karena harga jualnya akan dibagi 1000
        // dan qty-nya dianggap gram saat checkout.
        $parent = app(ProductVariantService::class)
            ->createParent($this->parentPayload());

        $variant = $parent->variants()->firstOrFail();

        $this->assertFalse((bool) $variant->is_weighted);
        $this->assertNull($variant->weight_presets);
        $this->assertSame(0, Product::weighted()->count());
        $this->assertTrue($variant->getAttribute('is_variant_parent') === false);
    }

    public function test_weighted_flag_is_opt_in_for_variants(): void
    {
        $parent = app(ProductVariantService::class)->createParent($this->parentPayload([
            ['is_weighted' => true, 'weight_presets' => [250, 500]],
        ]));

        $weighted = $parent->variants()->where('sku', 'IDM-GRG')->firstOrFail();
        $plain = $parent->variants()->where('sku', 'IDM-SOT')->firstOrFail();

        $this->assertTrue((bool) $weighted->is_weighted);
        $this->assertSame([250, 500], $weighted->weightPresetValues());
        $this->assertFalse((bool) $plain->is_weighted);
        $this->assertSame(1, Product::weighted()->count());
    }

    public function test_rollback_and_remigrate_preserves_existing_products(): void
    {
        $category = Category::create([
            'name' => 'Sembako',
            'description' => 'Data lama',
            'image' => 'category.png',
        ]);

        $legacy = Product::create([
            'category_id' => $category->id,
            'title' => 'Beras Premium',
            'sku' => 'LAMA-001',
            'barcode' => '8999000000001',
            'buy_price' => 12000,
            'sell_price' => 15000,
            'stock' => 42,
        ]);

        $migration = require database_path('migrations/2026_12_08_000001_add_variants_and_weighted_products.php');

        // Deploy di data nyata: down() lalu up() harus bisa bolak-balik tanpa
        // kehilangan baris produk yang sudah ada.
        $migration->down();
        $this->assertFalse(Schema::hasColumn('products', 'is_weighted'));

        $migration->up();

        $fresh = Product::findOrFail($legacy->id);

        // Produk lama tidak boleh tiba-tiba dianggap curah: harga jualnya akan
        // dibagi 1000 dan qty-nya dibaca sebagai gram saat checkout.
        $this->assertFalse((bool) $fresh->is_weighted);
        $this->assertNull($fresh->parent_id);
        $this->assertFalse((bool) $fresh->is_variant_parent);
        $this->assertNull($fresh->weight_presets);
        $this->assertSame('Beras Premium', $fresh->title);
        $this->assertSame('8999000000001', $fresh->barcode);
        $this->assertSame(15000, (int) $fresh->sell_price);
        $this->assertSame(42, (int) $fresh->stock);
        $this->assertSame(1, Product::count());
    }

    public function test_remigrated_schema_exposes_variant_and_weight_columns(): void
    {
        $migration = require database_path('migrations/2026_12_08_000001_add_variants_and_weighted_products.php');
        $migration->down();
        $migration->up();

        foreach (['parent_id', 'variant_name', 'variant_sort', 'is_variant_parent', 'is_weighted', 'weight_presets'] as $column) {
            $this->assertTrue(Schema::hasColumn('products', $column), "Kolom {$column} hilang setelah migrasi.");
        }

        $indexes = collect(Schema::getIndexes('products'))->pluck('name');

        $this->assertTrue($indexes->contains('products_barcode_lookup_index'));
        $this->assertTrue($indexes->contains('products_parent_id_variant_sort_index'));
        $this->assertTrue($indexes->contains('products_is_weighted_index'));
    }

    public function test_variant_cannot_be_attached_to_non_parent(): void
    {
        $plain = Product::create([
            'category_id' => $this->category->id,
            'title' => 'Produk Tunggal',
            'sku' => 'TGL-001',
            'buy_price' => 1000,
            'sell_price' => 1500,
            'stock' => 0,
        ]);

        $this->expectException(ValidationException::class);

        app(ProductVariantService::class)->attachVariant($plain, [
            'variant_name' => 'X',
            'sku' => 'TGL-X',
        ]);
    }
}

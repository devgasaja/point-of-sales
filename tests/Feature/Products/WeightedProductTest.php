<?php

namespace Tests\Feature\Products;

use App\Http\Resources\CartResource;
use App\Http\Resources\ProductResource;
use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\CartService;
use App\Services\CashierShiftService;
use App\Services\CheckoutService;
use App\Services\ThermalPrintService;
use App\Services\WeightedProductService;
use App\Support\Checkout\CheckoutContext;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

/**
 * Produk timbang (curah) — kebutuhan utama segmen grosir.
 *
 * Harga `sell_price` selalu berarti per kilogram; kasir memasukkan gram.
 */
class WeightedProductTest extends TestCase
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
            'name' => 'Bahan Pokok',
            'description' => 'Sembako curah',
            'image' => 'category.png',
        ]);
    }

    protected function weightedProduct(array $overrides = []): Product
    {
        return Product::create(array_merge([
            'category_id' => $this->category->id,
            'title' => 'Beras Premium',
            'sku' => 'BRS-001',
            'buy_price' => 12000,
            'sell_price' => 15000,
            'stock' => 100,
            'is_weighted' => true,
            'weight_presets' => [500, 1000],
        ], $overrides));
    }

    public function test_receipt_prints_weight_instead_of_count_for_weighted_lines(): void
    {
        $product = $this->weightedProduct(['stock' => 10000]);

        $warehouse = Warehouse::create([
            'name' => 'Gudang Curah',
            'code' => 'WH-CURAH',
            'is_active' => true,
        ]);
        $warehouse->products()->attach($product->id, ['stock' => 10000]);

        app(CashierShiftService::class)->openShift(
            $this->admin,
            $this->admin,
            0,
            null,
            $warehouse->id,
        );

        app(CartService::class)->add($this->admin->id, $warehouse->id, [
            'product_id' => $product->id,
            'qty' => 250,
        ]);

        $context = new CheckoutContext(
            userId: $this->admin->id,
            customer: null,
            voucher: null,
            manualDiscount: 0,
            shippingCost: 0,
            requestedRedeemPoints: 0,
            isPayLater: false,
            dueDate: null,
            orderType: null,
            note: null,
            customerNpwp: null,
            isCashPayment: true,
            cashAmount: 100000,
            paymentGateway: null,
            useTenders: false,
            tenderInput: [],
            outlet: null,
            bankAccountId: null,
        );

        $transaction = app(CheckoutService::class)->execute($context)->transaction;

        // Rp15.000/kg x 0,25 kg = Rp3.750 — bukan 1000x lipat. PPN 11% dari
        // pengaturan seeder menambah pajak, jadi periksa baris & totalnya.
        $detail = $transaction->details->first();
        $this->assertSame(250, (int) $detail->qty);
        $this->assertSame(3750, (int) $detail->price);
        $this->assertLessThan(5000, (int) $transaction->grand_total);

        $text = app(ThermalPrintService::class)
            ->generateReceiptText($transaction->fresh()->load(['details.product', 'details.modifiers']));

        // Pelanggan harus melihat berat, bukan "250x" yang berarti 250 kemasan.
        $this->assertStringContainsString('250 g', $text);
        $this->assertStringNotContainsString('250x', $text);
    }

    public function test_weighted_product_is_added_to_cart_as_whole_grams(): void
    {
        $product = $this->weightedProduct(['stock' => 10000]);

        $cart = app(CartService::class)->add($this->admin->id, null, [
            'product_id' => $product->id,
            'qty' => 250,
        ]);

        // Kolom qty INTEGER: 250 gram disimpan apa adanya, bukan 0,25.
        $this->assertSame(250, (int) $cart->qty);
        // Rp15.000/kg x 0,25 kg = Rp3.750, bukan Rp3.750.000.
        $this->assertSame(3750, (int) $cart->price);
    }

    public function test_weighted_cart_line_accumulates_grams_and_reprices_per_gram(): void
    {
        $product = $this->weightedProduct(['stock' => 10000]);
        $service = app(CartService::class);

        $service->add($this->admin->id, null, ['product_id' => $product->id, 'qty' => 250]);
        $cart = $service->add($this->admin->id, null, ['product_id' => $product->id, 'qty' => 750]);

        // Baris digabung menjadi 1000 gram = 1 kg x Rp15.000.
        $this->assertSame(1000, (int) $cart->qty);
        $this->assertSame(15000, (int) $cart->price);
    }

    public function test_non_weighted_product_price_is_unchanged(): void
    {
        $product = $this->weightedProduct([
            'is_weighted' => false,
            'weight_presets' => null,
            'sell_price' => 15000,
            'stock' => 100,
        ]);

        $cart = app(CartService::class)->add($this->admin->id, null, [
            'product_id' => $product->id,
            'qty' => 3,
        ]);

        $this->assertSame(3, (int) $cart->qty);
        $this->assertSame(45000, (int) $cart->price);
    }

    public function test_weighted_cart_exposes_human_readable_quantity_label(): void
    {
        $product = $this->weightedProduct(['stock' => 10000]);

        $cart = app(CartService::class)->add($this->admin->id, null, [
            'product_id' => $product->id,
            'qty' => 250,
        ]);

        $payload = (new CartResource(
            $cart->fresh()->load(['product', 'unit', 'modifiers'])
        ))->resolve();

        $this->assertTrue($payload['product']['is_weighted']);
        $this->assertSame('250 g', $payload['qty_label']);
    }

    public function test_price_is_calculated_per_kilogram(): void
    {
        $service = app(WeightedProductService::class);

        // Rp 15.000/kg untuk 750 gram = Rp 11.250.
        $this->assertSame(11250, $service->lineTotal(750, 15000));
        $this->assertSame(15000, $service->lineTotal(1000, 15000));
        $this->assertSame(3750, $service->lineTotal(250, 15000));
        // 1 gram pada harga Rp 15.000/kg = Rp 15.
        $this->assertSame(15, $service->lineTotal(1, 15000));
    }

    public function test_zero_weight_is_rejected(): void
    {
        $this->expectException(ValidationException::class);

        app(WeightedProductService::class)->lineTotal(0, 15000);
    }

    public function test_negative_weight_is_rejected(): void
    {
        $this->expectException(ValidationException::class);

        app(WeightedProductService::class)->lineTotal(-100, 15000);
    }

    public function test_weight_above_limit_is_rejected(): void
    {
        $this->expectException(ValidationException::class);

        app(WeightedProductService::class)->lineTotal(100_001, 15000);
    }

    public function test_describe_exposes_presets_with_totals(): void
    {
        $described = app(WeightedProductService::class)->describe($this->weightedProduct());

        $this->assertSame('Beras Premium', $described['title']);
        $this->assertSame(15000, $described['price_per_kg']);
        $this->assertSame([
            ['grams' => 500, 'label' => '500 g', 'total' => 7500],
            ['grams' => 1000, 'label' => '1 kg', 'total' => 15000],
        ], $described['presets']);
    }

    public function test_default_presets_used_when_none_configured(): void
    {
        $product = $this->weightedProduct(['weight_presets' => null]);

        $this->assertSame([250, 500, 1000], $product->weightPresetValues());
    }

    public function test_format_weight_handles_grams_and_kilograms(): void
    {
        $service = app(WeightedProductService::class);

        $this->assertSame('250 g', $service->formatWeight(250));
        $this->assertSame('1 kg', $service->formatWeight(1000));
        $this->assertSame('1,5 kg', $service->formatWeight(1500));
        $this->assertSame('2,25 kg', $service->formatWeight(2250));
    }

    public function test_catalog_exposes_weight_flags_for_pos(): void
    {
        $product = $this->weightedProduct(['weight_presets' => [250, 500]]);

        $data = (new ProductResource($product))->resolve();

        // POS membuka kalkulator berat hanya jika kedua flag ini ada.
        $this->assertTrue($data['is_weighted']);
        $this->assertSame([250, 500], $data['weight_presets']);
    }

    public function test_admin_can_flag_product_as_weighted(): void
    {
        $product = $this->weightedProduct(['is_weighted' => false, 'weight_presets' => null]);

        $response = $this->actingAs($this->admin)->put(
            route('product-variants.weight', $product),
            ['is_weighted' => true, 'weight_presets' => [1000, 250, 500, 250]]
        );

        $response->assertRedirect();
        $response->assertSessionHasNoErrors();

        $product->refresh();
        $this->assertTrue($product->is_weighted);
        // Preset dinormalkan: unik dan terurut.
        $this->assertSame([250, 500, 1000], $product->weight_presets);
    }

    public function test_unflagging_weighted_product_clears_presets(): void
    {
        $product = $this->weightedProduct();

        $this->actingAs($this->admin)->put(
            route('product-variants.weight', $product),
            ['is_weighted' => false]
        )->assertSessionHasNoErrors();

        $product->refresh();
        $this->assertFalse($product->is_weighted);
        $this->assertNull($product->weight_presets);
    }

    public function test_weighted_scope_returns_only_weighted_products(): void
    {
        $this->weightedProduct();
        Product::create([
            'category_id' => $this->category->id,
            'title' => 'Produk Biasa',
            'sku' => 'B-001',
            'buy_price' => 1000,
            'sell_price' => 1500,
            'stock' => 10,
        ]);

        $this->assertSame(1, Product::weighted()->count());
    }
}

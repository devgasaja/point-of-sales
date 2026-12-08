<?php

namespace Tests\Feature\Transactions;

use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\CashierShiftService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class TransactionValidationTest extends TestCase
{
    use RefreshDatabase;

    private User $cashier;

    private Category $category;

    private Warehouse $warehouse;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->cashier = User::where('email', 'cashier@gmail.com')->firstOrFail();
        $this->cashier->markEmailAsVerified();
        $this->actingAs($this->cashier);

        $category = Category::create([
            'name' => 'Kategori Validasi',
            'image' => 'categories/test.jpg',
            'description' => 'Kategori validasi',
        ]);

        $warehouse = Warehouse::create([
            'code' => 'PUSAT',
            'name' => 'Gudang Pusat',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);

        $this->category = $category;
        $this->warehouse = $warehouse;

        app(CashierShiftService::class)->openShift(
            $this->cashier,
            $this->cashier,
            100000,
            null,
            $warehouse->id
        );
    }

    public function test_pricing_preview_rejects_invalid_customer_and_discount(): void
    {
        $this->postJson(route('transactions.pricing-preview'), [
            'customer_id' => 999999,
            'discount' => -1,
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['customer_id', 'discount']);
    }

    public function test_add_to_cart_requires_product_and_qty(): void
    {
        $this->from(route('transactions.index'))
            ->post(route('transactions.addToCart'), [])
            ->assertSessionHasErrors(['product_id', 'qty']);
    }

    public function test_update_cart_requires_positive_integer_qty(): void
    {
        $this->from(route('transactions.index'))
            ->patch(route('transactions.updateCart', 1), ['qty' => 0])
            ->assertSessionHasErrors('qty');
    }

    public function test_hold_cart_rejects_overlong_label(): void
    {
        $this->from(route('transactions.index'))
            ->post(route('transactions.hold'), ['label' => str_repeat('a', 51)])
            ->assertSessionHasErrors('label');
    }

    /**
     * The POS adds items over XHR and renders the cart from the JSON payload.
     * An Inertia redirect here would reload every page prop on each scan.
     */
    public function test_add_to_cart_returns_cart_state_when_requested_as_json(): void
    {
        $product = $this->makeProduct();

        $response = $this->postJson(route('transactions.addToCart'), [
            'product_id' => $product->id,
            'sell_price' => $product->sell_price,
            'qty' => 1,
        ]);

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.items.0.product.id', $product->id)
            ->assertJsonStructure([
                'data' => [
                    'items',
                    'carts_total',
                    'pricing_preview' => ['items', 'summary'],
                ],
            ]);
    }

    public function test_add_to_cart_merges_repeated_scans_into_one_line(): void
    {
        $product = $this->makeProduct();

        $this->postJson(route('transactions.addToCart'), [
            'product_id' => $product->id,
            'sell_price' => $product->sell_price,
            'qty' => 1,
        ])->assertOk();

        $response = $this->postJson(route('transactions.addToCart'), [
            'product_id' => $product->id,
            'sell_price' => $product->sell_price,
            'qty' => 1,
        ]);

        $response->assertOk();
        $this->assertCount(1, $response->json('data.items'));
        $this->assertSame(2.0, (float) $response->json('data.items.0.qty'));
    }

    public function test_add_to_cart_returns_json_error_for_unknown_product(): void
    {
        // Rejected by FormRequest validation before the controller runs, but the
        // POS relies on a JSON error body (not an Inertia redirect) to toast it.
        $this->postJson(route('transactions.addToCart'), [
            'product_id' => 999999,
            'sell_price' => 1000,
            'qty' => 1,
        ])->assertStatus(422)
            ->assertJsonValidationErrors('product_id');
    }

    public function test_update_cart_returns_cart_state_when_requested_as_json(): void
    {
        $product = $this->makeProduct();

        $added = $this->postJson(route('transactions.addToCart'), [
            'product_id' => $product->id,
            'sell_price' => $product->sell_price,
            'qty' => 1,
        ]);

        $cartId = $added->json('data.items.0.id');

        $this->patchJson(route('transactions.updateCart', $cartId), ['qty' => 3])
            ->assertOk()
            ->assertJsonPath('data.items.0.qty', 3);
    }

    public function test_destroy_cart_returns_remaining_cart_state_as_json(): void
    {
        $product = $this->makeProduct();

        $added = $this->postJson(route('transactions.addToCart'), [
            'product_id' => $product->id,
            'sell_price' => $product->sell_price,
            'qty' => 1,
        ]);

        $cartId = $added->json('data.items.0.id');

        $this->deleteJson(route('transactions.destroyCart', $cartId))
            ->assertOk()
            ->assertJsonCount(0, 'data.items');
    }

    private function makeProduct(): Product
    {
        $product = Product::create([
            'category_id' => $this->category->id,
            'image' => 'product.png',
            'barcode' => 'BRCD-'.Str::upper(Str::random(10)),
            'title' => 'Produk Keranjang',
            'description' => 'Produk uji keranjang.',
            'buy_price' => 45000,
            'sell_price' => 60000,
            'stock' => 25,
            'tax_rate' => 0,
        ]);

        // Stock is resolved per warehouse, so the pivot row must exist.
        $this->warehouse->products()->attach($product->id, ['stock' => 25]);

        return $product;
    }
}

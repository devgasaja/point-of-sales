<?php

namespace Tests\Feature\Salesman;

use App\Models\Category;
use App\Models\Product;
use App\Models\Salesman;
use App\Models\SalesmanCommission;
use App\Models\SalesmanTarget;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\CashierShiftService;
use App\Services\CheckoutService;
use App\Services\SalesmanCommissionService;
use App\Support\Checkout\CheckoutContext;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SalesmanCommissionTest extends TestCase
{
    use RefreshDatabase;

    protected User $cashier;

    protected Warehouse $warehouse;

    protected Product $product;

    protected Salesman $salesman;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->cashier = User::where('email', 'cashier@gmail.com')->first();
        $this->cashier->markEmailAsVerified();

        $category = Category::create([
            'name' => 'Kategori Salesman',
            'image' => 'categories/test.jpg',
            'description' => 'Kategori untuk test salesman',
        ]);

        $this->warehouse = Warehouse::create([
            'code' => 'PUSAT-SLM',
            'name' => 'Gudang Salesman',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);

        $this->product = Product::create([
            'title' => 'Produk Salesman',
            'sku' => 'SKU-SLM-'.uniqid(),
            'buy_price' => 5000,
            'sell_price' => 10000,
            'stock' => 100,
            'image' => 'products/test.jpg',
            'barcode' => 'BC-SLM-'.uniqid(),
            'description' => 'Deskripsi produk test',
            'tax_rate' => 0,
            'category_id' => $category->id,
        ]);
        $this->warehouse->products()->attach($this->product->id, ['stock' => 100]);

        app(CashierShiftService::class)->openShift(
            $this->cashier,
            $this->cashier,
            0,
            null,
            $this->warehouse->id,
        );

        $this->salesman = Salesman::create([
            'code' => 'SLM-TEST',
            'name' => 'Salesman Test',
            'commission_percent' => 2.5,
            'is_active' => true,
        ]);

        $this->actingAs($this->cashier);
    }

    private function checkoutWithSalesman(?int $salesmanId, int $cash = 100000): CheckoutContext
    {
        $this->post(route('transactions.addToCart'), [
            'product_id' => $this->product->id,
            'sell_price' => 10000,
            'qty' => 1,
        ]);

        return new CheckoutContext(
            userId: $this->cashier->id,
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
            cashAmount: $cash,
            paymentGateway: null,
            useTenders: false,
            tenderInput: [],
            outlet: null,
            bankAccountId: null,
            salesmanId: $salesmanId,
        );
    }

    public function test_checkout_with_salesman_records_commission(): void
    {
        $result = app(CheckoutService::class)->execute($this->checkoutWithSalesman($this->salesman->id));

        $this->assertSame($this->salesman->id, $result->transaction->salesman_id);

        $commission = SalesmanCommission::firstOrFail();
        $this->assertSame($this->salesman->id, $commission->salesman_id);
        $this->assertSame($result->transaction->id, $commission->transaction_id);
        $this->assertSame(10000, $commission->base_amount);
        $this->assertSame(250, $commission->commission_amount); // 2.5% dari 10.000
        $this->assertSame(SalesmanCommission::STATUS_PENDING, $commission->status);
        $this->assertSame(now()->format('Y-m'), $commission->period);
    }

    public function test_checkout_without_salesman_creates_no_commission(): void
    {
        $result = app(CheckoutService::class)->execute($this->checkoutWithSalesman(null));

        $this->assertNull($result->transaction->salesman_id);
        $this->assertSame(0, SalesmanCommission::count());
    }

    public function test_recording_twice_is_idempotent(): void
    {
        $result = app(CheckoutService::class)->execute($this->checkoutWithSalesman($this->salesman->id));
        $service = app(SalesmanCommissionService::class);

        $service->recordForTransaction($result->transaction);
        $service->recordForTransaction($result->transaction);

        $this->assertSame(1, SalesmanCommission::count());
    }

    public function test_zero_percent_salesman_creates_no_commission(): void
    {
        $this->salesman->update(['commission_percent' => 0]);

        app(CheckoutService::class)->execute($this->checkoutWithSalesman($this->salesman->id));

        $this->assertSame(0, SalesmanCommission::count());
    }

    public function test_approve_and_pay_transitions(): void
    {
        app(CheckoutService::class)->execute($this->checkoutWithSalesman($this->salesman->id));
        $commission = SalesmanCommission::firstOrFail();
        $service = app(SalesmanCommissionService::class);

        $this->assertSame(1, $service->approve([$commission->id], $this->cashier->id));
        $commission->refresh();
        $this->assertSame(SalesmanCommission::STATUS_APPROVED, $commission->status);
        $this->assertNotNull($commission->approved_at);

        // Approve ulang tidak boleh mengubah apa pun.
        $this->assertSame(0, $service->approve([$commission->id], $this->cashier->id));

        $this->assertSame(1, $service->pay([$commission->id], $this->cashier->id));
        $commission->refresh();
        $this->assertSame(SalesmanCommission::STATUS_PAID, $commission->status);
        $this->assertNotNull($commission->paid_at);

        $this->assertSame(0, $service->pay([$commission->id], $this->cashier->id));
    }

    public function test_summary_computes_omzet_target_and_commission(): void
    {
        app(CheckoutService::class)->execute($this->checkoutWithSalesman($this->salesman->id));

        $period = now()->format('Y-m');
        SalesmanTarget::create([
            'salesman_id' => $this->salesman->id,
            'period' => $period,
            'target_amount' => 20000,
        ]);

        $summary = app(SalesmanCommissionService::class)->summary($this->salesman, $period);

        $this->assertSame(1, $summary['transaction_count']);
        $this->assertSame(10000, $summary['omzet']);
        $this->assertSame(20000, $summary['target_amount']);
        $this->assertEquals(50.0, $summary['achievement_percent']);
        $this->assertSame(250, $summary['commission_total']);
        $this->assertSame(250, $summary['commission_pending']);
        $this->assertSame(0, $summary['commission_paid']);
    }

    public function test_calculate_rounds_down(): void
    {
        $service = app(SalesmanCommissionService::class);

        $this->assertSame(250, $service->calculate(10000, 2.5));
        $this->assertSame(0, $service->calculate(0, 2.5));
        $this->assertSame(0, $service->calculate(10000, 0));
        $this->assertSame(33, $service->calculate(10000, 0.333));
    }
}

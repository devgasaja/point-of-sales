<?php

namespace Database\Seeders;

use App\Models\Outlet;
use App\Models\Product;
use App\Models\ProductWarehouse;
use App\Models\Salesman;
use App\Models\SalesmanCommission;
use App\Models\SalesmanTarget;
use App\Models\Transaction;
use App\Models\TransactionDetail;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\CashierShiftService;
use App\Services\SalesmanCommissionService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

/**
 * Skenario demo grosir makanan ringan dengan 5 salesman aktif.
 *
 * Seeder ini bersifat aditif terhadap DemoSeeder (katalog grosir snack) dan
 * hanya menyentuh tabel salesman, outlet/warehouse baru, akun salesman, serta
 * transaksi penjualan yang dihasilkan oleh salesman.
 */
class SalesmanDemoSeeder extends Seeder
{
    /**
     * SKU produk camilan yang dipakai sebagai sampel penjualan grosir.
     */
    private const PRODUCT_CODES = ['SNK-0001', 'SNK-0002', 'SNK-0003', 'SNK-0004', 'SNK-0005', 'SNK-0006', 'NCP-0006'];

    private const SALESMEN = [
        [
            'code' => 'SLM-01', 'name' => 'Agus Setiawan', 'phone' => '0812-1000-0001',
            'email' => 'sales1@gmail.com', 'commission' => 2.50, 'outlet' => 'GRS-JKT',
            'notes' => 'Area Jakarta Timur & Bekasi. Fokus toko kelontong pinggir jalan.',
        ],
        [
            'code' => 'SLM-02', 'name' => 'Rina Marlina', 'phone' => '0812-1000-0002',
            'email' => 'sales2@gmail.com', 'commission' => 3.00, 'outlet' => 'GRS-BGR',
            'notes' => 'Area Bogor & Depok. Spesialis warung sembako.',
        ],
        [
            'code' => 'SLM-03', 'name' => 'Dedi Kurniawan', 'phone' => '0812-1000-0003',
            'email' => 'sales3@gmail.com', 'commission' => 2.75, 'outlet' => 'GRS-BDG',
            'notes' => 'Area Bandung. Fokus reseller dan toko oleh-oleh.',
        ],
        [
            'code' => 'SLM-04', 'name' => 'Siti Nurhaliza', 'phone' => '0812-1000-0004',
            'email' => 'sales4@gmail.com', 'commission' => 3.25, 'outlet' => null,
            'notes' => 'Sales kanvas lintas outlet. Menangani akun grosir besar (minimarket).',
        ],
        [
            'code' => 'SLM-05', 'name' => 'Rudi Hartono', 'phone' => '0812-1000-0005',
            'email' => 'sales5@gmail.com', 'commission' => 2.00, 'outlet' => 'GRS-JKT',
            'notes' => 'Area Tangerang. Fokus kanal agen dan koperasi sekolah.',
        ],
        [
            'code' => 'SLM-06', 'name' => 'Wahyu Saputra', 'phone' => '0812-1000-0006',
            'email' => 'sales6@gmail.com', 'commission' => 2.50, 'outlet' => 'GRS-BGR',
            'notes' => 'Resign bulan lalu. Dibiarkan ada untuk menguji filter nonaktif.',
        ],
    ];

    private const OUTLETS = [
        ['code' => 'GRS-JKT', 'name' => 'Grosir Snack Jakarta', 'warehouse' => 'WH-GRS-JKT'],
        ['code' => 'GRS-BGR', 'name' => 'Grosir Snack Bogor', 'warehouse' => 'WH-GRS-BGR'],
        ['code' => 'GRS-BDG', 'name' => 'Grosir Snack Bandung', 'warehouse' => 'WH-GRS-BDG'],
    ];

    public function run(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        $this->command?->info('Menyiapkan demo grosir snack + 5 salesman...');

        $outlets = $this->seedOutlets();
        $this->seedSalesmanUsers($outlets);
        $salesmen = $this->seedSalesmen($outlets);
        $this->seedTargets($salesmen);
        $this->seedShiftAndSales($salesmen);
        $this->seedReport();

        app(PermissionRegistrar::class)->forgetCachedPermissions();

        $this->command?->info('Demo salesman selesai.');
    }

    private function handle(string $code): string
    {
        return strtolower(str_replace('-', '', $code)).'@grosir.test';
    }

    /**
     * @return \Illuminate\Support\Collection<string, Outlet>
     */
    private function seedOutlets()
    {
        $outlets = collect();

        foreach (self::OUTLETS as $row) {
            $outlet = Outlet::updateOrCreate(
                ['code' => $row['code']],
                [
                    'name' => $row['name'],
                    'is_active' => true,
                    'is_sales_enabled' => true,
                    'address' => 'Kawasan Grosir '.$row['name'],
                    'phone' => '021-500-'.substr($row['code'], -3),
                    'email' => $this->handle($row['code']),
                ],
            );

            $warehouse = Warehouse::updateOrCreate(
                ['code' => $row['warehouse']],
                [
                    'name' => 'Gudang '.$row['name'],
                    'type' => 'branch',
                    'is_active' => true,
                    'sort_order' => 10,
                    'outlet_id' => $outlet->id,
                ],
            );

            $this->seedOutletStock($warehouse);

            $outlets->put($row['code'], $outlet);
        }

        return $outlets;
    }

    /**
     * Alokasi stok camilan ke gudang grosir agar kasir bisa melakukan penjualan.
     */
    private function seedOutletStock(Warehouse $warehouse): void
    {
        $products = Product::whereIn('sku', self::PRODUCT_CODES)->get();

        foreach ($products as $product) {
            ProductWarehouse::updateOrCreate(
                ['product_id' => $product->id, 'warehouse_id' => $warehouse->id],
                ['stock' => 400],
            );

            // Stok agregat produk harus sama dengan total stok per gudang.
            $product->update([
                'stock' => (int) ProductWarehouse::where('product_id', $product->id)->sum('stock'),
            ]);
        }
    }

    /**
     * Akun login untuk salesman: role `cashier` (akses POS) + izin lihat
     * komisi & laporan miliknya sendiri.
     *
     * @param  \Illuminate\Support\Collection<string, Outlet>  $outlets
     */
    private function seedSalesmanUsers($outlets): void
    {
        $role = Role::firstOrCreate(['name' => 'cashier']);
        $grants = Permission::whereIn('name', [
            'transactions-access',
            'salesmen-access',
            'salesman-commissions-access',
        ])->get();

        $role->syncPermissions($grants);
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        foreach (self::SALESMEN as $row) {
            $user = User::updateOrCreate(
                ['email' => $row['email']],
                [
                    'name' => $row['name'],
                    'password' => Hash::make('password'),
                ],
            );

            $user->markEmailAsVerified();
            $user->syncRoles([$role->name]);

            $outlet = $row['outlet'] ? $outlets->get($row['outlet']) : null;
            $assigned = $outlet ? [$outlet] : $outlets->values()->all();

            $user->outlets()->sync(collect($assigned)->mapWithKeys(fn (Outlet $item, int $index) => [
                $item->id => ['is_default' => $index === 0],
            ])->all());
        }
    }

    /**
     * @param  \Illuminate\Support\Collection<string, Outlet>  $outlets
     * @return \Illuminate\Support\Collection<string, Salesman>
     */
    private function seedSalesmen($outlets)
    {
        $salesmen = collect();

        foreach (self::SALESMEN as $row) {
            $user = User::where('email', $row['email'])->first();
            $outlet = $row['outlet'] ? $outlets->get($row['outlet']) : null;

            $salesman = Salesman::updateOrCreate(
                ['code' => $row['code']],
                [
                    'name' => $row['name'],
                    'phone' => $row['phone'],
                    'email' => $row['email'],
                    'user_id' => $user?->id,
                    'outlet_id' => $outlet?->id,
                    'commission_percent' => $row['commission'],
                    // SLM-06 sengaja nonaktif sebagai pembanding di filter.
                    'is_active' => $row['code'] !== 'SLM-06',
                    'notes' => $row['notes'],
                ],
            );

            $salesmen->put($row['code'], $salesman);
        }

        return $salesmen;
    }

    /**
     * Target bulan berjalan; periode lalu dibiarkan kosong agar terlihat
     * pencapaian tanpa target.
     *
     * @param  \Illuminate\Support\Collection<string, Salesman>  $salesmen
     */
    private function seedTargets($salesmen): void
    {
        $period = now()->format('Y-m');

        $targets = [
            'SLM-01' => [15000000, 120],
            'SLM-02' => [12000000, 100],
            'SLM-03' => [9000000, 80],
            'SLM-04' => [20000000, 150],
            'SLM-05' => [8000000, 70],
        ];

        foreach ($targets as $code => [$amount, $count]) {
            $salesman = $salesmen->get($code);

            SalesmanTarget::updateOrCreate(
                ['salesman_id' => $salesman->id, 'period' => $period],
                ['target_amount' => $amount, 'target_transactions' => $count],
            );
        }
    }

    /**
     * Buka shift kasir per outlet lalu catat penjualan grosir per salesman.
     *
     * @param  \Illuminate\Support\Collection<string, Salesman>  $salesmen
     */
    private function seedShiftAndSales($salesmen): void
    {
        $admin = User::where('email', 'arya@gmail.com')->firstOrFail();
        $shifts = app(CashierShiftService::class);

        $orders = [
            // [kode salesman, kode outlet, jam, metode bayar, [sku => qty]]
            ['SLM-01', 'GRS-JKT', 9, 'cash', ['SNK-0001' => 24, 'SNK-0002' => 12]],
            ['SLM-01', 'GRS-JKT', 11, 'transfer', ['SNK-0004' => 30, 'NCP-0006' => 48]],
            ['SLM-02', 'GRS-BGR', 10, 'cash', ['SNK-0003' => 20, 'SNK-0005' => 25]],
            ['SLM-02', 'GRS-BGR', 13, 'qris', ['SNK-0001' => 36, 'SNK-0006' => 18]],
            ['SLM-03', 'GRS-BDG', 10, 'cash', ['SNK-0002' => 24, 'SNK-0003' => 12]],
            ['SLM-04', null, 9, 'transfer', ['SNK-0004' => 60, 'NCP-0006' => 120]],
            ['SLM-04', null, 15, 'qris', ['SNK-0001' => 48, 'SNK-0005' => 36]],
            ['SLM-05', 'GRS-JKT', 14, 'cash', ['SNK-0006' => 30, 'SNK-0002' => 18]],
        ];

        foreach ($orders as [$salesmanCode, $outletCode, $hour, $method, $lines]) {
            $salesman = $salesmen->get($salesmanCode);
            $outlet = $outletCode
                ? Outlet::where('code', $outletCode)->firstOrFail()
                : ($salesman->outlet ?? Outlet::where('code', 'GRS-JKT')->firstOrFail());

            $warehouse = Warehouse::where('outlet_id', $outlet->id)->firstOrFail();
            $cashier = $salesman->user;

            // Shift dibiarkan terbuka supaya kasir bisa langsung mencoba POS.
            $this->ensureOpenShift($shifts, $cashier, $admin, $warehouse->id);

            $this->createSale(
                salesman: $salesman,
                cashier: $cashier,
                outlet: $outlet,
                warehouse: $warehouse,
                createdAt: now()->startOfMonth()->addDays(2)->setTime($hour, 0),
                method: $method,
                lines: $lines,
            );
        }
    }

    private function ensureOpenShift(CashierShiftService $shifts, User $cashier, User $admin, int $warehouseId)
    {
        $existing = $shifts->getActiveShiftForUser($cashier->id);

        if ($existing) {
            return $existing;
        }

        return $shifts->openShift($cashier, $admin, 500000, 'Demo grosir snack', $warehouseId);
    }

    /**
     * Buat transaksi penjualan grosir beserta detail, profit, stok, dan komisi.
     */
    private function createSale(
        Salesman $salesman,
        User $cashier,
        Outlet $outlet,
        Warehouse $warehouse,
        Carbon $createdAt,
        string $method,
        array $lines,
    ): Transaction {
        $products = Product::whereIn('sku', array_keys($lines))->get()->keyBy('sku');

        $subtotal = 0;
        $prepared = [];

        foreach ($lines as $sku => $qty) {
            $product = $products->get($sku);

            if (! $product) {
                continue;
            }

            $total = (int) $product->sell_price * $qty;
            $subtotal += $total;
            $prepared[] = ['product' => $product, 'qty' => $qty, 'total' => $total];
        }

        $sequence = Transaction::where('warehouse_id', $warehouse->id)->count() + 1;

        $transaction = Transaction::create([
            'cashier_id' => $cashier->id,
            'salesman_id' => $salesman->id,
            'warehouse_id' => $warehouse->id,
            'invoice' => sprintf('INV-%s-%04d', $outlet->code, $sequence),
            'cash' => $subtotal,
            'change' => 0,
            'discount' => 0,
            'grand_total' => $subtotal,
            'payment_method' => $method,
            'payment_status' => 'paid',
            'order_type' => 'takeaway',
            'created_at' => $createdAt,
            'updated_at' => $createdAt,
        ]);

        foreach ($prepared as $row) {
            TransactionDetail::create([
                'transaction_id' => $transaction->id,
                'product_id' => $row['product']->id,
                'qty' => $row['qty'],
                'price' => $row['total'],
                'created_at' => $createdAt,
                'updated_at' => $createdAt,
            ]);

            $transaction->profits()->create([
                'total' => ((int) $row['product']->sell_price - (int) $row['product']->buy_price) * $row['qty'],
                'created_at' => $createdAt,
                'updated_at' => $createdAt,
            ]);

            ProductWarehouse::where('product_id', $row['product']->id)
                ->where('warehouse_id', $warehouse->id)
                ->decrement('stock', $row['qty']);

            $row['product']->update([
                'stock' => (int) ProductWarehouse::where('product_id', $row['product']->id)->sum('stock'),
            ]);
        }

        // Komisi memakai service yang sama dengan alur checkout asli.
        app(SalesmanCommissionService::class)->recordForTransaction($transaction);

        return $transaction;
    }

    /**
     * Status komisi dibuat bervariasi supaya halaman komisi punya isi:
     * sebagian sudah dibayar, sebagian disetujui, sebagian masih pending.
     */
    private function seedReport(): void
    {
        $admin = User::where('email', 'arya@gmail.com')->firstOrFail();

        foreach (SalesmanCommission::orderBy('id')->get() as $index => $commission) {
            if ($index % 4 === 0) {
                continue; // biarkan pending
            }

            $commission->update([
                'status' => SalesmanCommission::STATUS_APPROVED,
                'approved_at' => now()->subDays(2),
                'approved_by' => $admin->id,
            ]);

            if ($index % 4 === 1) {
                $commission->update([
                    'status' => SalesmanCommission::STATUS_PAID,
                    'paid_at' => now()->subDay(),
                ]);
            }
        }
    }
}

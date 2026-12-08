<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Customer;
use App\Models\CustomerVoucher;
use App\Models\Payable;
use App\Models\PayablePayment;
use App\Models\Product;
use App\Models\ProductWarehouse;
use App\Models\Receivable;
use App\Models\ReceivablePayment;
use App\Models\Supplier;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Warehouse;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class SampleDataSeeder extends Seeder
{
    /**
     * Share of a product's central stock that each outlet carries on the shelf.
     */
    private const OUTLET_STOCK_FACTOR = [
        'WH-TJH' => 0.5,
        'WH-CBN' => 0.35,
        'WH-BGT' => 0.25,
    ];

    public function run(): void
    {
        $warehouses = Warehouse::whereIn('code', ['PUSAT', 'WH-TJH', 'WH-CBN', 'WH-BGT'])
            ->get()
            ->keyBy('code');

        if ($warehouses->count() < 4) {
            $this->command?->warn('Skipping SampleDataSeeder because demo warehouses are missing.');

            return;
        }

        $this->prepareStorage();

        $this->command?->info('Seeding katalog grosir snack, pelanggan, dan transaksi...');

        $customers = $this->seedCustomers();
        $suppliers = $this->seedSuppliers();
        $categories = $this->seedCategories();
        $products = $this->seedProducts($categories);

        $this->seedWarehouseStock($products, $warehouses);

        $vouchers = $this->seedCustomerVouchers($customers);

        $this->seedTransactions($products, $customers, $vouchers, $warehouses);
        $this->seedReceivables($customers);
        $this->seedPayables($suppliers);

        $this->command?->info('  - Katalog: '.$products->count().' produk, '.$categories->count().' kategori grosir snack.');
    }

    private function prepareStorage(): void
    {
        $disk = Storage::disk('public');

        $disk->deleteDirectory('products');
        $disk->deleteDirectory('category');
        $disk->makeDirectory('products');
        $disk->makeDirectory('category');
    }

    private function copyPhoto(string $folder, string $file): ?string
    {
        $source = database_path('seeders/assets/menu/'.$file.'.jpg');

        if (! is_file($source)) {
            $this->command?->warn('  - Missing demo photo: '.$file.'.jpg');

            return null;
        }

        Storage::disk('public')->put($folder.'/'.$file.'.jpg', file_get_contents($source));

        return $file.'.jpg';
    }

    /**
     * @return \Illuminate\Support\Collection<string, Customer>
     */
    private function seedCustomers()
    {
        $rows = [
            ['name' => 'Warung Bu Andi', 'no_telp' => '081234567801', 'address' => 'Jl. Raya Tajurhalang No. 8, Bogor', 'member' => true, 'tier' => 'gold', 'points' => 320, 'spent' => 2400000, 'count' => 26],
            ['name' => 'Toko Bunga Snack', 'no_telp' => '081234567802', 'address' => 'Jl. Mayor Oking No. 45, Cibinong, Bogor', 'member' => true, 'tier' => 'silver', 'points' => 140, 'spent' => 980000, 'count' => 12],
            ['name' => 'Kios Cici Jajan', 'no_telp' => '081234567803', 'address' => 'Jl. Pajajaran No. 12, Bogor Tengah', 'member' => true, 'tier' => 'regular', 'points' => 35, 'spent' => 310000, 'count' => 5],
            ['name' => 'Warung Davin Jaya', 'no_telp' => '081234567804', 'address' => 'Jl. Tegar Beriman, Cibinong, Bogor', 'member' => true, 'tier' => 'silver', 'points' => 95, 'spent' => 720000, 'count' => 9],
            ['name' => 'Toko Eko Grosir', 'no_telp' => '081234567805', 'address' => 'Jl. Raya Jakarta-Bogor KM 45, Cibinong', 'member' => true, 'tier' => 'gold', 'points' => 260, 'spent' => 1850000, 'count' => 21],
            ['name' => 'Warung Fitri Snack', 'no_telp' => '081234567806', 'address' => 'Perumahan Tajurhalang Makmur Blok C2, Bogor', 'member' => false, 'tier' => null, 'points' => 0, 'spent' => 0, 'count' => 0],
            ['name' => 'CV Gina Snack Distribusi', 'no_telp' => '081234567807', 'address' => 'Jl. Suryakencana No. 77, Bogor Tengah', 'member' => true, 'tier' => 'platinum', 'points' => 610, 'spent' => 4300000, 'count' => 44],
            ['name' => 'Toko Hendra Sembako', 'no_telp' => '081234567808', 'address' => 'Jl. Raya Cibinong No. 120, Bogor', 'member' => false, 'tier' => null, 'points' => 0, 'spent' => 0, 'count' => 0],
            ['name' => 'Minimarket Sentul Jaya', 'no_telp' => '02187901234', 'address' => 'Kawasan Industri Sentul, Bogor', 'member' => false, 'tier' => null, 'points' => 0, 'spent' => 0, 'count' => 0],
            ['name' => 'Koperasi Karyawan Cibinong', 'no_telp' => '02187654321', 'address' => 'Jl. KSR Dadi Kusmayadi, Cibinong, Bogor', 'member' => false, 'tier' => null, 'points' => 0, 'spent' => 0, 'count' => 0],
        ];

        foreach ($rows as $index => $row) {
            Customer::create([
                'name' => $row['name'],
                'no_telp' => $row['no_telp'],
                'address' => $row['address'],
                'is_loyalty_member' => $row['member'],
                'member_code' => $row['member'] ? 'CAT-'.str_pad((string) ($index + 1), 4, '0', STR_PAD_LEFT) : null,
                'loyalty_tier' => $row['tier'] ?? 'regular',
                'loyalty_points' => $row['points'],
                'loyalty_total_spent' => $row['spent'],
                'loyalty_transaction_count' => $row['count'],
                'loyalty_member_since' => $row['member'] ? now()->subMonths(8)->toDateString() : null,
            ]);
        }

        return Customer::orderBy('id')->get()->keyBy('name');
    }

    /**
     * @return \Illuminate\Support\Collection<string, Supplier>
     */
    private function seedSuppliers()
    {
        $rows = [
            ['name' => 'PT Kemasan Andalan', 'phone' => '02177881234', 'email' => 'sales@kemasanandalan.test', 'address' => 'Jl. Raya Bogor KM 30, Jakarta Timur'],
            ['name' => 'CV Pangan Segar Puncak', 'phone' => '02518331122', 'email' => 'order@pangansegarpuncak.test', 'address' => 'Jl. Raya Puncak KM 12, Cisarua, Bogor'],
            ['name' => 'PT Snack Nusantara Distribusi', 'phone' => '02187905678', 'email' => 'halo@snacknusantara.test', 'address' => 'Kawasan Industri Sentul, Bogor'],
            ['name' => 'UD Sembako Puncak', 'phone' => '02518339900', 'email' => 'admin@sembakopuncak.test', 'address' => 'Pasar Induk Caringin, Bogor'],
            ['name' => 'Bogor Snack Supply', 'phone' => '02518345566', 'email' => 'sales@bogorsnack.test', 'address' => 'Jl. Pajajaran No. 210, Bogor'],
        ];

        foreach ($rows as $row) {
            Supplier::create($row);
        }

        return Supplier::orderBy('id')->get()->keyBy('name');
    }

    /**
     * @return \Illuminate\Support\Collection<string, Category>
     */
    private function seedCategories()
    {
        $rows = [
            'coffee' => ['name' => 'Snack', 'description' => 'Keripik, ekstrusi, dan snack rasa gurih manis.', 'image' => 'cat2-snack'],
            'non-coffee' => ['name' => 'Minuman', 'description' => 'Air mineral, teh, kopi sachet, dan isotonik.', 'image' => 'cat2-minuman'],
            'makanan-ringan' => ['name' => 'Biskuit & Wafer', 'description' => 'Biskuit, wafer, dan cookies kemasan.', 'image' => 'cat2-biskuit-wafer'],
            'makanan-berat' => ['name' => 'Camilan Tradisional', 'description' => 'Kerupuk, makaroni, dan camilan pasar.', 'image' => 'cat2-camilan-tradisional'],
            'dessert' => ['name' => 'Permen & Jelly', 'description' => 'Permen, jelly, dan cokelat batang.', 'image' => 'cat2-permen-jelly'],
            'bahan-baku' => ['name' => 'Kemasan & Bahan Baku', 'description' => 'Kardus, plastik, lakban, dan kebutuhan gudang.', 'image' => 'cat2-kemasan'],
            'retail' => ['name' => 'Sembako & Paket', 'description' => 'Sembako kiloan dan paket grosir siap jual.', 'image' => 'cat2-sembako-paket'],
        ];

        $categories = collect();

        foreach ($rows as $slug => $row) {
            $categories->put($slug, Category::create([
                'name' => $row['name'],
                'description' => $row['description'],
                'image' => $this->copyPhoto('category', $row['image'] ?? 'cat-'.$slug),
            ]));
        }

        return $categories;
    }

    /**
     * @param  \Illuminate\Support\Collection<string, Category>  $categories
     * @return \Illuminate\Support\Collection<string, Product>
     */
    private function seedProducts($categories)
    {
        $rows = [
            ['KOP-0001', 'coffee', 'Chitato Sapi Panggang 68g', 'Keripik kentang bergelombang rasa sapi panggang, kemasan 68 g.', 8500, 11000, 240],
            ['KOP-0002', 'coffee', 'Lays Rumput Laut 68g', 'Keripik kentang rasa rumput laut, kemasan 68 g.', 8500, 11000, 240],
            ['KOP-0003', 'coffee', 'Taro Net 60g', 'Snack ekstrusi taro renyah, best seller warung.', 6500, 9000, 300],
            ['KOP-0004', 'coffee', 'Cheetos Jagung Bakar 75g', 'Snack jagung rasa bakar, kemasan 75 g.', 7500, 10000, 240],
            ['KOP-0005', 'coffee', 'Krip-Krip Jagung Manis 60g', 'Snack ekstrusi jagung manis, favorit anak sekolah.', 5500, 8000, 300],
            ['KOP-0006', 'coffee', 'Qtela Singkong Balado 60g', 'Keripik singkong rasa balado, kemasan 60 g.', 6000, 8500, 260],
            ['KOP-0007', 'coffee', 'Pringles Original 107g', 'Keripik kentang kemasan tabung, rasa original.', 22000, 29000, 120],
            ['KOP-0008', 'coffee', 'Tic Tac Toe Keju 80g', 'Snack ekstrusi rasa keju, kemasan 80 g.', 7000, 9500, 240],
            ['KOP-0009', 'coffee', 'Kusuka Kentang Keriting 60g', 'Keripik kentang keriting rasa asin gurih.', 6000, 8500, 240],

            ['NCP-0001', 'non-coffee', 'Aqua Air Mineral 600ml', 'Air mineral botol 600 ml, dijual per dus isi 24.', 38000, 48000, 360],
            ['NCP-0002', 'non-coffee', 'Teh Pucuk Harum 350ml', 'Teh melati kemasan botol 350 ml, per dus isi 24.', 52000, 65000, 300],
            ['NCP-0003', 'non-coffee', 'Teh Kotak Sosro 200ml', 'Teh kotak 200 ml, per dus isi 24.', 42000, 52000, 240],
            ['NCP-0004', 'non-coffee', 'Kopi Kapal Api Special 165g', 'Kopi bubuk sachet, per renceng isi 10 sachet.', 13000, 17000, 300],
            ['NCP-0005', 'non-coffee', 'Mizone Isotonik 500ml', 'Minuman isotonik 500 ml, per dus isi 12.', 48000, 60000, 180],
            ['NCP-0006', 'non-coffee', 'Air Mineral 600ml', 'Air mineral botol 600 ml, dijual per pcs.', 2600, 4000, 1200],

            ['SNK-0001', 'makanan-ringan', 'Roma Kelapa Biskuit 300g', 'Biskuit kelapa kaleng, per pcs 300 g.', 18000, 24000, 144],
            ['SNK-0002', 'makanan-ringan', 'Tango Wafer Vanilla 110g', 'Wafer krim vanila, per dus isi 10 pcs.', 42000, 53000, 120],
            ['SNK-0003', 'makanan-ringan', 'Oreo Original 133g', 'Biskuit sandwich cokelat, per dus isi 12 pcs.', 96000, 118000, 96],
            ['SNK-0004', 'makanan-ringan', 'Nabati Wafer Keju 100g', 'Wafer keju, per dus isi 10 pcs.', 60000, 74000, 144],
            ['SNK-0005', 'makanan-ringan', 'Khong Guan Marie Susu 200g', 'Biskuit marie susu, per dus isi 12 pcs.', 78000, 96000, 96],
            ['SNK-0006', 'makanan-ringan', 'Better Cookies Cokelat 100g', 'Cookies cokelat kemasan 100 g, per dus isi 12.', 84000, 102000, 96],

            ['MKN-0001', 'makanan-berat', 'Kerupuk Udang Mentah 500g', 'Kerupuk udang mentah siap goreng, kemasan 500 g.', 16000, 21000, 240],
            ['MKN-0002', 'makanan-berat', 'Kerupuk Bawang 250g', 'Kerupuk bawang putih, kemasan 250 g.', 8500, 12000, 240],
            ['MKN-0003', 'makanan-berat', 'Makaroni Goreng Pedas 1kg', 'Makaroni mentah siap goreng, kemasan 1 kg.', 32000, 42000, 180],
            ['MKN-0004', 'makanan-berat', 'Keripik Singkong Balado 1kg', 'Keripik singkong siap jual, kemasan 1 kg.', 45000, 58000, 120],
            ['MKN-0005', 'makanan-berat', 'Basreng Pedas Daun Jeruk 200g', 'Baso goreng pedas daun jeruk, kemasan 200 g.', 12000, 16000, 180],
            ['MKN-0006', 'makanan-berat', 'Kacang Mete Bawang 250g', 'Kacang mete goreng bawang, kemasan 250 g.', 42000, 54000, 96],
            ['MKN-0007', 'makanan-berat', 'Emping Melinjo 250g', 'Emping melinjo mentah pilihan, kemasan 250 g.', 22000, 29000, 120],

            ['DSR-0001', 'dessert', 'Kopiko Permen Kopi 750g', 'Permen kopi sachet, per bag isi 750 g.', 42000, 53000, 120],
            ['DSR-0002', 'dessert', 'Relaxa Permen Mint 500g', 'Permen mint, per bag isi 500 g.', 28000, 36000, 120],
            ['DSR-0003', 'dessert', 'Yupi Gummy Bear 800g', 'Jelly gummy per bag isi 800 g.', 55000, 70000, 96],
            ['DSR-0004', 'dessert', 'Silverqueen Almond 65g', 'Cokelat batang dengan almond, 65 g.', 24000, 32000, 144],

            ['BBK-0001', 'bahan-baku', 'Kardus Box Snack Polos', 'Kardus karton gelombang untuk packing pesanan grosir.', 4200, 6000, 600],
            ['BBK-0002', 'bahan-baku', 'Lakban Bening 2 inch', 'Lakban bening untuk segel kardus pengiriman.', 6000, 8500, 240],
            ['BBK-0003', 'bahan-baku', 'Plastik OPP 25x35', 'Plastik OPP untuk pengemasan ulang snack, per pack isi 100.', 15000, 21000, 300],
            ['BBK-0004', 'bahan-baku', 'Bubble Wrap Roll 50m', 'Bubble wrap roll 50 m untuk produk rentan.', 65000, 82000, 60],
            ['BBK-0005', 'bahan-baku', 'Gula Pasir Kemasan 1kg', 'Gula pasir kemasan 1 kg, kebutuhan tambahan toko.', 15000, 18500, 240],
            ['BBK-0006', 'bahan-baku', 'Minyak Goreng Kemasan 2L', 'Minyak goreng pouch 2 L untuk reseller gorengan.', 32000, 38000, 180],
            ['BBK-0007', 'bahan-baku', 'Beras Premium 5kg', 'Beras premium kemasan 5 kg, stok sembako outlet.', 62000, 74000, 120],
            ['BBK-0008', 'bahan-baku', 'Telur Ayam 1kg', 'Telur ayam segar per kg.', 26000, 31500, 180],
            ['BBK-0009', 'bahan-baku', 'Karung Packing 50kg', 'Karung plastik packing untuk order partai besar.', 2800, 4500, 900],
            ['BBK-0010', 'bahan-baku', 'Paper Bag Snack', 'Paper bag untuk pembungkus belanjaan grosir, per pcs.', 320, 500, 2000],
            ['BBK-0011', 'bahan-baku', 'Stiker Label Harga', 'Stiker label harga untuk penandaan produk, per lembar.', 600, 900, 2000],
            ['BBK-0012', 'bahan-baku', 'Tali Strapping Roll', 'Tali strapping untuk mengikat dus sebelum kirim.', 35000, 45000, 120],

            ['RTL-0001', 'retail', 'Paket Snack Hemat A', 'Paket isi 10 snack campur siap jual warung.', 75000, 95000, 120],
            ['RTL-0002', 'retail', 'Paket Snack Hemat B', 'Paket isi 20 snack campur untuk reseller.', 145000, 178000, 80],
            ['RTL-0003', 'retail', 'Paket Minuman Grosir', 'Paket 3 dus minuman campur (air mineral, teh, isotonik).', 128000, 158000, 60],
        ];

        $products = collect();

        foreach ($rows as [$barcode, $categorySlug, $title, $description, $buyPrice, $sellPrice, $stock]) {
            $products->put($barcode, Product::create([
                'category_id' => $categories->get($categorySlug)->id,
                'image' => $this->copyPhoto('products', $barcode),
                'barcode' => $barcode,
                'sku' => $barcode,
                'title' => $title,
                'description' => $description,
                'buy_price' => $buyPrice,
                'sell_price' => $sellPrice,
                'stock' => $stock,
                'tax_rate' => 0,
                'min_stock' => max(1, (int) floor($stock * 0.1)),
                'max_stock' => $stock * 4,
            ]));
        }

        return $products;
    }

    /**
     * @param  \Illuminate\Support\Collection<string, Product>  $products
     * @param  \Illuminate\Support\Collection<string, Warehouse>  $warehouses
     */
    private function seedWarehouseStock($products, $warehouses): void
    {
        $pusat = $warehouses->get('PUSAT');

        foreach ($products as $product) {
            $branchStock = [];

            foreach (self::OUTLET_STOCK_FACTOR as $code => $factor) {
                $warehouse = $warehouses->get($code);
                if ($warehouse) {
                    $branchStock[$warehouse->id] = max(3, (int) floor((int) $product->stock * $factor));
                }
            }

            ProductWarehouse::updateOrCreate(
                ['product_id' => $product->id, 'warehouse_id' => $pusat->id],
                ['stock' => (int) $product->stock]
            );

            foreach ($branchStock as $warehouseId => $stock) {
                ProductWarehouse::updateOrCreate(
                    ['product_id' => $product->id, 'warehouse_id' => $warehouseId],
                    ['stock' => $stock]
                );
            }

            $product->update([
                'stock' => (int) $product->warehouses()->sum('product_warehouse.stock'),
            ]);
        }
    }

    /**
     * @param  \Illuminate\Support\Collection<string, Customer>  $customers
     * @return \Illuminate\Support\Collection<string, CustomerVoucher>
     */
    private function seedCustomerVouchers($customers)
    {
        $rows = [
            ['VCR-ANDI10', 'Warung Bu Andi', 'Diskon 10% Warung Bu Andi', 'percentage', 10, 50000, now()->addMonths(2)],
            ['VCR-BUNGA5', 'Toko Bunga Snack', 'Potongan Rp5.000 Toko Bunga', 'fixed_amount', 5000, 30000, now()->addWeeks(3)],
            ['VCR-EKO25', 'Toko Eko Grosir', 'Potongan Rp25.000 Toko Eko', 'fixed_amount', 25000, 150000, now()->addMonth()],
        ];

        $vouchers = collect();

        foreach ($rows as [$code, $customerName, $name, $type, $value, $minimum, $expiresAt]) {
            $customer = $customers->get($customerName);

            if (! $customer) {
                continue;
            }

            $vouchers->put($code, CustomerVoucher::create([
                'customer_id' => $customer->id,
                'code' => $code,
                'name' => $name,
                'discount_type' => $type,
                'discount_value' => $value,
                'minimum_order' => $minimum,
                'is_active' => true,
                'starts_at' => now()->subWeeks(2)->toDateString(),
                'expires_at' => $expiresAt->toDateString(),
            ]));
        }

        return $vouchers;
    }

    /**
     * @param  \Illuminate\Support\Collection<string, Product>  $products
     * @param  \Illuminate\Support\Collection<string, Customer>  $customers
     * @param  \Illuminate\Support\Collection<string, CustomerVoucher>  $vouchers
     * @param  \Illuminate\Support\Collection<string, Warehouse>  $warehouses
     */
    private function seedTransactions($products, $customers, $vouchers, $warehouses): void
    {
        $cashier = User::where('email', 'cashier@gmail.com')->first();
        $barista = User::where('email', 'barista@gmail.com')->first();
        $barista2 = User::where('email', 'barista2@gmail.com')->first();

        if (! $cashier || ! $barista || ! $barista2) {
            $this->command?->warn('  - Demo cashier accounts are missing, skipping transactions.');

            return;
        }

        $this->createTransaction(
            cashier: $cashier,
            warehouse: $warehouses->get('WH-TJH'),
            customer: null,
            lines: [['KOP-0003', 2], ['SNK-0001', 1]],
            paymentMethod: 'cash',
            orderType: 'in_store',
            createdAt: now()->setTime(8, 40),
            invoice: 'INV-TJH-0001',
            products: $products,
        );

        $this->createTransaction(
            cashier: $cashier,
            warehouse: $warehouses->get('WH-TJH'),
            customer: $customers->get('Warung Bu Andi'),
            lines: [['KOP-0004', 1], ['MKN-0001', 1]],
            paymentMethod: 'qris',
            orderType: 'in_store',
            createdAt: now()->setTime(10, 15),
            invoice: 'INV-TJH-0002',
            products: $products,
            voucher: $vouchers->get('VCR-ANDI10'),
        );

        $this->createTransaction(
            cashier: $cashier,
            warehouse: $warehouses->get('WH-TJH'),
            customer: null,
            lines: [['KOP-0002', 2], ['SNK-0004', 1]],
            paymentMethod: 'cash',
            orderType: 'takeaway',
            createdAt: now()->subDay()->setTime(13, 20),
            invoice: 'INV-TJH-0003',
            products: $products,
        );

        $this->createTransaction(
            cashier: $cashier,
            warehouse: $warehouses->get('WH-TJH'),
            customer: $customers->get('CV Gina Snack Distribusi'),
            lines: [['MKN-0006', 1], ['NCP-0004', 1]],
            paymentMethod: 'bank_transfer',
            orderType: 'in_store',
            createdAt: now()->subDay()->setTime(16, 5),
            invoice: 'INV-TJH-0004',
            products: $products,
        );

        $this->createTransaction(
            cashier: $cashier,
            warehouse: $warehouses->get('WH-TJH'),
            customer: null,
            lines: [['NCP-0001', 1], ['DSR-0001', 1]],
            paymentMethod: 'cash',
            orderType: 'in_store',
            createdAt: now()->subDays(2)->setTime(9, 10),
            invoice: 'INV-TJH-0005',
            products: $products,
        );

        $this->createTransaction(
            cashier: $barista,
            warehouse: $warehouses->get('WH-CBN'),
            customer: null,
            lines: [['KOP-0007', 1], ['SNK-0002', 1]],
            paymentMethod: 'cash',
            orderType: 'in_store',
            createdAt: now()->setTime(9, 0),
            invoice: 'INV-CBN-0001',
            products: $products,
        );

        $this->createTransaction(
            cashier: $barista,
            warehouse: $warehouses->get('WH-CBN'),
            customer: $customers->get('Toko Bunga Snack'),
            lines: [['MKN-0004', 2], ['NCP-0006', 2]],
            paymentMethod: 'qris',
            orderType: 'in_store',
            createdAt: now()->setTime(11, 30),
            invoice: 'INV-CBN-0002',
            products: $products,
            voucher: $vouchers->get('VCR-BUNGA5'),
        );

        $this->createTransaction(
            cashier: $barista,
            warehouse: $warehouses->get('WH-CBN'),
            customer: null,
            lines: [['KOP-0003', 3], ['SNK-0005', 2]],
            paymentMethod: 'cash',
            orderType: 'takeaway',
            createdAt: now()->subDay()->setTime(14, 0),
            invoice: 'INV-CBN-0003',
            products: $products,
        );

        $this->createTransaction(
            cashier: $barista,
            warehouse: $warehouses->get('WH-CBN'),
            customer: null,
            lines: [['NCP-0003', 1], ['SNK-0006', 1]],
            paymentMethod: 'cash',
            orderType: 'in_store',
            createdAt: now()->subDays(2)->setTime(15, 40),
            invoice: 'INV-CBN-0004',
            products: $products,
        );

        $this->createTransaction(
            cashier: $barista2,
            warehouse: $warehouses->get('WH-BGT'),
            customer: null,
            lines: [['KOP-0004', 1], ['SNK-0003', 1]],
            paymentMethod: 'cash',
            orderType: 'in_store',
            createdAt: now()->setTime(8, 20),
            invoice: 'INV-BGT-0001',
            products: $products,
        );

        $this->createTransaction(
            cashier: $barista2,
            warehouse: $warehouses->get('WH-BGT'),
            customer: null,
            lines: [['MKN-0003', 1], ['KOP-0003', 1], ['DSR-0002', 1]],
            paymentMethod: 'qris',
            orderType: 'in_store',
            createdAt: now()->subDay()->setTime(12, 0),
            invoice: 'INV-BGT-0002',
            products: $products,
        );

        $this->createTransaction(
            cashier: $barista2,
            warehouse: $warehouses->get('WH-BGT'),
            customer: $customers->get('Kios Cici Jajan'),
            lines: [['MKN-0007', 1], ['NCP-0004', 2]],
            paymentMethod: 'cash',
            orderType: 'takeaway',
            createdAt: now()->subDay()->setTime(10, 0),
            invoice: 'INV-BGT-0003',
            products: $products,
        );

        $this->createTransaction(
            cashier: $barista,
            warehouse: $warehouses->get('WH-CBN'),
            customer: $customers->get('Koperasi Karyawan Cibinong'),
            lines: [['MKN-0001', 30], ['KOP-0003', 30], ['NCP-0006', 30]],
            paymentMethod: 'bank_transfer',
            orderType: 'delivery',
            createdAt: now()->setTime(8, 15),
            invoice: 'INV-CBN-0005',
            products: $products,
            paymentStatus: 'unpaid',
        );

        $this->createTransaction(
            cashier: $barista,
            warehouse: $warehouses->get('WH-CBN'),
            customer: $customers->get('Minimarket Sentul Jaya'),
            lines: [['MKN-0004', 20], ['NCP-0004', 20], ['DSR-0001', 10]],
            paymentMethod: 'bank_transfer',
            orderType: 'delivery',
            createdAt: now()->subDays(2)->setTime(9, 0),
            invoice: 'INV-CBN-0006',
            products: $products,
            paymentStatus: 'partial',
        );

        $this->command?->info('  - 14 transaksi demo tersebar di 3 outlet.');
    }

    /**
     * @param  \Illuminate\Support\Collection<string, Product>  $products
     */
    private function createTransaction(
        User $cashier,
        Warehouse $warehouse,
        ?Customer $customer,
        array $lines,
        string $paymentMethod,
        string $orderType,
        $createdAt,
        string $invoice,
        $products,
        ?CustomerVoucher $voucher = null,
        string $paymentStatus = 'paid',
        bool $applyVoucher = true,
    ): Transaction {
        $subtotal = 0;
        $prepared = [];

        foreach ($lines as [$barcode, $qty]) {
            $product = $products->get($barcode);

            if (! $product) {
                continue;
            }

            $lineTotal = (int) $product->sell_price * $qty;
            $subtotal += $lineTotal;
            $prepared[] = ['product' => $product, 'qty' => $qty, 'total' => $lineTotal];
        }

        $voucherDiscount = 0;

        if ($voucher && $applyVoucher && $subtotal >= (int) $voucher->minimum_order) {
            $voucherDiscount = $voucher->discount_type === 'percentage'
                ? (int) floor($subtotal * ((float) $voucher->discount_value / 100))
                : (int) $voucher->discount_value;
            $voucherDiscount = min($voucherDiscount, $subtotal);
        }

        $grandTotal = $subtotal - $voucherDiscount;
        $isUnpaid = in_array($paymentStatus, ['unpaid', 'partial'], true);

        $transaction = Transaction::create([
            'cashier_id' => $cashier->id,
            'customer_id' => $customer?->id,
            'warehouse_id' => $warehouse->id,
            'invoice' => $invoice,
            'cash' => $isUnpaid ? 0 : $grandTotal,
            'change' => 0,
            'discount' => 0,
            'grand_total' => $grandTotal,
            'payment_method' => $paymentMethod,
            'payment_status' => $paymentStatus,
            'order_type' => $orderType,
            'customer_voucher_discount' => $voucherDiscount,
            'customer_voucher_code' => $voucherDiscount > 0 ? $voucher->code : null,
            'customer_voucher_name' => $voucherDiscount > 0 ? $voucher->name : null,
            'loyalty_points_earned' => $customer && $customer->is_loyalty_member
                ? (int) floor($grandTotal / 10000)
                : 0,
            'created_at' => $createdAt,
            'updated_at' => $createdAt,
        ]);

        foreach ($prepared as $row) {
            $transaction->details()->create([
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
                'stock' => (int) $row['product']->warehouses()->sum('product_warehouse.stock'),
            ]);
        }

        return $transaction;
    }

    /**
     * @param  \Illuminate\Support\Collection<string, Customer>  $customers
     */
    private function seedReceivables($customers): void
    {
        $admin = User::where('email', 'arya@gmail.com')->first();

        foreach ([
            ['INV-CBN-0005', 'RCV-INV-CBN-0005', 'unpaid', 0, now()->addDays(14)->toDateString(), 'Katering rapat koordinasi kecamatan, 30 porsi.'],
            ['INV-CBN-0006', 'RCV-INV-CBN-0006', 'partial', 500000, now()->addDays(7)->toDateString(), 'Katering kantor, DP 50% diterima.'],
        ] as [$invoice, $receivableInvoice, $status, $paid, $dueDate, $note]) {
            $transaction = Transaction::where('invoice', $invoice)->first();

            if (! $transaction) {
                continue;
            }

            $receivable = Receivable::create([
                'customer_id' => $transaction->customer_id,
                'transaction_id' => $transaction->id,
                'invoice' => $receivableInvoice,
                'total' => (int) $transaction->grand_total,
                'paid' => $paid,
                'due_date' => $dueDate,
                'status' => $status,
                'note' => $note,
                'created_at' => $transaction->created_at,
                'updated_at' => $transaction->created_at,
            ]);

            if ($paid > 0) {
                ReceivablePayment::create([
                    'receivable_id' => $receivable->id,
                    'paid_at' => now()->subDays(2)->toDateString(),
                    'amount' => $paid,
                    'method' => 'bank_transfer',
                    'user_id' => $admin?->id,
                    'note' => 'DP katering via transfer BCA.',
                ]);
            }
        }
    }

    /**
     * @param  \Illuminate\Support\Collection<string, Supplier>  $suppliers
     */
    private function seedPayables($suppliers): void
    {
        $admin = User::where('email', 'arya@gmail.com')->first();
        $supplier = $suppliers->get('CV Pangan Segar Puncak');

        if (! $supplier) {
            return;
        }

        $payable = Payable::create([
            'supplier_id' => $supplier->id,
            'document_number' => 'INV-SSG-2026-0912',
            'total' => 1500000,
            'paid' => 500000,
            'due_date' => now()->addDays(10)->toDateString(),
            'status' => 'partial',
            'note' => 'Pembelian susu UHT dan oat milk minggu ini.',
        ]);

        PayablePayment::create([
            'payable_id' => $payable->id,
            'paid_at' => now()->subDays(3)->toDateString(),
            'amount' => 500000,
            'method' => 'bank_transfer',
            'user_id' => $admin?->id,
            'note' => 'Pembayaran termin pertama.',
        ]);
    }
}
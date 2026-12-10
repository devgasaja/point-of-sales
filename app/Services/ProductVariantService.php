<?php

namespace App\Services;

use App\Models\Product;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Varian produk + produk timbang (curah).
 *
 * Aturan yang dijaga di sini:
 *
 * - Induk varian (`is_variant_parent`) tidak menjual stok sendiri. Stok hanya
 *   hidup di varian, sehingga `product_warehouse.stock` tetap sumber kebenaran
 *   tunggal dan tidak ada angka yang harus dijumlahkan ulang.
 * - Varian mewarisi kategori induk agar laporan per kategori tidak pecah.
 * - Produk timbang menyimpan berat dalam gram; perhitungan harga ada di
 *   `WeightedProductService`.
 */
class ProductVariantService
{
    /**
     * Buat produk induk varian. Induk tidak dijual langsung.
     */
    public function createParent(array $data): Product
    {
        return DB::transaction(function () use ($data) {
            $parent = Product::create([
                'title' => $data['title'],
                'sku' => $data['sku'],
                'description' => $data['description'] ?? null,
                'category_id' => $data['category_id'],
                'image' => $data['image'] ?? null,
                // Harga induk hanya acuan tampilan; transaksi selalu memakai varian.
                'buy_price' => $data['buy_price'] ?? 0,
                'sell_price' => $data['sell_price'] ?? 0,
                'tax_type' => $data['tax_type'] ?? 'exclusive',
                'tax_rate' => $data['tax_rate'] ?? 0,
                'min_stock' => $data['min_stock'] ?? 0,
                'max_stock' => $data['max_stock'] ?? 0,
                'is_variant_parent' => true,
                'is_composite' => false,
                // Kolom ini NOT NULL di skema lama. Induk tidak menyimpan stok
                // (stok hidup di varian), jadi diisi 0 agar insert tetap sah.
                'stock' => 0,
                'track_stock' => false,
                'barcode' => null,
            ]);

            foreach (array_values($data['variants'] ?? []) as $index => $variant) {
                $this->attachVariant($parent, $variant, $index);
            }

            return $parent->fresh(['variants']);
        });
    }

    /**
     * Tambahkan satu varian ke induk.
     */
    public function attachVariant(Product $parent, array $data, ?int $sort = null): Product
    {
        $this->assertIsParent($parent);

        return Product::create([
            'parent_id' => $parent->id,
            'title' => $parent->title,
            'variant_name' => $data['variant_name'],
            'variant_sort' => $sort ?? ((int) $parent->variants()->max('variant_sort') + 1),
            'sku' => $data['sku'],
            'barcode' => $data['barcode'] ?? null,
            // Kategori mengikuti induk agar laporan kategori tetap utuh.
            'category_id' => $parent->category_id,
            'buy_price' => $data['buy_price'] ?? $parent->buy_price,
            'sell_price' => $data['sell_price'] ?? $parent->sell_price,
            'tax_type' => $data['tax_type'] ?? $parent->tax_type,
            'tax_rate' => $data['tax_rate'] ?? $parent->tax_rate,
            'stock' => 0,
            'track_stock' => $data['track_stock'] ?? true,
            'min_stock' => $data['min_stock'] ?? $parent->min_stock ?? 0,
            'max_stock' => $data['max_stock'] ?? $parent->max_stock ?? 0,
            'is_composite' => false,
            'is_variant_parent' => false,
            'is_weighted' => $data['is_weighted'] ?? false,
            'weight_presets' => $data['weight_presets'] ?? null,
        ]);
    }

    /**
     * Ubah data varian tanpa menyentuh induk atau stok.
     */
    public function updateVariant(Product $variant, array $data): Product
    {
        if (! $variant->isVariant()) {
            throw ValidationException::withMessages([
                'product' => 'Produk ini bukan varian, tidak bisa diubah lewat jalur varian.',
            ]);
        }

        $variant->update(collect($data)->only([
            'variant_name',
            'variant_sort',
            'sku',
            'barcode',
            'buy_price',
            'sell_price',
            'tax_type',
            'tax_rate',
            'min_stock',
            'max_stock',
            'is_weighted',
            'weight_presets',
        ])->all());

        return $variant->fresh();
    }

    /**
     * Hapus varian. Induk dibiarkan agar struktur tetap bila varian lain sisa.
     */
    public function detachVariant(Product $variant): void
    {
        if (! $variant->isVariant()) {
            throw ValidationException::withMessages([
                'product' => 'Produk ini bukan varian.',
            ]);
        }

        // Stok tersisa harus nol: varian bersisa stok berarti ada aset yang
        // hilang dari pembukuan bila barisnya dihapus. `stockTotal()` hanya
        // menjumlah pivot gudang, jadi kolom global `products.stock` (dipakai
        // saat track_stock false) ikut diperiksa.
        $remaining = $variant->stockTotal() + (int) $variant->stock;

        if ($remaining > 0) {
            throw ValidationException::withMessages([
                'product' => "Varian masih memiliki stok {$remaining}. Kosongkan stok sebelum menghapus.",
            ]);
        }

        $variant->delete();
    }

    /**
     * Sinkronkan daftar varian sekaligus (dipakai form edit induk).
     *
     * @param  array<int, array<string, mixed>>  $variants
     */
    public function syncVariants(Product $parent, array $variants): Product
    {
        $this->assertIsParent($parent);

        return DB::transaction(function () use ($parent, $variants) {
            $keptIds = [];

            foreach (array_values($variants) as $index => $data) {
                $existing = isset($data['id'])
                    ? $parent->variants()->whereKey($data['id'])->first()
                    : null;

                if ($existing) {
                    $this->updateVariant($existing, $data + ['variant_sort' => $index]);
                    $keptIds[] = $existing->id;

                    continue;
                }

                $created = $this->attachVariant($parent, $data, $index);
                $keptIds[] = $created->id;
            }

            // Varian yang dihapus dari form ikut dihapus, tapi hanya bila stoknya
            // sudah nol — mencegah kehilangan stok tanpa jejak.
            $parent->variants()->whereNotIn('id', $keptIds)->get()
                ->each(fn (Product $variant) => $this->detachVariant($variant));

            return $parent->fresh(['variants']);
        });
    }

    private function assertIsParent(Product $product): void
    {
        if (! $product->is_variant_parent) {
            throw ValidationException::withMessages([
                'product' => 'Produk ini bukan induk varian.',
            ]);
        }
    }
}

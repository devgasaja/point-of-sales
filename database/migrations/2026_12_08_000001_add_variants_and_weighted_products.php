<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Varian produk (minimarket) + penimbangan berat (grosir).
     *
     * Dua kebutuhan segmen ini bertemu di tabel `products`, jadi digabung dalam
     * satu migrasi agar skemanya dirancang sekali:
     *
     * - **Varian**: produk induk (`parent_id` null) menampung anak-anak yang
     *   berbagi kategori/harga dasar. Varian tetap berupa baris `products`
     *   sendiri supaya stok, barcode, dan mutasi tidak perlu jalur khusus —
     *   `product_warehouse.stock` tetap satu-satunya sumber kebenaran stok.
     * - **Timbangan**: `is_weighted` menandai produk yang dijual per berat
     *   (beras, gula, cabai curah). `conversion_factor` di `product_units`
     *   sudah mendukung desimal, jadi yang kurang hanya penanda + preset timbang.
     */
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            // Null = produk tunggal / induk varian.
            $table->foreignId('parent_id')->nullable()->after('id')
                ->constrained('products')->cascadeOnDelete();
            // Label pembeda singkat, mis. "Goreng", "600ml", "Merah".
            $table->string('variant_name', 100)->nullable()->after('title');
            // Urutan tampil varian di bawah induknya.
            $table->unsignedInteger('variant_sort')->default(0)->after('variant_name');
            // Produk induk tidak dijual langsung: stok dikelola per varian.
            $table->boolean('is_variant_parent')->default(false)->after('variant_sort');
            // Dijual berdasarkan berat (curah).
            $table->boolean('is_weighted')->default(false)->after('is_variant_parent');
            // Preset kuantitas timbang cepat, mis. 250/500/1000 gram.
            $table->json('weight_presets')->nullable()->after('is_weighted');

            $table->index(['parent_id', 'variant_sort']);
            $table->index('is_weighted');
        });

        // Barcode varian harus unik per produk, bukan global: satu barcode bisa
        // dipakai ulang antar induk yang berbeda pada data lama. Index biasa
        // sudah ada di kolom, jadi cukup pastikan pencarian cepat.
        Schema::table('products', function (Blueprint $table) {
            $table->index('barcode', 'products_barcode_lookup_index');
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropIndex('products_barcode_lookup_index');
            $table->dropForeign(['parent_id']);
            $table->dropIndex(['parent_id', 'variant_sort']);
            $table->dropIndex(['is_weighted']);
            $table->dropColumn([
                'parent_id',
                'variant_name',
                'variant_sort',
                'is_variant_parent',
                'is_weighted',
                'weight_presets',
            ]);
        });
    }
};

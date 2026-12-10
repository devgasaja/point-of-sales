<?php

namespace App\Services;

use App\Models\Product;
use Illuminate\Validation\ValidationException;

/**
 * Perhitungan produk timbang (curah) untuk grosir.
 *
 * Harga jual `products.sell_price` selalu berarti **per kilogram**, bukan per
 * gram. Kasir memasukkan berat dalam gram karena itu yang ditampilkan timbangan
 * digital, lalu service ini yang mengubahnya menjadi nilai rupiah.
 *
 * Pembulatan memakai `intdiv`-style rounding ke rupiah penuh: transaksi lain di
 * aplikasi menyimpan uang sebagai integer, jadi tidak boleh ada pecahan yang
 * lolos ke `transaction_details`.
 */
class WeightedProductService
{
    /** Timbangan digital umumnya menampilkan gram. */
    public const GRAMS_PER_UNIT = 1000;

    /**
     * Berat minimum yang dianggap transaksi sah (1 gram).
     */
    public const MIN_GRAMS = 1;

    /**
     * Batas atas wajar satu baris timbang (100 kg). Mencegah salah ketik
     * seperti 50000 gram yang akan meledakkan total belanja.
     */
    public const MAX_GRAMS = 100_000;

    /**
     * Hitung nominal satu baris produk timbang.
     *
     * @param  int  $grams  berat dalam gram
     * @param  int  $unitPrice  harga per kilogram dalam rupiah
     */
    public function lineTotal(int $grams, int $unitPrice): int
    {
        $this->assertWeight($grams);

        return (int) round($grams * $unitPrice / self::GRAMS_PER_UNIT);
    }

    /**
     * Berat dalam kilogram sebagai float, dipakai untuk tampilan struk/laporan.
     */
    public function toKilograms(int $grams): float
    {
        return round($grams / self::GRAMS_PER_UNIT, 3);
    }

    /**
     * Validasi berat masukan kasir.
     */
    public function assertWeight(int $grams): void
    {
        if ($grams < self::MIN_GRAMS) {
            throw ValidationException::withMessages([
                'weight_grams' => 'Berat minimal 1 gram.',
            ]);
        }

        if ($grams > self::MAX_GRAMS) {
            throw ValidationException::withMessages([
                'weight_grams' => 'Berat melebihi batas 100 kg per baris.',
            ]);
        }
    }

    /**
     * Pastikan produk memang boleh dijual per berat.
     */
    public function assertWeighted(Product $product): void
    {
        if (! $product->is_weighted) {
            throw ValidationException::withMessages([
                'product_id' => 'Produk ini bukan produk timbang.',
            ]);
        }
    }

    /**
     * Ringkasan untuk UI kasir: preset berat + harga per kg + label satuan.
     */
    public function describe(Product $product): array
    {
        return [
            'product_id' => $product->id,
            'title' => $product->displayTitle(),
            'price_per_kg' => (int) $product->sell_price,
            'presets' => array_map(fn (int $grams) => [
                'grams' => $grams,
                'label' => $this->formatWeight($grams),
                'total' => $this->lineTotal($grams, (int) $product->sell_price),
            ], $product->weightPresetValues()),
        ];
    }

    /**
     * Format berat ringkas untuk struk: 250 g, 1 kg, 1,5 kg.
     */
    public function formatWeight(int $grams): string
    {
        if ($grams < self::GRAMS_PER_UNIT) {
            return $grams.' g';
        }

        $kg = $this->toKilograms($grams);

        return rtrim(rtrim(number_format($kg, 3, ',', '.'), '0'), ',').' kg';
    }
}

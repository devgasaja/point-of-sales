<?php

namespace App\Http\Requests\Product;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Validator;

/**
 * Buat produk induk varian beserta varian-variannya.
 *
 * Barcode varian divalidasi unik secara manual (bukan rule `unique`) karena
 * daftar varian masih berupa array masukan, sehingga tidak ada ID baris untuk
 * dikecualikan saat update.
 */
class StoreProductVariantRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => 'required|string|max:255',
            'sku' => 'required|string|max:255|unique:products,sku',
            'description' => 'nullable|string',
            'category_id' => 'required|exists:categories,id',
            'buy_price' => 'nullable|integer|min:0',
            'sell_price' => 'nullable|integer|min:0',
            'tax_type' => 'nullable|in:exclusive,inclusive',
            'tax_rate' => 'nullable|numeric|min:0|max:100',

            'variants' => 'required|array|min:1',
            'variants.*.variant_name' => 'required|string|max:100|distinct',
            'variants.*.sku' => 'required|string|max:255|distinct',
            'variants.*.barcode' => 'nullable|string|max:255|distinct',
            'variants.*.buy_price' => 'nullable|integer|min:0',
            'variants.*.sell_price' => 'nullable|integer|min:0',
            'variants.*.min_stock' => 'nullable|integer|min:0',
            'variants.*.max_stock' => 'nullable|integer|min:0',
            'variants.*.track_stock' => 'nullable|boolean',
            'variants.*.is_weighted' => 'nullable|boolean',
            'variants.*.weight_presets' => 'nullable|array',
            'variants.*.weight_presets.*' => 'integer|min:1|max:100000',
        ];
    }

    public function messages(): array
    {
        return [
            'variants.*.variant_name.distinct' => 'Nama varian tidak boleh sama.',
            'variants.*.sku.distinct' => 'SKU varian tidak boleh sama.',
            'variants.*.barcode.distinct' => 'Barcode varian tidak boleh sama.',
        ];
    }

    /**
     * Cek tabrakan SKU/barcode varian terhadap database dalam satu query,
     * supaya pesan errornya menunjuk indeks varian yang bermasalah.
     */
    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            $variants = collect($this->input('variants', []));

            $skus = $variants->pluck('sku')->filter()->values();
            $barcodes = $variants->pluck('barcode')->filter()->values();

            if ($skus->isEmpty() && $barcodes->isEmpty()) {
                return;
            }

            $existingSkus = DB::table('products')
                ->whereIn('sku', $skus)->pluck('sku')->all();
            $existingBarcodes = $barcodes->isEmpty()
                ? []
                : DB::table('products')->whereIn('barcode', $barcodes)->pluck('barcode')->all();

            foreach ($variants as $index => $variant) {
                if (isset($variant['sku']) && in_array($variant['sku'], $existingSkus, true)) {
                    $validator->errors()->add(
                        "variants.{$index}.sku",
                        "SKU {$variant['sku']} sudah dipakai produk lain."
                    );
                }

                if (isset($variant['barcode']) && in_array($variant['barcode'], $existingBarcodes, true)) {
                    $validator->errors()->add(
                        "variants.{$index}.barcode",
                        "Barcode {$variant['barcode']} sudah dipakai produk lain."
                    );
                }
            }
        });
    }
}

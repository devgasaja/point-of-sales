<?php

namespace App\Http\Requests\Product;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Tandai / ubah produk menjadi produk timbang (curah).
 *
 * `sell_price` untuk produk timbang dibaca sebagai harga per kilogram.
 */
class UpdateProductWeightRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'is_weighted' => 'required|boolean',
            'weight_presets' => 'nullable|array|max:6',
            'weight_presets.*' => 'integer|min:1|max:100000',
        ];
    }

    protected function prepareForValidation(): void
    {
        // Preset berat selalu dikirim sebagai daftar angka unik dan terurut,
        // supaya tombol di POS tampil konsisten tanpa perlu diolah lagi.
        $presets = collect($this->input('weight_presets', []))
            ->filter(fn ($value) => $value !== null && $value !== '')
            ->map(fn ($value) => (int) $value)
            ->unique()
            ->sort()
            ->values()
            ->all();

        $this->merge(['weight_presets' => $presets]);
    }
}

<?php

namespace App\Http\Requests\Salesman;

use Illuminate\Foundation\Http\FormRequest;

class SalesmanTargetRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'period' => ['required', 'date_format:Y-m'],
            'target_amount' => ['required', 'integer', 'min:0'],
            'target_transactions' => ['nullable', 'integer', 'min:0'],
        ];
    }

    public function attributes(): array
    {
        return [
            'period' => 'periode',
            'target_amount' => 'target omzet',
            'target_transactions' => 'target jumlah transaksi',
        ];
    }
}

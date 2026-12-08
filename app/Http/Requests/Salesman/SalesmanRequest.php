<?php

namespace App\Http\Requests\Salesman;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SalesmanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $salesmanId = $this->route('salesman')?->id;

        return [
            'code' => [
                'required', 'string', 'max:30',
                Rule::unique('salesmen', 'code')->ignore($salesmanId),
            ],
            'name' => ['required', 'string', 'max:150'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:150'],
            'user_id' => ['nullable', 'integer', 'exists:users,id'],
            'outlet_id' => ['nullable', 'integer', 'exists:outlets,id'],
            'commission_percent' => ['required', 'numeric', 'min:0', 'max:100'],
            'is_active' => ['boolean'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }

    public function attributes(): array
    {
        return [
            'code' => 'kode salesman',
            'name' => 'nama salesman',
            'commission_percent' => 'persentase komisi',
        ];
    }
}

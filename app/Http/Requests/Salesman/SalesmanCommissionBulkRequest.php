<?php

namespace App\Http\Requests\Salesman;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Bulk commission action payload (approve / pay).
 *
 * Shared by the web and API salesman controllers; both accept the same
 * `ids[]` list, so a single request class keeps the rule in one place.
 */
class SalesmanCommissionBulkRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'ids' => ['required', 'array'],
            'ids.*' => ['integer'],
        ];
    }
}

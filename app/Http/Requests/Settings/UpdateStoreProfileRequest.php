<?php

namespace App\Http\Requests\Settings;

use Illuminate\Foundation\Http\FormRequest;

class UpdateStoreProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'store_name' => 'required|string|max:255',
            'store_address' => 'required|string|max:500',
            'store_phone' => 'nullable|string|max:50',
            'store_email' => 'nullable|email|max:255',
            'store_website' => 'nullable|string|max:255',
            'store_city' => 'nullable|string|max:255',
            'store_logo' => 'nullable|image|max:2048',
            'store_npwp' => 'nullable|string|max:20',
            'store_nib' => 'nullable|string|max:30',
            'tax_default_rate' => 'nullable|numeric|min:0|max:100',

            // --- White-label branding -------------------------------------
            'app_name' => 'nullable|string|max:60',
            'tagline' => 'nullable|string|max:120',
            'primary_color' => ['nullable', 'string', 'regex:/^#?[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/'],
            'accent_color' => ['nullable', 'string', 'regex:/^#?[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/'],
            'on_primary_color' => ['nullable', 'string', 'regex:/^#?[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/'],
            'theme_color' => ['nullable', 'string', 'regex:/^#?[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/'],
            'heading_font' => ['nullable', 'string', 'max:60'],
            'body_font' => ['nullable', 'string', 'max:60'],
            'font_scale' => ['nullable', 'in:compact,normal,large'],
            'receipt_font' => ['nullable', 'string', 'max:60'],
            'receipt_footer' => 'nullable|string|max:255',
            'receipt_show_logo' => 'nullable|boolean',
            'copyright_text' => 'nullable|string|max:255',
            'login_welcome' => 'nullable|string|max:255',
            'show_demo_accounts' => 'nullable|boolean',
            'support_whatsapp' => 'nullable|string|max:30',
            'support_email' => 'nullable|email|max:255',
            'legal_company_name' => 'nullable|string|max:255',
            'legal_terms_url' => 'nullable|string|max:255',
            'legal_privacy_url' => 'nullable|string|max:255',
            'locale' => 'nullable|in:id,en',
            'timezone' => 'nullable|in:Asia/Jakarta,Asia/Makassar,Asia/Jayapura,UTC',
            'currency_code' => 'nullable|in:IDR,USD',
            'currency_symbol' => 'nullable|string|max:8',
            'currency_position' => 'nullable|in:prefix,suffix',
            'currency_decimals' => 'nullable|integer|min:0|max:3',
            'currency_thousands_sep' => 'nullable|string|max:3',
            'currency_decimal_sep' => 'nullable|string|max:3',
            'date_format' => 'nullable|in:d/m/Y,d-m-Y,Y-m-d,d M Y',

            // Image slots
            'logo_dark' => 'nullable|image|max:2048',
            'logo_mono' => 'nullable|image|max:2048',
            'favicon' => 'nullable|image|max:1024',
        ];
    }
}

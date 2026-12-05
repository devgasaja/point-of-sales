<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Seeds the global white-label brand settings.
 *
 * Every row is created with `outlet_id = NULL` because brand identity is
 * deployment-wide: guest pages, dashboard and receipts must agree. Existing
 * rows are left untouched so upgrades never clobber a configured brand.
 */
return new class extends Migration
{
    /**
     * key => [value, description]
     */
    private const SETTINGS = [
        'app_name' => ['RitelSuma', 'Nama aplikasi (title bar, PWA, footer)'],
        'tagline' => ['Sistem Kasir untuk UMKM', 'Tagline aplikasi'],
        'logo_dark' => ['', 'Logo untuk mode gelap'],
        'logo_mono' => ['', 'Logo monokrom untuk struk thermal'],
        'favicon' => ['', 'Favicon kustom'],
        'primary_color' => ['#4f46e5', 'Warna primer brand'],
        'accent_color' => ['#06b6d4', 'Warna aksen brand'],
        'on_primary_color' => ['', 'Warna teks di atas warna primer (kosong = otomatis)'],
        'heading_font' => ['Inter', 'Font judul'],
        'body_font' => ['Inter', 'Font isi'],
        'font_scale' => ['normal', 'Ukuran font dasar: compact|normal|large'],
        'receipt_font' => ['JetBrains Mono', 'Font struk'],
        'receipt_footer' => ['Terima kasih telah berbelanja', 'Teks footer struk'],
        'receipt_show_logo' => ['1', 'Tampilkan logo di struk'],
        'copyright_text' => ['', 'Teks copyright footer (dukung {year} dan {name})'],
        'login_welcome' => ['', 'Teks sambutan di halaman login'],
        'show_demo_accounts' => ['0', 'Tampilkan akun demo di halaman login'],
        'support_whatsapp' => ['', 'Nomor WhatsApp bantuan'],
        'support_email' => ['', 'Email bantuan'],
        'legal_company_name' => ['', 'Nama badan usaha'],
        'legal_terms_url' => ['', 'URL Syarat & Ketentuan'],
        'legal_privacy_url' => ['', 'URL Kebijakan Privasi'],
        'locale' => ['id', 'Bahasa default: id|en'],
        'timezone' => ['Asia/Jakarta', 'Zona waktu aplikasi'],
        'currency_code' => ['IDR', 'Kode mata uang'],
        'currency_symbol' => ['Rp', 'Simbol mata uang'],
        'currency_position' => ['prefix', 'Posisi simbol: prefix|suffix'],
        'currency_decimals' => ['0', 'Jumlah desimal mata uang'],
        'currency_thousands_sep' => ['.', 'Pemisah ribuan'],
        'currency_decimal_sep' => [',', 'Pemisah desimal'],
        'date_format' => ['d/m/Y', 'Format tanggal'],
        'theme_color' => ['', 'theme-color browser/PWA (kosong = ikut warna primer)'],
    ];

    public function up(): void
    {
        if (! Schema::hasTable('settings')) {
            return;
        }

        $hasOutletColumn = Schema::hasColumn('settings', 'outlet_id');
        $now = now();

        foreach (self::SETTINGS as $key => [$value, $description]) {
            $query = DB::table('settings')->where('key', $key);

            if ($hasOutletColumn) {
                $query->whereNull('outlet_id');
            }

            if ($query->exists()) {
                continue;
            }

            $row = [
                'key' => $key,
                'value' => $value,
                'description' => $description,
                'created_at' => $now,
                'updated_at' => $now,
            ];

            if ($hasOutletColumn) {
                $row['outlet_id'] = null;
            }

            DB::table('settings')->insert($row);
        }
    }

    public function down(): void
    {
        if (! Schema::hasTable('settings')) {
            return;
        }

        $query = DB::table('settings')->whereIn('key', array_keys(self::SETTINGS));

        if (Schema::hasColumn('settings', 'outlet_id')) {
            $query->whereNull('outlet_id');
        }

        $query->delete();
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Currency is fixed to Indonesian Rupiah app-wide, so the per-store currency
 * settings are gone. Formatting now lives in one place
 * (resources/js/Utils/format.js) and can no longer drift between screens.
 *
 * `down()` restores the keys with the IDR defaults the app used, so a rollback
 * keeps rendering identically.
 */
return new class extends Migration
{
    /** Keys removed by this migration, with the value they should come back as. */
    private const REMOVED = [
        'currency_code' => ['IDR', 'Kode mata uang'],
        'currency_symbol' => ['Rp', 'Simbol mata uang'],
        'currency_position' => ['prefix', 'Posisi simbol: prefix|suffix'],
        'currency_decimals' => ['0', 'Jumlah desimal mata uang'],
        'currency_thousands_sep' => ['.', 'Pemisah ribuan'],
        'currency_decimal_sep' => [',', 'Pemisah desimal'],
    ];

    public function up(): void
    {
        if (! Schema::hasTable('settings')) {
            return;
        }

        DB::table('settings')->whereIn('key', array_keys(self::REMOVED))->delete();
    }

    public function down(): void
    {
        if (! Schema::hasTable('settings')) {
            return;
        }

        $hasOutletColumn = Schema::hasColumn('settings', 'outlet_id');
        $now = now();

        foreach (self::REMOVED as $key => [$value, $description]) {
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
};

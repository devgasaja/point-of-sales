<?php

use App\Models\Setting;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Rebrand: the default store name is now RitelSuma.
     *
     * Only rows that still hold the previous default are touched, so any store
     * name a user has customised is left as-is.
     */
    private const PREVIOUS_DEFAULT = 'Dikasir';

    private const NEW_DEFAULT = 'RitelSuma';

    public function up(): void
    {
        if (! Schema::hasTable('settings')) {
            return;
        }

        Setting::query()
            ->where('key', 'store_name')
            ->where('value', self::PREVIOUS_DEFAULT)
            ->get()
            ->each(fn (Setting $setting) => $setting->update(['value' => self::NEW_DEFAULT]));
    }

    public function down(): void
    {
        if (! Schema::hasTable('settings')) {
            return;
        }

        Setting::query()
            ->where('key', 'store_name')
            ->where('value', self::NEW_DEFAULT)
            ->get()
            ->each(fn (Setting $setting) => $setting->update(['value' => self::PREVIOUS_DEFAULT]));
    }
};

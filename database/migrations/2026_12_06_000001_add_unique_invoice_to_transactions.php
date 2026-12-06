<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Invoice numbers are used as a lookup key (findByInvoice, receipts,
     * payment webhooks), so they must be unique. They were previously
     * generated with random suffixes and had no constraint behind them.
     */
    public function up(): void
    {
        $this->resolveDuplicateInvoices();

        Schema::table('transactions', function (Blueprint $table) {
            $table->unique('invoice');
        });
    }

    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropUnique(['invoice']);
        });
    }

    /**
     * Renumber any pre-existing duplicates so the unique index can be added
     * without failing on live data. Keeps the oldest row's invoice intact.
     */
    private function resolveDuplicateInvoices(): void
    {
        $duplicates = DB::table('transactions')
            ->select('invoice')
            ->whereNotNull('invoice')
            ->groupBy('invoice')
            ->havingRaw('COUNT(*) > 1')
            ->pluck('invoice');

        foreach ($duplicates as $invoice) {
            $ids = DB::table('transactions')
                ->where('invoice', $invoice)
                ->orderBy('id')
                ->pluck('id')
                ->slice(1);

            foreach ($ids as $index => $id) {
                DB::table('transactions')
                    ->where('id', $id)
                    ->update(['invoice' => $invoice.'-DUP'.($index + 1)]);
            }
        }
    }
};

<?php

namespace App\Support;

use App\Models\Transaction;
use Illuminate\Support\Str;

class InvoiceNumber
{
    /**
     * Generate a transaction invoice number that is guaranteed unused.
     *
     * The database also carries a unique index on `invoice`; this loop keeps
     * the rare random collision from surfacing as a 500 at the register.
     */
    public static function generate(): string
    {
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $invoice = 'TRX-'.strtoupper(Str::random(10));

            if (! Transaction::where('invoice', $invoice)->exists()) {
                return $invoice;
            }
        }

        // Practically unreachable; falls back to a time-ordered, unique value.
        return 'TRX-'.now()->format('YmdHis').strtoupper(Str::random(4));
    }
}

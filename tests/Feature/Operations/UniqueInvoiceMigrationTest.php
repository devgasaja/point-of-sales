<?php

namespace Tests\Feature\Operations;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

/**
 * The unique index on transactions.invoice is added by a migration that must
 * also clean up any pre-existing duplicates, otherwise the deploy would fail
 * halfway on live data.
 */
class UniqueInvoiceMigrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_migration_renumbers_existing_duplicate_invoices(): void
    {
        // Drop the index first so we can seed the duplicates it would reject.
        Schema::table('transactions', function ($table) {
            $table->dropUnique(['invoice']);
        });

        $cashierId = User::factory()->create()->id;

        foreach ([1, 2, 3] as $i) {
            DB::table('transactions')->insert([
                'cashier_id' => $cashierId,
                'invoice' => 'TRX-SAMEDUP1',
                'cash' => 0,
                'change' => 0,
                'discount' => 0,
                'grand_total' => 1000,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        $this->assertSame(3, DB::table('transactions')->where('invoice', 'TRX-SAMEDUP1')->count());

        // Run the migration's up() again: it should renumber then add the index.
        $migration = require database_path('migrations/2026_12_06_000001_add_unique_invoice_to_transactions.php');
        $migration->up();

        $this->assertSame(1, DB::table('transactions')->where('invoice', 'TRX-SAMEDUP1')->count());
        $this->assertSame(1, DB::table('transactions')->where('invoice', 'TRX-SAMEDUP1-DUP2')->count());
        $this->assertSame(1, DB::table('transactions')->where('invoice', 'TRX-SAMEDUP1-DUP3')->count());
        $this->assertSame(3, DB::table('transactions')->where('invoice', 'like', 'TRX-SAMEDUP1%')->count());

        $indexes = collect(Schema::getIndexes('transactions'));
        $this->assertTrue($indexes->contains(
            fn ($index) => $index['unique'] === true && $index['columns'] === ['invoice']
        ));
    }
}

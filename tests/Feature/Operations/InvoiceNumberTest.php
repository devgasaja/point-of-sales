<?php

namespace Tests\Feature\Operations;

use App\Models\Transaction;
use App\Models\User;
use App\Support\InvoiceNumber;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

/**
 * Invoice numbers are used as a lookup key for receipts and payment webhooks,
 * so a duplicate would silently point a customer at the wrong transaction.
 */
class InvoiceNumberTest extends TestCase
{
    use RefreshDatabase;

    public function test_generated_invoice_has_expected_prefix(): void
    {
        $invoice = InvoiceNumber::generate();

        $this->assertStringStartsWith('TRX-', $invoice);
        $this->assertSame(14, strlen($invoice));
    }

    public function test_generator_never_returns_an_existing_invoice(): void
    {
        $generated = [];

        for ($i = 0; $i < 50; $i++) {
            $invoice = InvoiceNumber::generate();

            $this->assertNotContains($invoice, $generated, 'Generator produced a duplicate invoice.');

            $generated[] = $invoice;
        }

        $this->assertCount(50, array_unique($generated));
    }

    public function test_database_rejects_duplicate_invoice(): void
    {
        $this->makeTransaction('TRX-DUPLICATE1');

        $this->expectException(QueryException::class);

        $this->makeTransaction('TRX-DUPLICATE1');
    }

    public function test_invoice_column_has_unique_index(): void
    {
        $indexes = collect(Schema::getIndexes('transactions'));

        $hasUniqueInvoiceIndex = $indexes->contains(
            fn ($index) => $index['unique'] === true && $index['columns'] === ['invoice']
        );

        $this->assertTrue($hasUniqueInvoiceIndex, 'transactions.invoice must have a unique index.');
    }

    private function makeTransaction(string $invoice): Transaction
    {
        return Transaction::create([
            'cashier_id' => User::factory()->create()->id,
            'invoice' => $invoice,
            'cash' => 0,
            'change' => 0,
            'discount' => 0,
            'grand_total' => 10000,
        ]);
    }
}

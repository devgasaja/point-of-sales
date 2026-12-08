<?php

namespace Tests\Feature\Salesman;

use App\Models\Salesman;
use App\Models\SalesmanTarget;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SalesmanCrudTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->admin = User::where('email', 'arya@gmail.com')->firstOrFail();
        $this->admin->markEmailAsVerified();

        $this->actingAs($this->admin);
    }

    public function test_index_page_renders(): void
    {
        Salesman::create(['code' => 'SLM-1', 'name' => 'Andi', 'commission_percent' => 1]);

        $this->get(route('salesmen.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Dashboard/Salesmen/Index')
                ->has('salesmen.data', 1)
            );
    }

    public function test_store_creates_salesman(): void
    {
        $this->post(route('salesmen.store'), [
            'code' => 'SLM-2',
            'name' => 'Budi',
            'phone' => '08123456789',
            'commission_percent' => 3.5,
            'is_active' => true,
        ])->assertRedirect(route('salesmen.index'));

        $salesman = Salesman::where('code', 'SLM-2')->firstOrFail();
        $this->assertSame('Budi', $salesman->name);
        $this->assertSame('3.50', $salesman->commission_percent);
        $this->assertTrue($salesman->is_active);
    }

    public function test_code_must_be_unique(): void
    {
        Salesman::create(['code' => 'SLM-3', 'name' => 'Cici', 'commission_percent' => 1]);

        $this->post(route('salesmen.store'), [
            'code' => 'SLM-3',
            'name' => 'Duplikat',
            'commission_percent' => 1,
        ])->assertSessionHasErrors('code');
    }

    public function test_commission_percent_is_capped_at_100(): void
    {
        $this->post(route('salesmen.store'), [
            'code' => 'SLM-4',
            'name' => 'Terlalu tinggi',
            'commission_percent' => 150,
        ])->assertSessionHasErrors('commission_percent');
    }

    public function test_update_changes_salesman(): void
    {
        $salesman = Salesman::create(['code' => 'SLM-5', 'name' => 'Lama', 'commission_percent' => 1]);

        $this->put(route('salesmen.update', $salesman->id), [
            'code' => 'SLM-5',
            'name' => 'Baru',
            'commission_percent' => 5,
            'is_active' => false,
        ])->assertRedirect(route('salesmen.index'));

        $salesman->refresh();
        $this->assertSame('Baru', $salesman->name);
        $this->assertFalse($salesman->is_active);
    }

    public function test_destroy_deletes_salesman_without_transactions(): void
    {
        $salesman = Salesman::create(['code' => 'SLM-6', 'name' => 'Hapus', 'commission_percent' => 1]);

        $this->delete(route('salesmen.destroy', $salesman->id))
            ->assertSessionHas('success');

        $this->assertNull(Salesman::find($salesman->id));
    }

    public function test_store_target_upserts_by_period(): void
    {
        $salesman = Salesman::create(['code' => 'SLM-7', 'name' => 'Target', 'commission_percent' => 1]);

        $this->post(route('salesmen.targets.store', $salesman->id), [
            'period' => '2026-12',
            'target_amount' => 1000000,
            'target_transactions' => 50,
        ])->assertSessionHas('success');

        $this->post(route('salesmen.targets.store', $salesman->id), [
            'period' => '2026-12',
            'target_amount' => 2000000,
        ])->assertSessionHas('success');

        $this->assertSame(1, SalesmanTarget::count());
        $this->assertSame(2000000, (int) SalesmanTarget::first()->target_amount);
    }

    public function test_report_page_renders(): void
    {
        Salesman::create(['code' => 'SLM-8', 'name' => 'Laporan', 'commission_percent' => 2]);

        $this->get(route('salesmen.report', ['period' => now()->format('Y-m')]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Dashboard/Salesmen/Report')
                ->has('rows', 1)
            );
    }

    public function test_commissions_page_renders(): void
    {
        $this->get(route('salesmen.commissions'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Salesmen/Commissions'));
    }

    public function test_cashier_without_permission_is_forbidden(): void
    {
        $cashier = User::where('email', 'cashier@gmail.com')->first();
        $cashier->markEmailAsVerified();
        $this->actingAs($cashier);

        $this->get(route('salesmen.index'))->assertForbidden();
    }
}

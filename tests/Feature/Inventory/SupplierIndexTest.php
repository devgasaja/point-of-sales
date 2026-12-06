<?php

namespace Tests\Feature\Inventory;

use App\Models\Supplier;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class SupplierIndexTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Permission::firstOrCreate([
            'name' => 'suppliers-access',
            'guard_name' => 'web',
        ]);
    }

    private function user(): User
    {
        $user = User::factory()->create();
        $user->givePermissionTo('suppliers-access');

        return $user;
    }

    public function test_index_paginates_and_searches_across_name_phone_and_email(): void
    {
        Supplier::create(['name' => 'PT Sumber Makmur', 'phone' => '0811', 'email' => 'a@sm.test']);
        Supplier::create(['name' => 'CV Berkah Jaya', 'phone' => '0822', 'email' => 'b@bj.test']);

        $this->actingAs($this->user())
            ->get(route('suppliers.index', ['search' => 'Berkah']))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Dashboard/Suppliers/Index')
                ->has('suppliers.data', 1)
                ->where('suppliers.data.0.name', 'CV Berkah Jaya')
                ->where('filters.search', 'Berkah'));

        // Search also matches phone and email, not just name.
        $this->actingAs($this->user())
            ->get(route('suppliers.index', ['search' => '0811']))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('suppliers.data.0.name', 'PT Sumber Makmur'));
    }

    public function test_index_exposes_payables_count_and_paginator_shape(): void
    {
        Supplier::create(['name' => 'PT Tanpa Hutang']);

        $this->actingAs($this->user())
            ->get(route('suppliers.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('suppliers.data.0.payables_count')
                ->where('suppliers.data.0.payables_count', 0)
                ->has('suppliers.links'));
    }

    public function test_create_and_edit_pages_render(): void
    {
        $supplier = Supplier::create(['name' => 'PT Sumber Makmur', 'phone' => '0811']);

        $this->actingAs($this->user())
            ->get(route('suppliers.create'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Suppliers/Create'));

        $this->actingAs($this->user())
            ->get(route('suppliers.edit', $supplier))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Dashboard/Suppliers/Edit')
                ->where('supplier.name', 'PT Sumber Makmur'));
    }
}

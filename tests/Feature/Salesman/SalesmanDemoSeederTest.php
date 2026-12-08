<?php

namespace Tests\Feature\Salesman;

use App\Models\User;
use Database\Seeders\SalesmanDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

/**
 * Memastikan akun demo yang dilaporkan ke pengguna benar-benar bisa login
 * dan mengakses halaman salesman sesuai perannya.
 */
class SalesmanDemoSeederTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(\Database\Seeders\DemoSeeder::class);
    }

    public function test_five_active_salesmen_exist(): void
    {
        $this->assertSame(5, \App\Models\Salesman::active()->count());
        $this->assertSame(6, \App\Models\Salesman::count());
    }

    public function test_demo_passwords_are_valid(): void
    {
        $emails = [
            'arya@gmail.com',
            'manager@gmail.com',
            'cashier@gmail.com',
            'sales1@gmail.com',
            'sales2@gmail.com',
            'sales3@gmail.com',
            'sales4@gmail.com',
            'sales5@gmail.com',
        ];

        foreach ($emails as $email) {
            $user = User::where('email', $email)->first();
            $this->assertNotNull($user, "Akun {$email} tidak ada.");
            $this->assertTrue(
                Hash::check('password', $user->password),
                "Password demo untuk {$email} tidak valid.",
            );
        }
    }

    public function test_admin_can_open_salesman_pages(): void
    {
        $admin = User::where('email', 'arya@gmail.com')->firstOrFail();

        $this->actingAs($admin)->get(route('salesmen.index'))->assertOk();
        $this->actingAs($admin)->get(route('salesmen.commissions'))->assertOk();
        $this->actingAs($admin)->get(route('salesmen.report'))->assertOk();
    }

    public function test_salesman_can_login_and_view_own_commission_page(): void
    {
        $sales = User::where('email', 'sales1@gmail.com')->firstOrFail();

        $this->actingAs($sales)->get(route('salesmen.commissions'))->assertOk();

        // Salesman tidak boleh mengelola master salesman maupun mengubah komisi.
        $this->actingAs($sales)->get(route('salesmen.create'))->assertForbidden();
        $this->actingAs($sales)->get(route('salesmen.edit', 1))->assertForbidden();
    }
}

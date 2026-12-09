<?php

namespace Tests\Feature\Settings;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class PreferencesValidationTest extends TestCase
{
    use RefreshDatabase;

    private function user(): User
    {
        $user = User::factory()->create();
        $user->markEmailAsVerified();

        return $user;
    }

    public function test_application_locale_is_pinned_to_indonesian(): void
    {
        // A stored preference, session value or Accept-Language header must not
        // be able to switch the UI away from Bahasa Indonesia.
        $user = $this->user();
        $user->forceFill(['locale' => 'en'])->save();

        $this->actingAs($user)
            ->withSession(['locale' => 'en'])
            ->withHeader('Accept-Language', 'en-US,en;q=0.9')
            ->get(route('profile.edit'));

        $this->assertSame('id', app()->getLocale());
    }

    public function test_language_switch_route_no_longer_exists(): void
    {
        $this->assertFalse(Route::has('language.switch'));
    }

    /**
     * A `__('auth.failed')` with no matching lang file renders the raw key to
     * the user, which looks like a crash. This scans app/ for static keys and
     * proves each one resolves in the Indonesian locale.
     */
    public function test_static_translation_keys_resolve(): void
    {
        app()->setLocale('id');

        $keys = [];
        $iterator = new \RecursiveIteratorIterator(
            new \RecursiveDirectoryIterator(base_path('app')),
        );

        foreach ($iterator as $file) {
            if (! $file->isFile() || $file->getExtension() !== 'php') {
                continue;
            }

            $source = file_get_contents($file->getPathname());
            preg_match_all('/\b(?:__|trans)\(\s*[\'"]([^\'"]+)[\'"]/', $source, $matches);

            foreach ($matches[1] as $key) {
                $keys[$key] = true;
            }
        }

        $this->assertNotEmpty($keys, 'Expected at least one translation call in app/.');

        $missing = [];
        foreach (array_keys($keys) as $key) {
            if (__($key) === $key) {
                $missing[] = $key;
            }
        }

        $this->assertSame([], $missing, 'Untranslated keys: '.implode(', ', $missing));
    }

    public function test_outlet_switch_requires_integer_outlet_id(): void
    {
        $user = $this->user();

        $this->actingAs($user)
            ->postJson(route('outlet.switch'), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('outlet_id');

        $this->actingAs($user)
            ->postJson(route('outlet.switch'), ['outlet_id' => 'not-an-id'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('outlet_id');
    }

    public function test_low_stock_notification_requires_existing_product(): void
    {
        $user = $this->user();

        $this->actingAs($user)
            ->postJson(route('notifications.stock.read'), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('product_id');

        $this->actingAs($user)
            ->postJson(route('notifications.stock.read'), ['product_id' => 999999])
            ->assertStatus(422)
            ->assertJsonValidationErrors('product_id');
    }

    public function test_region_endpoints_require_parent_code(): void
    {
        $user = $this->user();

        $this->actingAs($user)
            ->getJson(route('regions.regencies'))
            ->assertStatus(422)
            ->assertJsonValidationErrors('province_id');

        $this->actingAs($user)
            ->getJson(route('regions.districts'))
            ->assertStatus(422)
            ->assertJsonValidationErrors('regency_id');

        $this->actingAs($user)
            ->getJson(route('regions.villages'))
            ->assertStatus(422)
            ->assertJsonValidationErrors('district_id');
    }
}

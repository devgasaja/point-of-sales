<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\SendWhatsappTestRequest;
use App\Http\Requests\Settings\UpdateLoyaltySettingsRequest;
use App\Http\Requests\Settings\UpdatePrinterSettingsRequest;
use App\Http\Requests\Settings\UpdateSalesTargetRequest;
use App\Http\Requests\Settings\UpdateStoreProfileRequest;
use App\Http\Requests\Settings\UpdateWhatsappSettingsRequest;
use App\Models\Setting;
use App\Services\AuditLogService;
use App\Services\Brand\BrandService;
use App\Services\LoyaltyService;
use App\Services\OutletAccessService;
use App\Services\WhatsAppService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class SettingController extends Controller
{
    public function __construct(
        protected readonly AuditLogService $auditLogService,
        protected readonly LoyaltyService $loyaltyService,
        protected readonly WhatsAppService $whatsAppService,
        protected readonly OutletAccessService $outletAccessService
    ) {}

    /**
     * Drop the memoised brand so the next render sees fresh values.
     */
    protected function forgetBrandCache(): void
    {
        app(BrandService::class)->flush();
    }

    /**
     * Show the target settings page
     */
    public function target()
    {
        $outlet = $this->outletAccessService->activeOutlet(request());
        $settings = [
            'monthly_sales_target' => Setting::getForOutlet('monthly_sales_target', $outlet, 0),
        ];

        return Inertia::render('Dashboard/Settings/Target', [
            'settings' => $settings,
        ]);
    }

    /**
     * Update target settings
     */
    public function updateTarget(UpdateSalesTargetRequest $request)
    {
        $validated = $request->validated();

        Setting::setForOutlet(
            'monthly_sales_target',
            $validated['monthly_sales_target'],
            $this->outletAccessService->activeOutlet($request),
            'Target penjualan bulanan'
        );

        return back()->with('success', 'Target berhasil disimpan');
    }

    /**
     * Store profile settings page
     */
    public function storeProfile()
    {
        $outlet = $this->outletAccessService->activeOutlet(request());
        $brand = app(BrandService::class);

        $settings = [
            'store_name' => Setting::getForOutlet('store_name', $outlet, ''),
            'store_logo' => Setting::getForOutlet('store_logo', $outlet, ''),
            'store_address' => Setting::getForOutlet('store_address', $outlet, ''),
            'store_phone' => Setting::getForOutlet('store_phone', $outlet, ''),
            'store_email' => Setting::getForOutlet('store_email', $outlet, ''),
            'store_website' => Setting::getForOutlet('store_website', $outlet, ''),
            'store_city' => Setting::getForOutlet('store_city', $outlet, ''),
            'store_npwp' => Setting::get('store_npwp', ''),
            'store_nib' => Setting::get('store_nib', ''),
            'tax_default_rate' => Setting::get('tax_default_rate', '11.00'),
        ];

        // White-label fields edited from the appearance/copy tabs. These are
        // global-only, but `store_name`/`store_logo` already resolved above
        // from the active outlet, so they must not be overwritten here.
        $outletScoped = [
            'store_name', 'store_logo', 'store_address', 'store_phone',
            'store_email', 'store_website', 'store_city',
        ];

        foreach (array_keys(BrandService::DEFAULTS) as $key) {
            if (in_array($key, $outletScoped, true)) {
                continue;
            }

            $settings[$key] = $brand->get($key);
        }

        return Inertia::render('Dashboard/Settings/Store', [
            'settings' => $settings,
            'brand' => $brand->toArray(),
            'fontOptions' => BrandService::FONTS,
            'presets' => BrandService::PRESETS,
        ]);
    }

    /**
     * Update store profile settings
     */
    public function updateStoreProfile(UpdateStoreProfileRequest $request)
    {
        $outlet = $this->outletAccessService->activeOutlet($request);
        $validated = $request->validated();

        $before = [
            'store_name' => Setting::getForOutlet('store_name', $outlet, ''),
            'store_address' => Setting::getForOutlet('store_address', $outlet, ''),
            'store_phone' => Setting::getForOutlet('store_phone', $outlet, ''),
            'store_email' => Setting::getForOutlet('store_email', $outlet, ''),
            'store_website' => Setting::getForOutlet('store_website', $outlet, ''),
            'store_city' => Setting::getForOutlet('store_city', $outlet, ''),
            'store_logo_changed' => false,
        ];

        $logoPath = Setting::getForOutlet('store_logo', $outlet);
        $logoChanged = false;

        if ($request->file('store_logo')) {
            if ($logoPath) {
                Storage::disk('public')->delete($logoPath);
            }
            $logoPath = $request->file('store_logo')->store('store', 'public');
            $logoChanged = true;
        }

        Setting::setForOutlet('store_name', $validated['store_name'], $outlet, 'Nama toko');
        Setting::setForOutlet('store_address', $validated['store_address'], $outlet, 'Alamat toko');
        Setting::setForOutlet('store_phone', $validated['store_phone'] ?? null, $outlet, 'Telepon toko');
        Setting::setForOutlet('store_email', $validated['store_email'] ?? null, $outlet, 'Email toko');
        Setting::setForOutlet('store_website', $validated['store_website'] ?? null, $outlet, 'Website toko');
        Setting::setForOutlet('store_city', $validated['store_city'] ?? null, $outlet, 'Kota/Kabupaten toko');
        Setting::setForOutlet('store_logo', $logoPath, $outlet, 'Logo toko');
        // Brand assets are deployment-wide: guest pages (login, setup) cannot
        // resolve an outlet-scoped logo, so mirror it to the global scope.
        Setting::set('store_logo', $logoPath, 'Logo toko (global/brand)');
        $this->forgetBrandCache();
        Setting::set('store_npwp', $validated['store_npwp'] ?? null, 'NPWP Toko');
        Setting::set('store_nib', $validated['store_nib'] ?? null, 'NIB Toko');
        Setting::set('tax_default_rate', $validated['tax_default_rate'] ?? null, 'Default tarif PPN (%)');

        $this->saveBrandSettings($request, $validated);

        $this->auditLogService->log(
            event: 'store.setting.updated',
            module: 'store_settings',
            auditable: ['target_label' => 'Store Profile'],
            description: 'Profil toko diperbarui.',
            before: $before,
            after: [
                'store_name' => $validated['store_name'],
                'store_address' => $validated['store_address'],
                'store_phone' => $validated['store_phone'] ?? null,
                'store_email' => $validated['store_email'] ?? null,
                'store_website' => $validated['store_website'] ?? null,
                'store_city' => $validated['store_city'] ?? null,
                'store_logo_changed' => $logoChanged,
                'store_npwp' => ($validated['store_npwp'] ?? null) ? '***' : null,
                'tax_default_rate' => $validated['tax_default_rate'] ?? null,
            ],
        );

        return back()->with('success', 'Profil toko berhasil diperbarui');
    }

    /**
     * Persist every white-label field edited from the store settings page.
     *
     * All of these are global (outlet_id = NULL) because brand identity is
     * deployment-wide, not per-outlet.
     *
     * @param  array<string, mixed>  $validated
     */
    protected function saveBrandSettings(Request $request, array $validated): void
    {
        $textFields = [
            'app_name',
            'tagline',
            'primary_color',
            'accent_color',
            'on_primary_color',
            'heading_font',
            'body_font',
            'font_scale',
            'receipt_font',
            'receipt_footer',
            'copyright_text',
            'login_welcome',
            'support_whatsapp',
            'support_email',
            'legal_company_name',
            'legal_terms_url',
            'legal_privacy_url',
            'locale',
            'timezone',
            'currency_code',
            'currency_symbol',
            'currency_position',
            'currency_decimals',
            'currency_thousands_sep',
            'currency_decimal_sep',
            'date_format',
            'theme_color',
        ];

        foreach ($textFields as $field) {
            if (array_key_exists($field, $validated)) {
                Setting::set($field, $validated[$field]);
            }
        }

        // Booleans always have a definite value, so absence means "off".
        foreach (['receipt_show_logo', 'show_demo_accounts'] as $flag) {
            if ($request->has($flag)) {
                Setting::set($flag, filter_var($request->input($flag), FILTER_VALIDATE_BOOL) ? '1' : '0');
            }
        }

        // Optional image slots: logo (light), logo dark mode, logo mono, favicon.
        foreach (['logo_dark', 'logo_mono', 'favicon'] as $slot) {
            if ($request->file($slot)) {
                $previous = Setting::get($slot);

                if ($previous && Storage::disk('public')->exists($previous)) {
                    Storage::disk('public')->delete($previous);
                }

                Setting::set($slot, $request->file($slot)->store('brand', 'public'));
            }
        }

        // Explicit removals (checkbox "hapus logo").
        foreach (['store_logo', 'logo_dark', 'logo_mono', 'favicon'] as $slot) {
            if ($request->boolean("remove_{$slot}")) {
                $previous = Setting::get($slot);

                if ($previous && Storage::disk('public')->exists($previous)) {
                    Storage::disk('public')->delete($previous);
                }

                Setting::set($slot, '');
            }
        }

        $this->forgetBrandCache();
    }

    public function printer()
    {
        $outlet = $this->outletAccessService->activeOutlet(request());

        return Inertia::render('Dashboard/Settings/Printer', [
            'settings' => [
                'printer_auto_print' => Setting::getBoolForOutlet('printer_auto_print', $outlet, false),
                'printer_paper_size' => Setting::getForOutlet('printer_paper_size', $outlet, '80mm'),
            ],
        ]);
    }

    public function updatePrinter(UpdatePrinterSettingsRequest $request)
    {
        $outlet = $this->outletAccessService->activeOutlet($request);
        $validated = $request->validated();

        Setting::setForOutlet('printer_auto_print', $validated['printer_auto_print'] ? '1' : '0', $outlet, 'Auto-print receipt setelah transaksi');
        Setting::setForOutlet('printer_paper_size', $validated['printer_paper_size'], $outlet, 'Ukuran kertas printer thermal');

        return back()->with('success', 'Pengaturan printer disimpan.');
    }

    public function loyalty()
    {
        return Inertia::render('Dashboard/Settings/Loyalty', [
            'settings' => $this->loyaltyService->settingsPayload(),
        ]);
    }

    public function updateLoyalty(UpdateLoyaltySettingsRequest $request)
    {
        $validated = $request->validated();

        $orderedThresholds = [
            'regular' => (int) $validated['tiers']['regular'],
            'silver' => (int) $validated['tiers']['silver'],
            'gold' => (int) $validated['tiers']['gold'],
            'platinum' => (int) $validated['tiers']['platinum'],
        ];

        $before = $this->loyaltyService->settingsPayload();
        $this->loyaltyService->updateSettings([
            ...$validated,
            'tiers' => $orderedThresholds,
        ]);
        $this->loyaltyService->syncAllMemberTiers();

        $this->auditLogService->log(
            event: 'loyalty.setting.updated',
            module: 'loyalty_settings',
            auditable: ['target_label' => 'Loyalty Settings'],
            description: 'Pengaturan loyalty diperbarui.',
            before: $before,
            after: $this->loyaltyService->settingsPayload()
        );

        return back()->with('success', 'Pengaturan loyalty berhasil disimpan');
    }

    public function whatsapp()
    {
        $outlet = $this->outletAccessService->activeOutlet(request());
        $waStatus = ['connected' => false, 'phone' => null, 'qr' => null];
        if (Setting::getForOutlet('wa_service_url', $outlet)) {
            try {
                $waStatus = $this->whatsAppService->status($outlet);
            } catch (\Exception $e) {
                $waStatus['error'] = $e->getMessage();
            }
        }

        return Inertia::render('Dashboard/Settings/Whatsapp', [
            'settings' => [
                'wa_service_url' => Setting::getForOutlet('wa_service_url', $outlet, ''),
                'wa_enabled' => Setting::getBoolForOutlet('wa_enabled', $outlet, false),
                'wa_auto_reminder' => Setting::getBoolForOutlet('wa_auto_reminder', $outlet, false),
                'wa_auto_invoice' => Setting::getBoolForOutlet('wa_auto_invoice', $outlet, false),
            ],
            'waStatus' => $waStatus,
        ]);
    }

    public function updateWhatsapp(UpdateWhatsappSettingsRequest $request)
    {
        $outlet = $this->outletAccessService->activeOutlet($request);
        $validated = $request->validated();

        Setting::setForOutlet('wa_service_url', $validated['wa_service_url'] ?? '', $outlet, 'URL service WhatsApp');
        Setting::setForOutlet('wa_enabled', ($validated['wa_enabled'] ?? false) ? '1' : '0', $outlet, 'WhatsApp gateway aktif');
        Setting::setForOutlet('wa_auto_reminder', ($validated['wa_auto_reminder'] ?? false) ? '1' : '0', $outlet, 'Auto-kirim reminder via WA');
        Setting::setForOutlet('wa_auto_invoice', ($validated['wa_auto_invoice'] ?? false) ? '1' : '0', $outlet, 'Auto-kirim invoice via WA');

        return back()->with('success', 'Pengaturan WhatsApp disimpan.');
    }

    public function testWhatsapp(SendWhatsappTestRequest $request)
    {
        $outlet = $this->outletAccessService->activeOutlet($request);

        $sent = $this->whatsAppService->send(
            $request->validated('target'),
            'Test pesan dari Point of Sales — '.config('app.url'),
            $outlet
        );

        return response()->json(['status' => $sent]);
    }

    public function startWhatsapp(Request $request)
    {
        $result = $this->whatsAppService->start($this->outletAccessService->activeOutlet($request));

        return response()->json($result);
    }

    public function whatsappStatus(Request $request)
    {
        $status = $this->whatsAppService->status($this->outletAccessService->activeOutlet($request));

        return response()->json($status);
    }

    public function disconnectWhatsapp(Request $request)
    {
        $this->whatsAppService->disconnect($this->outletAccessService->activeOutlet($request));

        return response()->json(['status' => true]);
    }
}

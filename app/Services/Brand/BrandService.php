<?php

namespace App\Services\Brand;

use App\Models\Setting;
use App\Support\Brand\ColorPalette;
use Illuminate\Support\Facades\Schema;

/**
 * Single source of truth for every white-label brand value.
 *
 * All brand settings live at the *global* level (`outlet_id = null`) so a
 * single deployment carries one identity: guest pages, dashboard, receipts
 * and the PWA manifest all resolve through here.
 */
class BrandService
{
    /** Defaults shipped with the application; never user-facing. */
    public const DEFAULTS = [
        'app_name' => 'RitelSuma',
        'tagline' => 'Sistem Kasir untuk UMKM',
        'store_name' => 'RitelSuma',
        'store_logo' => '',
        'logo_dark' => '',
        'logo_mono' => '',
        'favicon' => '',
        'primary_color' => '#4f46e5',
        'accent_color' => '#06b6d4',
        'on_primary_color' => '',
        'heading_font' => 'Inter',
        'body_font' => 'Inter',
        'font_scale' => 'normal',
        'receipt_font' => 'JetBrains Mono',
        'receipt_footer' => 'Terima kasih telah berbelanja',
        'receipt_show_logo' => '1',
        'copyright_text' => '',
        'login_welcome' => '',
        'show_demo_accounts' => '0',
        'support_whatsapp' => '',
        'support_email' => '',
        'legal_company_name' => '',
        'legal_terms_url' => '',
        'legal_privacy_url' => '',
        'locale' => 'id',
        'timezone' => 'Asia/Jakarta',
        'currency_code' => 'IDR',
        'currency_symbol' => 'Rp',
        'currency_position' => 'prefix',
        'currency_decimals' => '0',
        'currency_thousands_sep' => '.',
        'currency_decimal_sep' => ',',
        'date_format' => 'd/m/Y',
        'theme_color' => '',
    ];

    /** Fonts offered in the appearance tab; keeps rendering predictable. */
    public const FONTS = [
        'Inter' => 'Inter',
        'Plus Jakarta Sans' => 'Plus Jakarta Sans',
        'Poppins' => 'Poppins',
        'Nunito' => 'Nunito',
        'Roboto' => 'Roboto',
        'Open Sans' => 'Open Sans',
        'Lato' => 'Lato',
        'Montserrat' => 'Montserrat',
        'Source Sans 3' => 'Source Sans 3',
        'JetBrains Mono' => 'JetBrains Mono',
        'IBM Plex Mono' => 'IBM Plex Mono',
    ];

    /** Ready-made palettes so admins can start from a known-good scheme. */
    public const PRESETS = [
        'indigo' => ['label' => 'Indigo', 'primary' => '#4f46e5', 'accent' => '#06b6d4'],
        'emerald' => ['label' => 'Emerald', 'primary' => '#059669', 'accent' => '#0ea5e9'],
        'rose' => ['label' => 'Rose', 'primary' => '#e11d48', 'accent' => '#f59e0b'],
        'amber' => ['label' => 'Amber', 'primary' => '#d97706', 'accent' => '#0891b2'],
        'violet' => ['label' => 'Violet', 'primary' => '#7c3aed', 'accent' => '#ec4899'],
        'slate' => ['label' => 'Slate', 'primary' => '#475569', 'accent' => '#0ea5e9'],
        'teal' => ['label' => 'Teal', 'primary' => '#0d9488', 'accent' => '#8b5cf6'],
        'orange' => ['label' => 'Orange', 'primary' => '#ea580c', 'accent' => '#2563eb'],
    ];

    /** Resolved values, memoised per request. */
    private ?array $resolved = null;

    /**
     * All raw brand values (strings), with defaults applied.
     *
     * @return array<string, string>
     */
    public function raw(): array
    {
        if ($this->resolved !== null) {
            return $this->resolved;
        }

        if (! Schema::hasTable('settings')) {
            return $this->resolved = self::DEFAULTS;
        }

        $stored = Setting::query()
            ->whereNull('outlet_id')
            ->whereIn('key', array_keys(self::DEFAULTS))
            ->pluck('value', 'key')
            ->all();

        $values = self::DEFAULTS;

        foreach ($stored as $key => $value) {
            if ($value !== null && $value !== '') {
                $values[$key] = (string) $value;
            }
        }

        return $this->resolved = $values;
    }

    /**
     * Forget the memoised values (used after a settings update).
     */
    public function flush(): void
    {
        $this->resolved = null;
    }

    public function get(string $key, ?string $default = null): ?string
    {
        return $this->raw()[$key] ?? $default ?? (self::DEFAULTS[$key] ?? null);
    }

    public function bool(string $key): bool
    {
        return filter_var($this->get($key, '0'), FILTER_VALIDATE_BOOL);
    }

    /**
     * Public URL for an uploaded asset, or null when unset.
     */
    public function assetUrl(?string $path): ?string
    {
        if ($path === null || $path === '') {
            return null;
        }

        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            return $path;
        }

        if (str_starts_with($path, '/')) {
            return url($path);
        }

        return asset('storage/'.ltrim($path, '/'));
    }

    /**
     * The payload shared with every Inertia page and public endpoint.
     */
    public function toArray(): array
    {
        $primary = ColorPalette::normalize($this->get('primary_color')) ?? self::DEFAULTS['primary_color'];
        $accent = ColorPalette::normalize($this->get('accent_color')) ?? self::DEFAULTS['accent_color'];

        $onPrimary = ColorPalette::normalize($this->get('on_primary_color'))
            ?? ColorPalette::contrastForeground($primary);

        $themeColor = ColorPalette::normalize($this->get('theme_color')) ?? $primary;

        $name = $this->get('app_name') ?: self::DEFAULTS['app_name'];

        return [
            'name' => $name,
            'tagline' => $this->get('tagline'),
            'logo' => $this->assetUrl($this->get('store_logo')),
            'logo_dark' => $this->assetUrl($this->get('logo_dark')),
            'logo_mono' => $this->assetUrl($this->get('logo_mono')),
            'favicon' => $this->assetUrl($this->get('favicon')),
            'initials' => $this->initials($name),
            'colors' => [
                'primary' => $primary,
                'accent' => $accent,
                'on_primary' => $onPrimary,
                'theme' => $themeColor,
                'primary_ramp' => ColorPalette::ramp($primary),
                'accent_ramp' => ColorPalette::ramp($accent),
            ],
            'fonts' => [
                'heading' => $this->get('heading_font'),
                'body' => $this->get('body_font'),
                'scale' => $this->get('font_scale'),
                'receipt' => $this->get('receipt_font'),
            ],
            'receipt' => [
                'footer' => $this->get('receipt_footer'),
                'show_logo' => $this->bool('receipt_show_logo'),
            ],
            'copy' => [
                'copyright' => $this->copyright(),
                'login_welcome' => $this->get('login_welcome'),
                'show_demo_accounts' => $this->bool('show_demo_accounts'),
            ],
            'support' => [
                'whatsapp' => $this->get('support_whatsapp'),
                'email' => $this->get('support_email'),
            ],
            'legal' => [
                'company' => $this->get('legal_company_name'),
                'terms_url' => $this->get('legal_terms_url'),
                'privacy_url' => $this->get('legal_privacy_url'),
            ],
            'regional' => [
                'locale' => $this->get('locale'),
                'timezone' => $this->get('timezone'),
                'currency' => [
                    'code' => $this->get('currency_code'),
                    'symbol' => $this->get('currency_symbol'),
                    'position' => $this->get('currency_position'),
                    'decimals' => (int) $this->get('currency_decimals', '0'),
                    'thousands_sep' => $this->get('currency_thousands_sep'),
                    'decimal_sep' => $this->get('currency_decimal_sep'),
                ],
                'date_format' => $this->get('date_format'),
            ],
        ];
    }

    /**
     * Initials used when no logo has been uploaded ("Toko Makmur" -> "TM").
     */
    public function initials(?string $name = null): string
    {
        $name = trim((string) ($name ?? $this->get('app_name')));

        if ($name === '') {
            return 'RS';
        }

        $words = preg_split('/\s+/', $name) ?: [];
        $words = array_values(array_filter($words, fn (string $w): bool => $w !== ''));

        if (count($words) >= 2) {
            return mb_strtoupper(mb_substr($words[0], 0, 1).mb_substr($words[1], 0, 1));
        }

        return mb_strtoupper(mb_substr($name, 0, 2));
    }

    /**
     * Footer copyright line, with `{year}` and `{name}` substituted.
     */
    public function copyright(): string
    {
        $custom = trim((string) $this->get('copyright_text'));

        if ($custom !== '') {
            return str_replace(
                ['{year}', '{name}'],
                [(string) now()->year, (string) $this->get('app_name')],
                $custom
            );
        }

        return '© '.now()->year.' '.$this->get('app_name');
    }

    /**
     * Root font size multiplier for the compact/normal/large options.
     */
    public function fontScaleFactor(?string $scale = null): string
    {
        return match ($scale ?? $this->get('font_scale')) {
            'compact' => '0.9375',
            'large' => '1.0625',
            default => '1',
        };
    }

    /**
     * CSS custom properties injected into the document head.
     *
     * Tailwind reads `primary`/`accent` through these variables, so every
     * existing `bg-primary-600` class follows the configured brand colour
     * without touching a single component.
     */
    public function cssVariables(): string
    {
        $brand = $this->toArray();

        $lines = [];

        foreach ($brand['colors']['primary_ramp'] as $shade => $hex) {
            [$r, $g, $b] = ColorPalette::hexToRgb($hex);
            $lines[] = "--color-primary-{$shade}: {$r} {$g} {$b};";
        }

        foreach ($brand['colors']['accent_ramp'] as $shade => $hex) {
            [$r, $g, $b] = ColorPalette::hexToRgb($hex);
            $lines[] = "--color-accent-{$shade}: {$r} {$g} {$b};";
        }

        [$or, $og, $ob] = ColorPalette::hexToRgb($brand['colors']['on_primary']);
        $lines[] = "--color-on-primary: {$or} {$og} {$ob};";

        $lines[] = '--brand-primary: '.$brand['colors']['primary'].';';
        $lines[] = '--brand-accent: '.$brand['colors']['accent'].';';
        $lines[] = '--brand-theme: '.$brand['colors']['theme'].';';
        $lines[] = '--brand-font-heading: '."'{$brand['fonts']['heading']}', ui-sans-serif, system-ui, sans-serif;";
        $lines[] = '--brand-font-body: '."'{$brand['fonts']['body']}', ui-sans-serif, system-ui, sans-serif;";
        $lines[] = '--brand-font-receipt: '."'{$brand['fonts']['receipt']}', ui-monospace, monospace;";
        $lines[] = '--brand-font-scale: '.$this->fontScaleFactor($brand['fonts']['scale']).';';

        return ":root{\n    ".implode("\n    ", $lines)."\n}";
    }

    /**
     * Google Fonts URL for the selected families (null when nothing custom).
     */
    public function googleFontsUrl(): ?string
    {
        $families = array_unique(array_filter([
            $this->get('heading_font'),
            $this->get('body_font'),
            $this->get('receipt_font'),
        ], fn (?string $f): bool => $f !== null && $f !== ''));

        if ($families === []) {
            return null;
        }

        $parts = array_map(
            fn (string $family): string => 'family='.str_replace(' ', '+', $family).':wght@300;400;500;600;700;800',
            $families
        );

        return 'https://fonts.googleapis.com/css2?'.implode('&', $parts).'&display=swap';
    }
}

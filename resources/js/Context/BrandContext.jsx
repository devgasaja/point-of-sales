import { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import { usePage } from '@inertiajs/react';

/**
 * Fallback brand used before the server payload is available (and in tests).
 * Mirrors App\Services\Brand\BrandService::DEFAULTS so nothing renders blank.
 */
const FALLBACK_BRAND = {
    name: 'RitelSuma',
    tagline: 'Sistem Kasir untuk UMKM',
    logo: null,
    logo_dark: null,
    logo_mono: null,
    favicon: null,
    initials: 'RS',
    colors: {
        primary: '#4f46e5',
        accent: '#06b6d4',
        on_primary: '#ffffff',
        theme: '#4f46e5',
    },
    fonts: {
        heading: 'Inter',
        body: 'Inter',
        scale: 'normal',
        receipt: 'JetBrains Mono',
    },
    receipt: { footer: 'Terima kasih telah berbelanja', show_logo: true },
    copy: { copyright: '', login_welcome: '', show_demo_accounts: false },
    support: { whatsapp: '', email: '' },
    legal: { company: '', terms_url: '', privacy_url: '' },
    regional: {
        locale: 'id',
        timezone: 'Asia/Jakarta',
        currency: {
            code: 'IDR',
            symbol: 'Rp',
            position: 'prefix',
            decimals: 0,
            thousands_sep: '.',
            decimal_sep: ',',
        },
        date_format: 'd/m/Y',
    },
};

const BrandContext = createContext(FALLBACK_BRAND);

/**
 * Normalise server brand props so consumers never need null checks.
 */
function withFallback(brand) {
    if (!brand) {
        return FALLBACK_BRAND;
    }

    return {
        ...FALLBACK_BRAND,
        ...brand,
        colors: { ...FALLBACK_BRAND.colors, ...(brand.colors ?? {}) },
        fonts: { ...FALLBACK_BRAND.fonts, ...(brand.fonts ?? {}) },
        receipt: { ...FALLBACK_BRAND.receipt, ...(brand.receipt ?? {}) },
        copy: { ...FALLBACK_BRAND.copy, ...(brand.copy ?? {}) },
        support: { ...FALLBACK_BRAND.support, ...(brand.support ?? {}) },
        legal: { ...FALLBACK_BRAND.legal, ...(brand.legal ?? {}) },
        regional: { ...FALLBACK_BRAND.regional, ...(brand.regional ?? {}) },
    };
}

export function BrandProvider({ brand, children }) {
    const value = useMemo(() => withFallback(brand), [brand]);

    return <BrandContext.Provider value={value}>{children}</BrandContext.Provider>;
}

/**
 * Access the resolved brand anywhere in the React tree.
 */
export function useBrand() {
    return useContext(BrandContext);
}

/**
 * Currency formatter bound to the configured regional settings.
 *
 * Prices are stored as plain integers; formatting them in one place keeps
 * receipts, tables and reports consistent after a currency change.
 */
export function useCurrency() {
    const brand = useBrand();
    const { currency } = brand.regional;

    return useCallback(
        (value) => {
            const amount = Number(value ?? 0);
            const decimals = Number(currency.decimals ?? 0);

            const fixed = Math.abs(amount).toFixed(decimals);
            const [whole, fraction] = fixed.split('.');

            const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, currency.thousands_sep ?? '.');

            const body = fraction ? `${grouped}${currency.decimal_sep ?? ','}${fraction}` : grouped;
            const sign = amount < 0 ? '-' : '';

            return currency.position === 'suffix'
                ? `${sign}${body} ${currency.symbol}`
                : `${sign}${currency.symbol}${currency.symbol.length > 1 ? ' ' : ''}${body}`;
        },
        [currency]
    );
}

/**
 * Keep <meta name="theme-color">, the favicon and the document title in sync
 * with the brand whenever the shared props change (e.g. right after saving
 * settings, without a hard reload).
 */
export function useBrandDocumentSync() {
    const brand = usePage().props.brand;
    const resolved = useMemo(() => withFallback(brand), [brand]);

    useEffect(() => {
        document.title = resolved.name;

        const themeColor = document.querySelector('meta[name="theme-color"]');

        if (themeColor) {
            themeColor.setAttribute('content', resolved.colors.theme);
        }

        if (resolved.favicon) {
            document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]').forEach((link) => {
                link.setAttribute('href', resolved.favicon);
            });
        }
    }, [resolved]);
}

export { FALLBACK_BRAND };

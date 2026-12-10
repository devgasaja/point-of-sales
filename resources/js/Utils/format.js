/**
 * Shared formatters.
 *
 * Currency is fixed to Indonesian Rupiah (IDR) app-wide — it is no longer a
 * configurable brand setting, so receipts, reports and tables can never drift
 * apart by accident. Date/number output still follows the regional settings
 * (Settings -> Brand -> Regional); BrandProvider calls `setFormatContext()`
 * whenever that payload changes.
 *
 * Never hardcode "Rp" or `toLocaleString("id-ID")` in pages: use these helpers.
 */

const dateComponentKeys = [
    "weekday",
    "era",
    "year",
    "month",
    "day",
    "hour",
    "minute",
    "second",
    "timeZoneName",
];

/**
 * Currency is fixed app-wide. Do not make this configurable through brand
 * settings again: a POS must render the same amount identically everywhere.
 */
export const CURRENCY = Object.freeze({
    code: "IDR",
    symbol: "Rp",
    position: "prefix",
    decimals: 0,
    thousands_sep: ".",
    decimal_sep: ",",
});

const DEFAULT_CONTEXT = {
    locale: "id",
    timezone: "Asia/Jakarta",
    date_format: "d/m/Y",
};

let activeContext = { ...DEFAULT_CONTEXT };
let numberFormatter = new Intl.NumberFormat(resolveLocale(activeContext.locale));

function resolveLocale(locale) {
    const value = String(locale ?? "").trim();

    if (!value) {
        return "id-ID";
    }

    // Short codes from brand settings ("id", "en") map to a concrete region so
    // Intl picks the expected separators.
    return { id: "id-ID", en: "en-US" }[value] ?? value;
}

/**
 * Format an amount as Rupiah. Kept manual (not Intl's currency style) because
 * `Intl` inserts a non-breaking space and its own grouping, which would break
 * the fixed-width alignment of printed receipts.
 */
export function formatAmount(value) {
    const amount = Number(value ?? 0);
    const negative = amount < 0;
    const [whole, fraction] = Math.abs(amount).toFixed(CURRENCY.decimals).split(".");
    const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, CURRENCY.thousands_sep);
    const body = fraction ? `${grouped}${CURRENCY.decimal_sep}${fraction}` : grouped;

    return `${negative ? "-" : ""}${CURRENCY.symbol} ${body}`;
}

function resolveDateOptions(defaults, options = {}) {
    const next = { ...(options || {}) };
    const hasStyle = "dateStyle" in next || "timeStyle" in next;
    const hasComponent = dateComponentKeys.some((key) => key in next);
    const merged = { ...defaults, ...next };

    if (hasStyle) {
        dateComponentKeys.forEach((key) => delete merged[key]);
    }

    if (hasComponent && !hasStyle) {
        delete merged.dateStyle;
        delete merged.timeStyle;
    }

    return merged;
}

function toDate(value) {
    if (!value) return null;
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Apply regional settings (locale/timezone/date format). Currency is fixed to
 * IDR, so it is not part of the context; unknown keys (e.g. a stale `currency`
 * from an old payload) are dropped instead of being stored.
 */
export function setFormatContext(next = {}) {
    for (const key of Object.keys(DEFAULT_CONTEXT)) {
        if (next[key] !== undefined && next[key] !== null) {
            activeContext[key] = next[key];
        }
    }

    numberFormatter = new Intl.NumberFormat(resolveLocale(activeContext.locale));

    return activeContext;
}

/** Current context (read-only copy) — useful for tests and previews. */
export function getFormatContext() {
    return { ...activeContext };
}

export function formatCurrency(value = 0) {
    return formatAmount(value);
}

export function formatNumber(value = 0, options = {}) {
    if (!options || Object.keys(options).length === 0) {
        return numberFormatter.format(Number(value ?? 0));
    }

    return new Intl.NumberFormat(resolveLocale(activeContext.locale), options).format(
        Number(value ?? 0),
    );
}

export function formatPercentage(value = 0) {
    return formatNumber(value, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    });
}

/**
 * Label berat untuk produk curah (timbang).
 *
 * `units.qty` menyimpan gram sebagai integer, jadi 250 -> "250 g" dan
 * 1500 -> "1,5 kg". Dipakai di keranjang, struk layar, dan ESC/POS supaya
 * kasir dan pelanggan melihat satuan yang masuk akal, bukan "250x".
 *
 * Nilai bukan-angka dikembalikan sebagai string kosong agar pemanggil bisa
 * jatuh ke tampilan qty biasa.
 */
export function formatWeight(grams) {
    const value = Math.round(Number(grams ?? 0));

    if (!Number.isFinite(value) || value <= 0) return "";

    if (value < 1000) return `${value} g`;

    // Maksimal 3 desimal, lalu buang nol di belakang: 1500 -> "1,5", 2000 -> "2".
    const kg = Number((value / 1000).toFixed(3));

    return `${formatNumber(kg, { maximumFractionDigits: 3 })} kg`;
}

/**
 * Qty satu baris untuk ditampilkan/dicetak.
 *
 * Memakai label berat bila item ditandai produk curah, selain itu angka qty
 * apa adanya. `is_weighted` bisa datang dari relasi produk atau flag langsung.
 */
export function formatQtyLabel(item) {
    if (!item) return "";

    const weighted = item.is_weighted ?? item.product?.is_weighted;

    if (weighted) {
        return formatWeight(item.qty) || String(item.qty ?? "");
    }

    return String(item.qty ?? "");
}

export function formatDate(value, options = {}) {
    const date = toDate(value);
    if (!date) return "-";

    return new Intl.DateTimeFormat(
        resolveLocale(activeContext.locale),
        resolveDateOptions(
            {
                day: "2-digit",
                month: "short",
                year: "numeric",
            },
            options,
        ),
    ).format(date);
}

export function formatDateTime(value, options = {}) {
    const date = toDate(value);
    if (!date) return "-";

    return new Intl.DateTimeFormat(
        resolveLocale(activeContext.locale),
        resolveDateOptions(
            {
                dateStyle: "full",
                timeStyle: "short",
            },
            options,
        ),
    ).format(date);
}

export function formatTime(value, options = {}) {
    const date = toDate(value);
    if (!date) return "-";

    return new Intl.DateTimeFormat(
        resolveLocale(activeContext.locale),
        resolveDateOptions(
            {
                hour: "2-digit",
                minute: "2-digit",
            },
            options,
        ),
    ).format(date);
}


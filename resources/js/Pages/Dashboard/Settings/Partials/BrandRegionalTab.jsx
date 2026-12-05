import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Select from "@/Components/UI/Select";
import { IconWorld } from "@tabler/icons-react";

const CURRENCIES = [
    { code: "IDR", symbol: "Rp", decimals: 0, thousands: ".", decimal: "," },
    { code: "USD", symbol: "$", decimals: 2, thousands: ",", decimal: "." },
];

/**
 * Timezones: Indonesia's three official zones plus UTC for reference.
 * Non-Indonesian zones were dropped to keep maintenance surface small.
 */
const TIMEZONES = ["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura", "UTC"];

/** Locales shipped with the app. Keep in sync with `resources/js/i18n`. */
const LOCALES = [
    { code: "id", label: "Bahasa Indonesia" },
    { code: "en", label: "English" },
];

/** Date formats. Labels use a fixed example date (31 Dec 2025). */
const DATE_FORMATS = [
    { value: "d/m/Y", label: "d/m/Y — 31/12/2025" },
    { value: "d-m-Y", label: "d-m-Y — 31-12-2025" },
    { value: "Y-m-d", label: "Y-m-d — 2025-12-31" },
    { value: "d M Y", label: "d M Y — 31 Des 2025" },
];

/**
 * Format a value using the current form state (mirrors useCurrency).
 */
function previewAmount(data, value) {
    const decimals = Number(data.currency_decimals ?? 0);
    const [whole, fraction] = Math.abs(value).toFixed(decimals).split(".");
    const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, data.currency_thousands_sep || ".");
    const body = fraction ? `${grouped}${data.currency_decimal_sep || ","}${fraction}` : grouped;
    const symbol = data.currency_symbol || "";

    return data.currency_position === "suffix"
        ? `${body} ${symbol}`
        : `${symbol}${symbol.length > 1 ? " " : ""}${body}`;
}


/**
 * Regional tab: currency, language, timezone and date format.
 *
 * Includes a live preview so the admin can verify formatting before saving.
 */
export default function BrandRegionalTab({ data, setData, errors }) {
    const applyCurrency = (code) => {
        const preset = CURRENCIES.find((c) => c.code === code);

        if (!preset) {
            setData("currency_code", code);

            return;
        }

        setData((current) => ({
            ...current,
            currency_code: preset.code,
            currency_symbol: preset.symbol,
            currency_decimals: preset.decimals,
            currency_thousands_sep: preset.thousands,
            currency_decimal_sep: preset.decimal,
        }));
    };

    return (
        <div className="space-y-6">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                <IconWorld size={18} />
                Regional
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Mata uang" hint="Memilih mata uang akan mengisi format di bawah.">
                    <Select value={data.currency_code || "IDR"} onChange={(e) => applyCurrency(e.target.value)}>
                        {CURRENCIES.map((c) => (
                            <option key={c.code} value={c.code}>
                                {c.code} — {c.symbol}
                            </option>
                        ))}
                    </Select>
                </Field>

                <Field label="Simbol mata uang" error={errors.currency_symbol}>
                    <Input
                        value={data.currency_symbol || ""}
                        onChange={(e) => setData("currency_symbol", e.target.value)}
                        maxLength={8}
                    />
                </Field>

                <Field label="Posisi simbol">
                    <Select
                        value={data.currency_position || "prefix"}
                        onChange={(e) => setData("currency_position", e.target.value)}
                    >
                        <option value="prefix">Di depan (Rp 10.000)</option>
                        <option value="suffix">Di belakang (10.000 Rp)</option>
                    </Select>
                </Field>

                <Field label="Jumlah desimal">
                    <Select
                        value={String(data.currency_decimals ?? "0")}
                        onChange={(e) => setData("currency_decimals", Number(e.target.value))}
                    >
                        <option value="0">0 (1.000)</option>
                        <option value="1">1 (1.000,0)</option>
                        <option value="2">2 (1.000,00)</option>
                        <option value="3">3 (1.000,000)</option>
                    </Select>
                </Field>

                <Field label="Pemisah ribuan">
                    <Input
                        value={data.currency_thousands_sep ?? ""}
                        onChange={(e) => setData("currency_thousands_sep", e.target.value)}
                        maxLength={3}
                    />
                </Field>

                <Field label="Pemisah desimal">
                    <Input
                        value={data.currency_decimal_sep ?? ""}
                        onChange={(e) => setData("currency_decimal_sep", e.target.value)}
                        maxLength={3}
                    />
                </Field>

                <Field label="Bahasa default">
                    <Select value={data.locale || "id"} onChange={(e) => setData("locale", e.target.value)}>
                        {LOCALES.map((l) => (
                            <option key={l.code} value={l.code}>
                                {l.label}
                            </option>
                        ))}
                    </Select>
                </Field>

                <Field label="Zona waktu" error={errors.timezone}>
                    <Select
                        value={data.timezone || "Asia/Jakarta"}
                        onChange={(e) => setData("timezone", e.target.value)}
                    >
                        {TIMEZONES.map((tz) => (
                            <option key={tz} value={tz}>
                                {tz}
                            </option>
                        ))}
                    </Select>
                </Field>

                <Field
                    label="Format tanggal"
                    hint="Contoh: d/m/Y menghasilkan 31/12/2025."
                    error={errors.date_format}
                >
                    <Select
                        value={data.date_format || "d/m/Y"}
                        onChange={(e) => setData("date_format", e.target.value)}
                    >
                        {DATE_FORMATS.map((f) => (
                            <option key={f.value} value={f.value}>
                                {f.label}
                            </option>
                        ))}
                    </Select>
                </Field>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/40">
                <p className="mb-1 text-xs font-medium text-slate-500 dark:text-slate-400">Pratinjau format</p>
                <p className="text-lg font-semibold text-slate-900 dark:text-white">{previewAmount(data, 1234567)}</p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{previewAmount(data, 50000)}</p>
            </div>
        </div>
    );
}

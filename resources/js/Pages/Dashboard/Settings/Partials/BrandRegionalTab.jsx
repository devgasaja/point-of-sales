import Field from "@/Components/UI/Field";
import Select from "@/Components/UI/Select";
import { formatCurrency } from "@/Utils/format";
import { IconWorld } from "@tabler/icons-react";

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
    { value: "d/m/Y", label: "d/m/Y - 31/12/2025" },
    { value: "d-m-Y", label: "d-m-Y - 31-12-2025" },
    { value: "Y-m-d", label: "Y-m-d - 2025-12-31" },
    { value: "d M Y", label: "d M Y - 31 Des 2025" },
];

/**
 * Regional tab: language, timezone and date format.
 *
 * Currency is intentionally fixed to Indonesian Rupiah app-wide, so it is
 * shown as read-only context instead of a configurable field.
 */
export default function BrandRegionalTab({ data, setData, errors }) {
    return (
        <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                <IconWorld size={18} />
                Regional
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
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

                <Field label="Mata uang" hint="Rupiah (IDR) berlaku untuk seluruh aplikasi.">
                    <div className="flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-800/40">
                        <span className="font-medium text-slate-700 dark:text-slate-200">IDR</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                            contoh: {formatCurrency(1234567)}
                        </span>
                    </div>
                </Field>
            </div>
        </div>
    );
}

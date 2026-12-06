import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Textarea from "@/Components/UI/Textarea";
import Checkbox from "@/Components/UI/Checkbox";
import { IconMessage2, IconReceipt2 } from "@tabler/icons-react";

/**
 * Copy tab: receipt footer, copyright, login greeting and demo-account flag.
 */
export default function BrandCopyTab({ data, setData, errors }) {
    return (
        <div className="space-y-4">
            <section className="space-y-4">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                    <IconReceipt2 size={18} />
                    Teks Struk
                </h3>

                <Field
                    label="Footer struk"
                    hint="Pesan penutup pada struk pelanggan."
                    error={errors.receipt_footer}
                >
                    <Input
                        value={data.receipt_footer || ""}
                        onChange={(e) => setData("receipt_footer", e.target.value)}
                        maxLength={255}
                    />
                </Field>

                <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
                    <Checkbox
                        checked={Boolean(Number(data.receipt_show_logo))}
                        onChange={(e) => setData("receipt_show_logo", e.target.checked ? 1 : 0)}
                        className="mt-0.5"
                    />
                    <span>
                        <span className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                            Tampilkan logo di struk
                        </span>
                        <span className="block text-xs text-slate-500 dark:text-slate-400">
                            Matikan untuk struk teks saja (mis. printer thermal monokrom).
                        </span>
                    </span>
                </label>
            </section>

            <section className="space-y-4 border-t border-slate-100 pt-6 dark:border-slate-800">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                    <IconMessage2 size={18} />
                    Teks Aplikasi
                </h3>

                <Field
                    label="Teks copyright footer"
                    hint="Dukungan placeholder: {year} dan {name}. Kosongkan untuk teks otomatis."
                    error={errors.copyright_text}
                >
                    <Input
                        value={data.copyright_text || ""}
                        onChange={(e) => setData("copyright_text", e.target.value)}
                        placeholder="© {year} {name}"
                        maxLength={255}
                    />
                </Field>

                <Field
                    label="Sambutan halaman login"
                    hint="Kalimat pembuka di atas form login (opsional)."
                    error={errors.login_welcome}
                >
                    <Textarea
                        rows={2}
                        value={data.login_welcome || ""}
                        onChange={(e) => setData("login_welcome", e.target.value)}
                        maxLength={255}
                    />
                </Field>

                <label className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-900/50 dark:bg-amber-950/30">
                    <Checkbox
                        checked={Boolean(Number(data.show_demo_accounts))}
                        onChange={(e) => setData("show_demo_accounts", e.target.checked ? 1 : 0)}
                        className="mt-0.5"
                    />
                    <span>
                        <span className="block text-sm font-medium text-amber-900 dark:text-amber-200">
                            Tampilkan akun demo di halaman login
                        </span>
                        <span className="block text-xs text-amber-700 dark:text-amber-300">
                            Hanya untuk instalasi demo/pelatihan. Biarkan mati di produksi agar kredensial
                            tidak dipublikasikan.
                        </span>
                    </span>
                </label>
            </section>
        </div>
    );
}

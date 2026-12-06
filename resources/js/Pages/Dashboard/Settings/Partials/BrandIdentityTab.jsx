import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import { IconBuildingStore } from "@tabler/icons-react";

/**
 * Identity tab: application name, tagline and store information.
 *
 * `app_name` controls the browser title, PWA name and document title suffix,
 * while `store_name` is what appears on receipts and reports.
 */
export default function BrandIdentityTab({ data, setData, errors }) {
    return (
        <div className="space-y-4">
            <section className="space-y-4">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                    <IconBuildingStore size={18} />
                    Identitas Aplikasi
                </h3>

                <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                        label="Nama aplikasi"
                        hint="Muncul di judul tab browser, PWA, dan footer."
                        error={errors.app_name}
                    >
                        <Input
                            value={data.app_name || ""}
                            onChange={(e) => setData("app_name", e.target.value)}
                            placeholder="RitelSuma"
                            maxLength={60}
                        />
                    </Field>

                    <Field label="Tagline" hint="Deskripsi singkat untuk meta & halaman publik." error={errors.tagline}>
                        <Input
                            value={data.tagline || ""}
                            onChange={(e) => setData("tagline", e.target.value)}
                            placeholder="Sistem Kasir untuk UMKM"
                            maxLength={120}
                        />
                    </Field>
                </div>
            </section>

            <section className="space-y-4 border-t border-slate-100 pt-6 dark:border-slate-800">
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Informasi Toko</h3>

                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Nama toko (struk & laporan)" error={errors.store_name}>
                        <Input
                            value={data.store_name || ""}
                            onChange={(e) => setData("store_name", e.target.value)}
                            maxLength={255}
                        />
                    </Field>

                    <Field label="Kota/Kabupaten" error={errors.store_city}>
                        <Input
                            value={data.store_city || ""}
                            onChange={(e) => setData("store_city", e.target.value)}
                            maxLength={255}
                        />
                    </Field>

                    <Field label="Telepon" error={errors.store_phone}>
                        <Input
                            value={data.store_phone || ""}
                            onChange={(e) => setData("store_phone", e.target.value)}
                            maxLength={50}
                        />
                    </Field>

                    <Field label="Email" error={errors.store_email}>
                        <Input
                            type="email"
                            value={data.store_email || ""}
                            onChange={(e) => setData("store_email", e.target.value)}
                            maxLength={255}
                        />
                    </Field>

                    <Field label="Website" error={errors.store_website}>
                        <Input
                            value={data.store_website || ""}
                            onChange={(e) => setData("store_website", e.target.value)}
                            maxLength={255}
                        />
                    </Field>

                    <Field label="NPWP" error={errors.store_npwp}>
                        <Input
                            value={data.store_npwp || ""}
                            onChange={(e) => setData("store_npwp", e.target.value)}
                            maxLength={20}
                        />
                    </Field>

                    <Field label="NIB" error={errors.store_nib}>
                        <Input
                            value={data.store_nib || ""}
                            onChange={(e) => setData("store_nib", e.target.value)}
                            maxLength={30}
                        />
                    </Field>

                    <Field label="Tarif PPN default (%)" error={errors.tax_default_rate}>
                        <Input
                            type="number"
                            step="0.01"
                            min="0"
                            max="100"
                            value={data.tax_default_rate || ""}
                            onChange={(e) => setData("tax_default_rate", e.target.value)}
                        />
                    </Field>
                </div>

                <Field label="Alamat toko" error={errors.store_address}>
                    <Input
                        value={data.store_address || ""}
                        onChange={(e) => setData("store_address", e.target.value)}
                        maxLength={500}
                    />
                </Field>
            </section>
        </div>
    );
}

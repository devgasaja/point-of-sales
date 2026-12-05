import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import { IconScale, IconHeadset } from "@tabler/icons-react";

/**
 * Legal & support tab: company identity, policy links and contact channels.
 *
 * Surfacing these from settings means a delivered build never ships with the
 * original vendor's legal or support details.
 */
export default function BrandLegalTab({ data, setData, errors }) {
    return (
        <div className="space-y-6">
            <section className="space-y-4">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                    <IconScale size={18} />
                    Legal
                </h3>

                <Field
                    label="Nama badan usaha"
                    hint="Dipakai pada dokumen, invoice dan metadata organisasi."
                    error={errors.legal_company_name}
                >
                    <Input
                        value={data.legal_company_name || ""}
                        onChange={(e) => setData("legal_company_name", e.target.value)}
                        placeholder="PT Contoh Sejahtera"
                        maxLength={255}
                    />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                        label="URL Syarat & Ketentuan"
                        hint="Kosongkan untuk menyembunyikan tautan."
                        error={errors.legal_terms_url}
                    >
                        <Input
                            value={data.legal_terms_url || ""}
                            onChange={(e) => setData("legal_terms_url", e.target.value)}
                            placeholder="https://contoh.id/syarat"
                            maxLength={255}
                        />
                    </Field>

                    <Field
                        label="URL Kebijakan Privasi"
                        hint="Kosongkan untuk menyembunyikan tautan."
                        error={errors.legal_privacy_url}
                    >
                        <Input
                            value={data.legal_privacy_url || ""}
                            onChange={(e) => setData("legal_privacy_url", e.target.value)}
                            placeholder="https://contoh.id/privasi"
                            maxLength={255}
                        />
                    </Field>
                </div>
            </section>

            <section className="space-y-4 border-t border-slate-100 pt-6 dark:border-slate-800">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                    <IconHeadset size={18} />
                    Bantuan Pelanggan
                </h3>

                <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                        label="Nomor WhatsApp bantuan"
                        hint="Format internasional, contoh 628123456789."
                        error={errors.support_whatsapp}
                    >
                        <Input
                            value={data.support_whatsapp || ""}
                            onChange={(e) => setData("support_whatsapp", e.target.value)}
                            placeholder="628123456789"
                            maxLength={30}
                        />
                    </Field>

                    <Field label="Email bantuan" error={errors.support_email}>
                        <Input
                            type="email"
                            value={data.support_email || ""}
                            onChange={(e) => setData("support_email", e.target.value)}
                            placeholder="bantuan@contoh.id"
                            maxLength={255}
                        />
                    </Field>
                </div>
            </section>
        </div>
    );
}

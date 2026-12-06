import DashboardLayout from '@/Layouts/DashboardLayout';
import { Head, useForm, router } from '@inertiajs/react';
import { useState } from 'react';
import Card from '@/Components/UI/Card';
import FormActions from '@/Components/UI/FormActions';
import Button from '@/Components/UI/Button';
import PageHeader from '@/Components/UI/PageHeader';
import ConfirmDialog from '@/Components/UI/ConfirmDialog';
import toast from 'react-hot-toast';
import {
    IconDeviceFloppy,
    IconBuildingStore,
    IconPalette,
    IconMessage2,
    IconWorld,
    IconScale,
    IconInfoCircle,
} from '@tabler/icons-react';
import BrandIdentityTab from './Partials/BrandIdentityTab';
import BrandAppearanceTab from './Partials/BrandAppearanceTab';
import BrandCopyTab from './Partials/BrandCopyTab';
import BrandRegionalTab from './Partials/BrandRegionalTab';
import BrandLegalTab from './Partials/BrandLegalTab';

const TABS = [
    { key: 'identity', label: 'Identitas', icon: IconBuildingStore },
    { key: 'appearance', label: 'Tampilan', icon: IconPalette },
    { key: 'copy', label: 'Teks', icon: IconMessage2 },
    { key: 'regional', label: 'Regional', icon: IconWorld },
    { key: 'legal', label: 'Legal & Bantuan', icon: IconScale },
];

/**
 * White-label settings page.
 *
 * Everything a deployment needs to rebrand itself lives here: colours,
 * logos, fonts, copy and legal links. Saving writes global
 * settings, so guest pages and the dashboard update together.
 */
export default function Store({ settings = {}, brand = null, fontOptions = {}, presets = {} }) {
    const [tab, setTab] = useState('identity');
    const [confirmReset, setConfirmReset] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        // Store profile
        store_name: settings.store_name || '',
        store_logo: null,
        store_address: settings.store_address || '',
        store_phone: settings.store_phone || '',
        store_email: settings.store_email || '',
        store_website: settings.store_website || '',
        store_city: settings.store_city || '',
        store_npwp: settings.store_npwp || '',
        store_nib: settings.store_nib || '',
        tax_default_rate: settings.tax_default_rate || '11.00',

        // Branding
        app_name: settings.app_name || '',
        tagline: settings.tagline || '',
        logo_dark: null,
        logo_mono: null,
        favicon: null,
        primary_color: settings.primary_color || '#4f46e5',
        accent_color: settings.accent_color || '#06b6d4',
        on_primary_color: settings.on_primary_color || '',
        theme_color: settings.theme_color || '',
        heading_font: settings.heading_font || 'Inter',
        body_font: settings.body_font || 'Inter',
        font_scale: settings.font_scale || 'normal',
        receipt_font: settings.receipt_font || 'JetBrains Mono',

        // Copy
        receipt_footer: settings.receipt_footer || '',
        receipt_show_logo: Number(settings.receipt_show_logo ?? 1),
        copyright_text: settings.copyright_text || '',
        login_welcome: settings.login_welcome || '',
        show_demo_accounts: Number(settings.show_demo_accounts ?? 0),

        // Regional
        locale: settings.locale || 'id',
        timezone: settings.timezone || 'Asia/Jakarta',

        // Legal & support
        legal_company_name: settings.legal_company_name || '',
        legal_terms_url: settings.legal_terms_url || '',
        legal_privacy_url: settings.legal_privacy_url || '',
        support_whatsapp: settings.support_whatsapp || '',
        support_email: settings.support_email || '',

        // Removal flags
        remove_store_logo: false,
        remove_logo_dark: false,
        remove_logo_mono: false,
        remove_favicon: false,
    });

    const submit = (e) => {
        e.preventDefault();

        post(route('settings.store.update'), {
            preserveScroll: true,
            forceFormData: true,
            onSuccess: () => {
                toast.success('Pengaturan brand disimpan');
                reset('store_logo', 'logo_dark', 'logo_mono', 'favicon');
            },
            onError: () => toast.error('Gagal menyimpan pengaturan brand'),
        });
    };

    const hasErrors = Object.keys(errors).length > 0;

    return (
        <>
            <Head title="Pengaturan Toko" />

            <div className="space-y-4">
                <PageHeader
                    title="Pengaturan Toko & Brand"
                    description="Ubah identitas, warna, logo, teks, dan mata uang aplikasi. Semua perubahan langsung berlaku tanpa mengedit file."
                />

                <Card>
                    <form onSubmit={submit}>
                        <div className="flex gap-1 overflow-x-auto border-b border-slate-200 px-4 pt-4 dark:border-slate-800">
                            {TABS.map(({ key, label, icon: Icon }) => (
                                <Button
                                    key={key}
                                    type="button"
                                    variant="ghost"
                                    onClick={() => setTab(key)}
                                    aria-current={tab === key ? 'page' : undefined}
                                    className={`h-auto shrink-0 gap-1.5 rounded-t-lg rounded-b-none border-b-2 px-3.5 py-2.5 ${
                                        tab === key
                                            ? 'border-primary-600 text-primary-600 hover:bg-transparent dark:text-primary-400 dark:hover:bg-transparent'
                                            : 'border-transparent'
                                    }`}
                                >
                                    <Icon size={16} />
                                    {label}
                                </Button>
                            ))}
                        </div>

                        <div className="p-6">
                            {hasErrors && (
                                <div className="mb-5 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                                    <IconInfoCircle size={18} className="mt-0.5 shrink-0" />
                                    <span>
                                        Ada isian yang belum valid. Periksa kembali kolom yang
                                        ditandai.
                                    </span>
                                </div>
                            )}

                            {tab === 'identity' && (
                                <BrandIdentityTab data={data} setData={setData} errors={errors} />
                            )}
                            {tab === 'appearance' && (
                                <BrandAppearanceTab
                                    data={data}
                                    setData={setData}
                                    errors={errors}
                                    presets={presets}
                                    fontOptions={fontOptions}
                                    brand={brand}
                                />
                            )}
                            {tab === 'copy' && (
                                <BrandCopyTab data={data} setData={setData} errors={errors} />
                            )}
                            {tab === 'regional' && (
                                <BrandRegionalTab data={data} setData={setData} errors={errors} />
                            )}
                            {tab === 'legal' && (
                                <BrandLegalTab data={data} setData={setData} errors={errors} />
                            )}
                        </div>

                        <FormActions align="between">
                            <Button
                                type="button"
                                variant="secondary"
                                onClick={() => setConfirmReset(true)}
                            >
                                Batalkan perubahan
                            </Button>

                            <Button type="submit" disabled={processing} loading={processing}>
                                <IconDeviceFloppy size={18} />
                                {processing ? 'Menyimpan...' : 'Simpan Pengaturan'}
                            </Button>
                        </FormActions>
                    </form>
                </Card>
            </div>

            <ConfirmDialog
                open={confirmReset}
                onClose={() => setConfirmReset(false)}
                onConfirm={() => {
                    setConfirmReset(false);
                    router.reload();
                }}
                title="Batalkan perubahan?"
                description="Perubahan yang belum disimpan akan hilang dan data dimuat ulang dari server."
                confirmLabel="Ya, muat ulang"
                cancelLabel="Tetap di sini"
                variant="danger"
            />
        </>
    );
}

Store.layout = (page) => <DashboardLayout children={page} />;

import DashboardLayout from '@/Layouts/DashboardLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import Card from '@/Components/UI/Card';
import FormActions from '@/Components/UI/FormActions';
import Button from '@/Components/UI/Button';
import Field from '@/Components/UI/Field';
import Input from '@/Components/UI/Input';
import Textarea from '@/Components/UI/Textarea';
import PageHeader from '@/Components/UI/PageHeader';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { IconDeviceFloppy, IconArrowLeft } from '@tabler/icons-react';

export default function Create() {
    const { t } = useTranslation();
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        phone: '',
        email: '',
        address: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('suppliers.store'), {
            onSuccess: () => toast.success('Supplier berhasil ditambahkan'),
            onError: () => toast.error('Gagal menyimpan supplier'),
        });
    };

    return (
        <>
            <Head title="Tambah Supplier" />

            <Link
                href={route('suppliers.index')}
                className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600 mb-3"
            >
                <IconArrowLeft size={16} />
                Kembali ke Supplier
            </Link>
            <PageHeader
                title="Tambah Supplier Baru"
                description="Data pemasok dipakai saat mencatat pembelian dan hutang."
            />

            <form onSubmit={submit}>
                <div className="max-w-2xl">
                    <Card>
                        <div className="space-y-4">
                            <Field
                                label="Nama Supplier"
                                error={errors.name}
                                hint="Nama seperti yang tercetak di dokumen pemasok."
                            >
                                <Input
                                    type="text"
                                    placeholder="Contoh: PT Sumber Makmur"
                                    onChange={(e) => setData('name', e.target.value)}
                                    value={data.name}
                                    autoFocus
                                    required
                                />
                            </Field>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <Field label="No. Telepon" error={errors.phone}>
                                    <Input
                                        type="tel"
                                        inputMode="tel"
                                        placeholder="08xx xxxx xxxx"
                                        onChange={(e) => setData('phone', e.target.value)}
                                        value={data.phone}
                                    />
                                </Field>
                                <Field label="Email" error={errors.email}>
                                    <Input
                                        type="email"
                                        inputMode="email"
                                        placeholder="nama@perusahaan.com"
                                        onChange={(e) => setData('email', e.target.value)}
                                        value={data.email}
                                    />
                                </Field>
                            </div>

                            <Field
                                label="Alamat (opsional)"
                                error={errors.address}
                                hint="Alamat penagihan atau gudang pemasok."
                            >
                                <Textarea
                                    placeholder="Jalan, nomor, kota"
                                    onChange={(e) => setData('address', e.target.value)}
                                    value={data.address}
                                    rows={3}
                                />
                            </Field>
                        </div>

                        <FormActions className="mt-6">
                            <Button as={Link} href={route('suppliers.index')}>
                                {t('common.buttons.cancel')}
                            </Button>
                            <Button type="submit" disabled={processing} loading={processing}>
                                <IconDeviceFloppy size={18} />
                                {processing ? t('common.buttons.saving') : t('common.buttons.save')}
                            </Button>
                        </FormActions>
                    </Card>
                </div>
            </form>
        </>
    );
}

Create.layout = (page) => <DashboardLayout children={page} />;

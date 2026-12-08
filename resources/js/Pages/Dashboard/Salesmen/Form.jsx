import { Head, Link, useForm } from '@inertiajs/react';
import Card from '@/Components/UI/Card';
import FormActions from '@/Components/UI/FormActions';
import Button from '@/Components/UI/Button';
import Checkbox from '@/Components/UI/Checkbox';
import Field from '@/Components/UI/Field';
import Input from '@/Components/UI/Input';
import Select from '@/Components/UI/Select';
import Textarea from '@/Components/UI/Textarea';
import PageHeader from '@/Components/UI/PageHeader';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { IconDeviceFloppy, IconArrowLeft } from '@tabler/icons-react';

/**
 * Form bersama untuk Create & Edit salesman.
 * `salesman` null = mode tambah.
 */
export default function SalesmanForm({ salesman = null, outlets = [], users = [] }) {
    const { t } = useTranslation();
    const isEdit = Boolean(salesman);

    const { data, setData, post, put, processing, errors } = useForm({
        code: salesman?.code ?? '',
        name: salesman?.name ?? '',
        phone: salesman?.phone ?? '',
        email: salesman?.email ?? '',
        user_id: salesman?.user_id ?? '',
        outlet_id: salesman?.outlet_id ?? '',
        commission_percent: salesman?.commission_percent ?? 0,
        is_active: salesman?.is_active ?? true,
        notes: salesman?.notes ?? '',
    });

    const submit = (e) => {
        e.preventDefault();

        const options = {
            onSuccess: () => toast.success(isEdit ? 'Salesman diperbarui' : 'Salesman ditambahkan'),
            onError: () => toast.error('Gagal menyimpan salesman'),
        };

        if (isEdit) {
            put(route('salesmen.update', salesman.id), options);
        } else {
            post(route('salesmen.store'), options);
        }
    };

    return (
        <>
            <Head title={isEdit ? 'Ubah Salesman' : 'Tambah Salesman'} />

            <Link
                href={route('salesmen.index')}
                className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600"
            >
                <IconArrowLeft size={16} />
                Kembali ke Salesman
            </Link>

            <PageHeader
                title={isEdit ? `Ubah ${salesman.name}` : 'Tambah Salesman Baru'}
                description="Salesman memudahkan pencatatan penjualan per orang beserta komisinya."
            />

            <form onSubmit={submit}>
                <div className="max-w-2xl">
                    <Card>
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <Field label="Kode Salesman" error={errors.code} hint="Unik, misal SLM-001.">
                                    <Input
                                        type="text"
                                        placeholder="SLM-001"
                                        onChange={(e) => setData('code', e.target.value)}
                                        value={data.code}
                                        autoFocus
                                        required
                                    />
                                </Field>
                                <Field label="Nama Salesman" error={errors.name}>
                                    <Input
                                        type="text"
                                        placeholder="Nama lengkap"
                                        onChange={(e) => setData('name', e.target.value)}
                                        value={data.name}
                                        required
                                    />
                                </Field>
                            </div>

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
                                        placeholder="nama@email.com"
                                        onChange={(e) => setData('email', e.target.value)}
                                        value={data.email}
                                    />
                                </Field>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <Field
                                    label="Komisi (%)"
                                    error={errors.commission_percent}
                                    hint="Persentase dari grand total transaksi."
                                >
                                    <Input
                                        type="number"
                                        inputMode="decimal"
                                        min="0"
                                        max="100"
                                        step="0.01"
                                        onChange={(e) => setData('commission_percent', e.target.value)}
                                        value={data.commission_percent}
                                        required
                                    />
                                </Field>
                                <Field label="Outlet" error={errors.outlet_id} hint="Kosongkan untuk semua outlet.">
                                    <Select
                                        value={data.outlet_id ?? ''}
                                        onChange={(e) => setData('outlet_id', e.target.value)}
                                        invalid={Boolean(errors.outlet_id)}
                                    >
                                        <option value="">Semua outlet</option>
                                        {outlets.map((outlet) => (
                                            <option key={outlet.id} value={outlet.id}>
                                                {outlet.name}
                                            </option>
                                        ))}
                                    </Select>
                                </Field>
                            </div>

                            <Field
                                label="Akun Pengguna (opsional)"
                                error={errors.user_id}
                                hint="Hubungkan bila salesman juga login ke aplikasi."
                            >
                                <Select
                                    value={data.user_id ?? ''}
                                    onChange={(e) => setData('user_id', e.target.value)}
                                    invalid={Boolean(errors.user_id)}
                                >
                                    <option value="">Tanpa akun login</option>
                                    {users.map((user) => (
                                        <option key={user.id} value={user.id}>
                                            {user.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>

                            <Field label="Catatan (opsional)" error={errors.notes}>
                                <Textarea
                                    placeholder="Wilayah kerja, catatan internal, dll."
                                    onChange={(e) => setData('notes', e.target.value)}
                                    value={data.notes}
                                    rows={3}
                                />
                            </Field>

                            <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                                <Checkbox
                                    checked={Boolean(data.is_active)}
                                    onChange={(e) => setData('is_active', e.target.checked)}
                                />
                                Salesman aktif (muncul di pilihan kasir)
                            </label>
                        </div>

                        <FormActions className="mt-6">
                            <Button as={Link} href={route('salesmen.index')}>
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

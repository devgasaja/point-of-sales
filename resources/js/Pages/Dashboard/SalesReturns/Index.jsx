import { useEffect, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import Pagination from '@/Components/App/Pagination';
import Card from '@/Components/UI/Card';
import Button from '@/Components/UI/Button';
import Field from '@/Components/UI/Field';
import Input from '@/Components/UI/Input';
import DateInput from '@/Components/UI/DateInput';
import PageHeader from '@/Components/UI/PageHeader';
import Table from '@/Components/UI/Table';
import Select from '@/Components/UI/Select';
import Badge from '@/Components/UI/Badge';
import { formatCurrency, formatDate } from '@/Utils/format';
import { salesReturnStatus, salesReturnType } from '@/Utils/status';
import { IconFileCertificate, IconSearch, IconX } from '@tabler/icons-react';

const defaultFilters = {
    code: '',
    invoice: '',
    date_from: '',
    date_to: '',
    return_type: '',
};

const toForm = (filters) => ({
    code: filters.code || '',
    invoice: filters.invoice || '',
    date_from: filters.date_from || '',
    date_to: filters.date_to || '',
    return_type: filters.return_type || '',
});

export default function Index({ salesReturns, filters }) {
    const [form, setForm] = useState(toForm({ ...defaultFilters, ...filters }));

    useEffect(() => {
        setForm(toForm({ ...defaultFilters, ...filters }));
    }, [filters]);

    const hasActiveFilters = Object.values(form).some(Boolean);

    const submit = (event) => {
        event.preventDefault();
        router.get(route('sales-returns.index'), form, {
            preserveScroll: true,
            preserveState: true,
        });
    };

    const reset = () => {
        setForm(defaultFilters);
        router.get(
            route('sales-returns.index'),
            {},
            { preserveScroll: true, preserveState: true },
        );
    };

    const rows = salesReturns.data || [];

    return (
        <>
            <Head title="Retur Penjualan" />

            <PageHeader
                title="Retur Penjualan"
                description="Histori retur penjualan berdasarkan transaksi asal."
            />

            <Card bodyClassName="!p-0" className="mb-4">
                <form
                    onSubmit={submit}
                    className="grid grid-cols-1 items-end gap-3 px-4 py-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-7"
                >
                    <Field label="Kode Retur">
                        <Input
                            type="text"
                            value={form.code}
                            onChange={(event) =>
                                setForm((prev) => ({
                                    ...prev,
                                    code: event.target.value,
                                }))
                            }
                            placeholder="Kode retur"
                        />
                    </Field>
                    <Field label="Invoice">
                        <Input
                            type="text"
                            value={form.invoice}
                            onChange={(event) =>
                                setForm((prev) => ({
                                    ...prev,
                                    invoice: event.target.value,
                                }))
                            }
                            placeholder="Invoice transaksi"
                        />
                    </Field>
                    <Field label="Dari Tanggal">
                        <DateInput
                            value={form.date_from}
                            onChange={(event) =>
                                setForm((prev) => ({
                                    ...prev,
                                    date_from: event.target.value,
                                }))
                            }
                        />
                    </Field>
                    <Field label="Sampai Tanggal">
                        <DateInput
                            value={form.date_to}
                            onChange={(event) =>
                                setForm((prev) => ({
                                    ...prev,
                                    date_to: event.target.value,
                                }))
                            }
                        />
                    </Field>
                    <Field label="Metode Retur">
                        <Select
                            value={form.return_type}
                            onChange={(event) =>
                                setForm((prev) => ({
                                    ...prev,
                                    return_type: event.target.value,
                                }))
                            }
                        >
                            <option value="">Semua metode</option>
                            <option value="refund_cash">Refund Tunai</option>
                            <option value="store_credit">Saldo Toko</option>
                        </Select>
                    </Field>
                    <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-2">
                        <Button type="submit" className="flex-1">
                            <IconSearch size={18} />
                            <span>Cari</span>
                        </Button>
                        {hasActiveFilters && (
                            <Button type="button" variant="secondary" onClick={reset}>
                                <IconX size={18} />
                                <span>Reset</span>
                            </Button>
                        )}
                    </div>
                </form>
            </Card>

            <Table.Card title="Daftar Retur">
                <Table>
                    <Table.Thead>
                        <Table.Tr>
                            <Table.Th>Kode</Table.Th>
                            <Table.Th>Invoice</Table.Th>
                            <Table.Th>Tanggal</Table.Th>
                            <Table.Th>Pelanggan</Table.Th>
                            <Table.Th>Metode</Table.Th>
                            <Table.Th className="text-right">Nominal</Table.Th>
                            <Table.Th className="text-center">Status</Table.Th>
                            <Table.Th className="text-center">Aksi</Table.Th>
                        </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                        {rows.length > 0 ? (
                            rows.map((item) => (
                                <Table.Tr key={item.id}>
                                    <Table.Td className="font-medium text-slate-900 dark:text-white">
                                        {item.code}
                                    </Table.Td>
                                    <Table.Td>{item.transaction?.invoice || '-'}</Table.Td>
                                    <Table.Td>
                                        {formatDate(item.created_at, {
                                            dateStyle: 'medium',
                                        })}
                                    </Table.Td>
                                    <Table.Td>{item.customer?.name || 'Umum'}</Table.Td>
                                    <Table.Td>
                                        <Badge tone={salesReturnType[item.return_type]?.tone}>
                                            {salesReturnType[item.return_type]?.label ??
                                                item.return_type}
                                        </Badge>
                                    </Table.Td>
                                    <Table.Td className="text-right font-medium text-slate-900 dark:text-white">
                                        {formatCurrency(item.total_return_amount)}
                                    </Table.Td>
                                    <Table.Td className="text-center">
                                        <Badge tone={salesReturnStatus[item.status]?.tone}>
                                            {salesReturnStatus[item.status]?.label ??
                                                item.status}
                                        </Badge>
                                    </Table.Td>
                                    <Table.Td className="text-center">
                                        <Link
                                            href={route('sales-returns.show', item.id)}
                                            className="inline-flex rounded-lg bg-primary-50 px-3 py-2 text-xs font-semibold text-primary-700 hover:bg-primary-100 dark:bg-primary-950/40 dark:text-primary-300"
                                        >
                                            Lihat
                                        </Link>
                                    </Table.Td>
                                </Table.Tr>
                            ))
                        ) : (
                            <Table.Empty
                                colSpan={8}
                                message={
                                    hasActiveFilters
                                        ? 'Tidak ada retur penjualan sesuai filter.'
                                        : 'Retur penjualan akan muncul di sini.'
                                }
                            >
                                <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                                    <IconFileCertificate
                                        size={32}
                                        className="text-slate-400"
                                        strokeWidth={1.5}
                                    />
                                </div>
                                <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200">
                                    {hasActiveFilters
                                        ? 'Tidak Ada Hasil'
                                        : 'Belum Ada Retur Penjualan'}
                                </h3>
                            </Table.Empty>
                        )}
                    </Table.Tbody>
                </Table>
            </Table.Card>

            {salesReturns.links?.length > 3 && <Pagination links={salesReturns.links} />}
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;

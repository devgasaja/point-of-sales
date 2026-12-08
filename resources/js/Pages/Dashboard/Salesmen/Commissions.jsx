import { useEffect, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import Card from '@/Components/UI/Card';
import Button from '@/Components/UI/Button';
import PageHeader from '@/Components/UI/PageHeader';
import Table from '@/Components/UI/Table';
import EmptyState from '@/Components/UI/EmptyState';
import Pagination from '@/Components/App/Pagination';
import { IconCheck, IconCash, IconDatabaseOff, IconArrowLeft } from '@tabler/icons-react';
import toast from 'react-hot-toast';
import { useAuthorization } from '@/Utils/authorization';

const STATUS_LABEL = {
    pending: 'Menunggu',
    approved: 'Disetujui',
    paid: 'Dibayar',
    cancelled: 'Dibatalkan',
};

const STATUS_CLASS = {
    pending: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
    approved: 'bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300',
    paid: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
    cancelled: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
};

const rupiah = (value) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(
        Number(value ?? 0),
    );

export default function SalesmenCommissions({ commissions, salesmen = [], filters = {}, totals = {} }) {
    const { flash } = usePage().props;
    const { can } = useAuthorization();
    const [selected, setSelected] = useState([]);
    const [period, setPeriod] = useState(filters.period ?? '');
    const [salesmanId, setSalesmanId] = useState(filters.salesman_id ?? '');
    const [status, setStatus] = useState(filters.status ?? '');

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash]);

    const rows = commissions?.data ?? [];

    const reload = (overrides = {}) => {
        router.get(
            route('salesmen.commissions'),
            { period, salesman_id: salesmanId, status, ...overrides },
            { preserveState: true, replace: true },
        );
    };

    const selectable = rows.filter((r) => r.status !== 'paid' && r.status !== 'cancelled');

    const toggleAll = (checked) => {
        setSelected(checked ? selectable.map((r) => r.id) : []);
    };

    const toggle = (id) => {
        setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };

    const submitBatch = (action) => {
        if (selected.length === 0) {
            toast.error('Pilih komisi terlebih dahulu');
            return;
        }

        router.post(
            route(action === 'approve' ? 'salesmen.commissions.approve' : 'salesmen.commissions.pay'),
            { ids: selected },
            {
                onSuccess: () => setSelected([]),
                preserveScroll: true,
            },
        );
    };

    return (
        <>
            <Head title="Komisi Salesman" />

            <Link
                href={route('salesmen.index')}
                className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600"
            >
                <IconArrowLeft size={16} />
                Kembali ke Salesman
            </Link>

            <PageHeader
                title="Komisi Salesman"
                description="Setujui dan tandai pembayaran komisi per periode."
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        {can('salesman-commissions-approve') && (
                            <Button variant="outline" onClick={() => submitBatch('approve')}>
                                <IconCheck size={18} />
                                Setujui ({selected.length})
                            </Button>
                        )}
                        {can('salesman-commissions-pay') && (
                            <Button onClick={() => submitBatch('pay')}>
                                <IconCash size={18} />
                                Bayar ({selected.length})
                            </Button>
                        )}
                    </div>
                }
            />

            <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                    ['Menunggu', totals.pending, 'text-amber-600'],
                    ['Disetujui', totals.approved, 'text-sky-600'],
                    ['Sudah dibayar', totals.paid, 'text-emerald-600'],
                ].map(([label, value, cls]) => (
                    <Card key={label}>
                        <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
                        <div className={`mt-1 text-lg font-semibold ${cls}`}>{rupiah(value)}</div>
                    </Card>
                ))}
            </div>

            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                <input
                    type="month"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    value={period}
                    onChange={(e) => {
                        setPeriod(e.target.value);
                        reload({ period: e.target.value });
                    }}
                />
                <select
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    value={salesmanId}
                    onChange={(e) => {
                        setSalesmanId(e.target.value);
                        reload({ salesman_id: e.target.value });
                    }}
                >
                    <option value="">Semua salesman</option>
                    {salesmen.map((s) => (
                        <option key={s.id} value={s.id}>
                            {s.name}
                        </option>
                    ))}
                </select>
                <select
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    value={status}
                    onChange={(e) => {
                        setStatus(e.target.value);
                        reload({ status: e.target.value });
                    }}
                >
                    <option value="">Semua status</option>
                    {Object.entries(STATUS_LABEL).map(([key, label]) => (
                        <option key={key} value={key}>
                            {label}
                        </option>
                    ))}
                </select>
            </div>

            {rows.length > 0 ? (
                <>
                    <Card bodyClassName="!p-0">
                        <Table>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th className="w-10">
                                        <input
                                            type="checkbox"
                                            className="h-4 w-4 rounded border-slate-300 text-primary-600"
                                            checked={selectable.length > 0 && selected.length === selectable.length}
                                            onChange={(e) => toggleAll(e.target.checked)}
                                        />
                                    </Table.Th>
                                    <Table.Th>Salesman</Table.Th>
                                    <Table.Th>Invoice</Table.Th>
                                    <Table.Th className="text-right">Dasar</Table.Th>
                                    <Table.Th className="text-center">%</Table.Th>
                                    <Table.Th className="text-right">Komisi</Table.Th>
                                    <Table.Th className="text-center">Status</Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {rows.map((row) => {
                                    const locked = row.status === 'paid' || row.status === 'cancelled';

                                    return (
                                        <Table.Tr key={row.id}>
                                            <Table.Td>
                                                <input
                                                    type="checkbox"
                                                    className="h-4 w-4 rounded border-slate-300 text-primary-600 disabled:opacity-40"
                                                    disabled={locked}
                                                    checked={selected.includes(row.id)}
                                                    onChange={() => toggle(row.id)}
                                                />
                                            </Table.Td>
                                            <Table.Td className="text-sm text-slate-700 dark:text-slate-300">
                                                {row.salesman?.name ?? '-'}
                                            </Table.Td>
                                            <Table.Td className="text-sm text-slate-700 dark:text-slate-300">
                                                {row.transaction?.invoice ?? '-'}
                                            </Table.Td>
                                            <Table.Td className="text-right text-sm text-slate-700 dark:text-slate-300">
                                                {rupiah(row.base_amount)}
                                            </Table.Td>
                                            <Table.Td className="text-center text-sm text-slate-700 dark:text-slate-300">
                                                {Number(row.commission_percent ?? 0)}%
                                            </Table.Td>
                                            <Table.Td className="text-right text-sm font-medium text-slate-800 dark:text-slate-200">
                                                {rupiah(row.commission_amount)}
                                            </Table.Td>
                                            <Table.Td className="text-center">
                                                <span
                                                    className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                                                        STATUS_CLASS[row.status] ?? STATUS_CLASS.pending
                                                    }`}
                                                >
                                                    {STATUS_LABEL[row.status] ?? row.status}
                                                </span>
                                            </Table.Td>
                                        </Table.Tr>
                                    );
                                })}
                            </Table.Tbody>
                        </Table>
                    </Card>

                    <Pagination links={commissions.links} />
                </>
            ) : (
                <EmptyState
                    title="Belum ada komisi"
                    description="Komisi muncul otomatis setelah transaksi dengan salesman tersimpan."
                    icon={<IconDatabaseOff size={48} />}
                />
            )}
        </>
    );
}

SalesmenCommissions.layout = (page) => <DashboardLayout children={page} />;

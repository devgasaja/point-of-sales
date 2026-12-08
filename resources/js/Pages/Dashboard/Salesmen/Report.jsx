import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import Card from '@/Components/UI/Card';
import Button from '@/Components/UI/Button';
import PageHeader from '@/Components/UI/PageHeader';
import Table from '@/Components/UI/Table';
import EmptyState from '@/Components/UI/EmptyState';
import { IconArrowLeft, IconDatabaseOff, IconReceipt2 } from '@tabler/icons-react';

const rupiah = (value) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(
        Number(value ?? 0),
    );

export default function SalesmenReport({ rows = [], salesmen = [], filters = {}, totals = {} }) {
    const [period, setPeriod] = useState(filters.period ?? '');
    const [salesmanId, setSalesmanId] = useState(filters.salesman_id ?? '');

    const reload = (overrides = {}) => {
        router.get(
            route('salesmen.report'),
            { period, salesman_id: salesmanId, ...overrides },
            { preserveState: true, replace: true },
        );
    };

    return (
        <>
            <Head title="Laporan Salesman" />

            <Link
                href={route('salesmen.index')}
                className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600"
            >
                <IconArrowLeft size={16} />
                Kembali ke Salesman
            </Link>

            <PageHeader
                title="Laporan Salesman"
                description="Omzet, pencapaian target, dan komisi per salesman."
                actions={
                    <Button as={Link} href={route('salesmen.commissions')} variant="outline">
                        <IconReceipt2 size={18} />
                        Daftar Komisi
                    </Button>
                }
            />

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
            </div>

            <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
                {[
                    ['Total omzet', totals.omzet, 'text-primary-600'],
                    ['Transaksi', totals.transaction_count, 'text-slate-700'],
                    ['Total komisi', totals.commission_total, 'text-amber-600'],
                    ['Komisi dibayar', totals.commission_paid, 'text-emerald-600'],
                ].map(([label, value, cls], idx) => (
                    <Card key={label}>
                        <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
                        <div className={`mt-1 text-lg font-semibold ${cls}`}>
                            {idx === 1 ? Number(value ?? 0) : rupiah(value)}
                        </div>
                    </Card>
                ))}
            </div>

            {rows.length > 0 ? (
                <Card bodyClassName="!p-0">
                    <Table>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>Salesman</Table.Th>
                                <Table.Th className="text-center">Transaksi</Table.Th>
                                <Table.Th className="text-right">Omzet</Table.Th>
                                <Table.Th className="text-right">Target</Table.Th>
                                <Table.Th className="text-center">Pencapaian</Table.Th>
                                <Table.Th className="text-right">Komisi</Table.Th>
                                <Table.Th className="text-right">Dibayar</Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {rows.map((row) => (
                                <Table.Tr key={row.salesman_id}>
                                    <Table.Td>
                                        <div className="font-medium text-slate-800 dark:text-slate-200">
                                            {row.salesman_name}
                                        </div>
                                        <div className="text-xs text-slate-500 dark:text-slate-400">
                                            {row.salesman_code} · {row.commission_percent}%
                                        </div>
                                    </Table.Td>
                                    <Table.Td className="text-center text-sm text-slate-700 dark:text-slate-300">
                                        {row.transaction_count}
                                    </Table.Td>
                                    <Table.Td className="text-right text-sm text-slate-700 dark:text-slate-300">
                                        {rupiah(row.omzet)}
                                    </Table.Td>
                                    <Table.Td className="text-right text-sm text-slate-700 dark:text-slate-300">
                                        {row.target_amount > 0 ? rupiah(row.target_amount) : '-'}
                                    </Table.Td>
                                    <Table.Td className="text-center text-sm">
                                        {row.achievement_percent === null ? (
                                            <span className="text-slate-400">-</span>
                                        ) : (
                                            <span
                                                className={
                                                    row.achievement_percent >= 100
                                                        ? 'font-medium text-emerald-600'
                                                        : 'font-medium text-amber-600'
                                                }
                                            >
                                                {row.achievement_percent}%
                                            </span>
                                        )}
                                    </Table.Td>
                                    <Table.Td className="text-right text-sm font-medium text-slate-800 dark:text-slate-200">
                                        {rupiah(row.commission_total)}
                                    </Table.Td>
                                    <Table.Td className="text-right text-sm text-emerald-600">
                                        {rupiah(row.commission_paid)}
                                    </Table.Td>
                                </Table.Tr>
                            ))}
                        </Table.Tbody>
                    </Table>
                </Card>
            ) : (
                <EmptyState
                    title="Belum ada data"
                    description="Belum ada salesman pada filter ini."
                    icon={<IconDatabaseOff size={48} />}
                />
            )}
        </>
    );
}

SalesmenReport.layout = (page) => <DashboardLayout children={page} />;

import { Head, Link, usePage } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import PageHeader from '@/Components/UI/PageHeader';
import Card from '@/Components/UI/Card';
import {
    IconShoppingCart,
    IconUsers,
    IconFileInvoice,
    IconCurrencyDollar,
    IconBuildingWarehouse,
    IconChartArrowsVertical,
    IconUserStar,
    IconReceipt2,
} from '@tabler/icons-react';
import hasAnyPermission from '@/Utils/Permission';

const cards = [
    {
        title: 'Transaksi',
        desc: 'Mulai transaksi kasir',
        icon: <IconShoppingCart size={22} />,
        route: 'transactions.index',
        perms: ['transactions-access'],
    },
    {
        title: 'Pelanggan',
        desc: 'Kelola data pelanggan',
        icon: <IconUsers size={22} />,
        route: 'customers.index',
        perms: ['customers-access'],
    },
    {
        title: 'Piutang',
        desc: 'Nota barang pelanggan',
        icon: <IconFileInvoice size={22} />,
        route: 'receivables.index',
        perms: ['receivables-access'],
    },
    {
        title: 'Hutang',
        desc: 'Catat hutang supplier',
        icon: <IconCurrencyDollar size={22} />,
        route: 'payables.index',
        perms: ['payables-access'],
    },
    {
        title: 'Supplier',
        desc: 'Kelola data supplier',
        icon: <IconBuildingWarehouse size={22} />,
        route: 'suppliers.index',
        perms: ['suppliers-access'],
    },
    {
        title: 'Salesman',
        desc: 'Kelola salesman & komisi',
        icon: <IconUserStar size={22} />,
        route: 'salesmen.index',
        perms: ['salesmen-access'],
    },
    {
        title: 'Komisi Salesman',
        desc: 'Setujui & bayar komisi',
        icon: <IconReceipt2 size={22} />,
        route: 'salesmen.commissions',
        perms: ['salesman-commissions-access'],
    },
    {
        title: 'Laporan',
        desc: 'Lihat laporan penjualan',
        icon: <IconChartArrowsVertical size={22} />,
        route: 'reports.sales.index',
        perms: ['reports-access'],
    },
];

function AccessPage() {
    const { auth } = usePage().props;

    const visibleCards = cards.filter((card) =>
        hasAnyPermission(card.perms, auth?.permissions, auth),
    );

    return (
        <>
            <Head title="Akses" />
            <PageHeader
                title="Pilih Akses"
                description="Halaman ini muncul ketika Anda tidak memiliki akses dashboard."
            />

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {visibleCards.length ? (
                    visibleCards.map((card) => (
                        <Card
                            as={Link}
                            key={card.title}
                            href={route(card.route)}
                            className="group flex items-start gap-3 p-4 transition-colors hover:border-primary-300 dark:hover:border-primary-700"
                        >
                            <div className="w-11 h-11 rounded-xl bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-300 flex items-center justify-center">
                                {card.icon}
                            </div>
                            <div className="space-y-1">
                                <h3 className="font-semibold text-slate-900 dark:text-white">
                                    {card.title}
                                </h3>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    {card.desc}
                                </p>
                            </div>
                        </Card>
                    ))
                ) : (
                    <div className="col-span-full text-slate-500 dark:text-slate-400">
                        Tidak ada akses tersedia. Hubungi admin.
                    </div>
                )}
            </div>
        </>
    );
}

AccessPage.layout = (page) => <DashboardLayout children={page} />;

export default AccessPage;

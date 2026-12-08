import { useEffect, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import Card from '@/Components/UI/Card';
import Button, { IconButton } from '@/Components/UI/Button';
import ConfirmDialog from '@/Components/UI/ConfirmDialog';
import SearchInput from '@/Components/UI/SearchInput';
import PageHeader from '@/Components/UI/PageHeader';
import Table from '@/Components/UI/Table';
import EmptyState from '@/Components/UI/EmptyState';
import Pagination from '@/Components/App/Pagination';
import { IconPencilCog, IconTrash, IconCirclePlus, IconDatabaseOff } from '@tabler/icons-react';
import toast from 'react-hot-toast';
import { useAuthorization } from '@/Utils/authorization';

function SupplierAvatar({ name }) {
    return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-sm font-semibold text-primary-700 dark:bg-primary-950/40 dark:text-primary-300">
            {(name || '?').charAt(0).toUpperCase()}
        </div>
    );
}

export default function SuppliersIndex({ suppliers, filters = {} }) {
    const { flash } = usePage().props;
    const { can } = useAuthorization();
    const [search, setSearch] = useState(filters.search ?? '');
    const [confirming, setConfirming] = useState(null);
    const canManageSuppliers = can('suppliers-access');

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash]);

    const submitSearch = (e) => {
        e.preventDefault();
        router.get(route('suppliers.index'), { search }, { preserveState: true, replace: true });
    };

    const remove = () => {
        router.delete(route('suppliers.destroy', confirming.id), {
            onSuccess: () => setConfirming(null),
            onError: () => setConfirming(null),
        });
    };

    const rows = suppliers?.data ?? [];
    const total = suppliers?.total ?? rows.length;

    return (
        <>
            <Head title="Supplier" />

            <PageHeader
                title="Supplier"
                description={`${total} supplier terdaftar`}
                actions={
                    canManageSuppliers && (
                        <Button as={Link} href={route('suppliers.create')}>
                            <IconCirclePlus size={18} />
                            Tambah Supplier
                        </Button>
                    )
                }
            />

            {total > 0 ? (
                <>
                    <div className="mb-4 flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
                        <form onSubmit={submitSearch} className="w-full sm:w-80">
                            <SearchInput
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                label="Cari supplier"
                                placeholder="Cari nama, telepon, atau email..."
                            />
                        </form>
                    </div>

                    <Card bodyClassName="!p-0">
                        <Table>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th className="w-10">No</Table.Th>
                                    <Table.Th>Supplier</Table.Th>
                                    <Table.Th>Kontak</Table.Th>
                                    <Table.Th>Alamat</Table.Th>
                                    <Table.Th className="text-center">Hutang</Table.Th>
                                    <Table.Th></Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {rows.map((supplier, i) => (
                                    <Table.Tr
                                        key={supplier.id}
                                        className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                    >
                                        <Table.Td className="text-center">
                                            {i + 1 + (suppliers.current_page - 1) * suppliers.per_page}
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex items-center gap-3">
                                                <SupplierAvatar name={supplier.name} />
                                                <span className="font-medium text-slate-800 dark:text-slate-200">
                                                    {supplier.name}
                                                </span>
                                            </div>
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="space-y-0.5 text-sm">
                                                {supplier.phone ? (
                                                    <div className="text-slate-700 dark:text-slate-300">
                                                        {supplier.phone}
                                                    </div>
                                                ) : null}
                                                {supplier.email ? (
                                                    <div className="text-xs text-slate-500 dark:text-slate-400">
                                                        {supplier.email}
                                                    </div>
                                                ) : null}
                                                {!supplier.phone && !supplier.email ? (
                                                    <span className="text-slate-400">—</span>
                                                ) : null}
                                            </div>
                                        </Table.Td>
                                        <Table.Td>
                                            <span className="text-sm text-slate-500 dark:text-slate-400">
                                                {supplier.address || '—'}
                                            </span>
                                        </Table.Td>
                                        <Table.Td className="text-center">
                                            {supplier.payables_count > 0 ? (
                                                <Link
                                                    href={route('payables.index', {
                                                        supplier: supplier.id,
                                                    })}
                                                    className="inline-flex items-center rounded-full bg-warning-50 px-2.5 py-0.5 text-xs font-medium text-warning-700 hover:bg-warning-100 dark:bg-warning-950/40 dark:text-warning-300"
                                                >
                                                    {supplier.payables_count} catatan
                                                </Link>
                                            ) : (
                                                <span className="text-xs text-slate-400">—</span>
                                            )}
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex items-center justify-center gap-1">
                                                {canManageSuppliers && (
                                                    <>
                                                        <IconButton
                                                            as={Link}
                                                            href={route('suppliers.edit', supplier.id)}
                                                            label={`Ubah ${supplier.name}`}
                                                        >
                                                            <IconPencilCog size={16} />
                                                        </IconButton>
                                                        <IconButton
                                                            label={`Hapus ${supplier.name}`}
                                                            onClick={() => setConfirming(supplier)}
                                                            className="text-danger-500 hover:bg-danger-50 dark:hover:bg-danger-900/30"
                                                        >
                                                            <IconTrash size={16} />
                                                        </IconButton>
                                                    </>
                                                )}
                                            </div>
                                        </Table.Td>
                                    </Table.Tr>
                                ))}
                            </Table.Tbody>
                        </Table>
                    </Card>

                    {suppliers.last_page > 1 && <Pagination links={suppliers.links} />}
                </>
            ) : (
                <EmptyState
                    icon={IconDatabaseOff}
                    title={filters.search ? 'Supplier tidak ditemukan' : 'Belum Ada Supplier'}
                    description={
                        filters.search
                            ? `Tidak ada supplier yang cocok dengan "${filters.search}".`
                            : 'Tambahkan supplier pertama untuk mulai mencatat pembelian.'
                    }
                    card
                    action={
                        canManageSuppliers && (
                            <Button as={Link} href={route('suppliers.create')}>
                                <IconCirclePlus size={18} />
                                Tambah Supplier
                            </Button>
                        )
                    }
                />
            )}

            <ConfirmDialog
                open={Boolean(confirming)}
                onClose={() => setConfirming(null)}
                onConfirm={remove}
                title="Hapus Supplier"
                description={`Hapus supplier "${confirming?.name}"?`}
            />
        </>
    );
}

SuppliersIndex.layout = (page) => <DashboardLayout children={page} />;

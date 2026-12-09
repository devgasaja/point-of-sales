import { useEffect, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import Card from '@/Components/UI/Card';
import Button, { IconButton } from '@/Components/UI/Button';
import ConfirmDialog from '@/Components/UI/ConfirmDialog';
import SearchInput from '@/Components/UI/SearchInput';
import Select from '@/Components/UI/Select';
import PageHeader from '@/Components/UI/PageHeader';
import Table from '@/Components/UI/Table';
import EmptyState from '@/Components/UI/EmptyState';
import Pagination from '@/Components/App/Pagination';
import { IconPencilCog, IconTrash, IconCirclePlus, IconDatabaseOff, IconChartBar } from '@tabler/icons-react';
import toast from 'react-hot-toast';
import { useAuthorization } from '@/Utils/authorization';
import { useTranslation } from 'react-i18next';

function SalesmanAvatar({ name }) {
    return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-sm font-semibold text-primary-700 dark:bg-primary-950/40 dark:text-primary-300">
            {(name || '?').charAt(0).toUpperCase()}
        </div>
    );
}

export default function SalesmenIndex({ salesmen, filters = {} }) {
    const { flash } = usePage().props;
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [confirming, setConfirming] = useState(null);

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash]);

    const submitSearch = (e) => {
        e.preventDefault();
        router.get(route('salesmen.index'), { search, status }, { preserveState: true, replace: true });
    };

    const remove = () => {
        router.delete(route('salesmen.destroy', confirming.id), {
            onSuccess: () => setConfirming(null),
            onError: () => setConfirming(null),
        });
    };

    const rows = salesmen?.data ?? [];
    const total = salesmen?.total ?? rows.length;

    return (
        <>
            <Head title={t('salesmen.title')} />

            <PageHeader
                title={t('salesmen.title')}
                description={t('salesmen.registeredCount', { count: total })}
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <Button as={Link} href={route('salesmen.report')} variant="outline">
                            <IconChartBar size={18} />
                            {t('salesmen.report')}
                        </Button>
                        {can('salesmen-create') && (
                            <Button as={Link} href={route('salesmen.create')}>
                                <IconCirclePlus size={18} />
                                {t('salesmen.add')}
                            </Button>
                        )}
                    </div>
                }
            />

            {total > 0 ? (
                <>
                    <div className="mb-4 flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
                        <form onSubmit={submitSearch} className="w-full sm:w-80">
                            <SearchInput
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                label={t('salesmen.searchLabel')}
                                placeholder={t('salesmen.searchPlaceholder')}
                            />
                        </form>
                        <Select
                            className="sm:w-48"
                            value={status}
                            onChange={(e) => {
                                setStatus(e.target.value);
                                router.get(
                                    route('salesmen.index'),
                                    { search, status: e.target.value },
                                    { preserveState: true, replace: true },
                                );
                            }}
                        >
                            <option value="">{t('salesmen.allStatus')}</option>
                            <option value="active">{t('salesmen.active')}</option>
                            <option value="inactive">{t('salesmen.inactive')}</option>
                        </Select>
                    </div>

                    <Card bodyClassName="!p-0">
                        <Table>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th className="w-10">No</Table.Th>
                                    <Table.Th>{t('salesmen.name')}</Table.Th>
                                    <Table.Th>{t('salesmen.contact')}</Table.Th>
                                    <Table.Th>{t('salesmen.outlet')}</Table.Th>
                                    <Table.Th className="text-center">{t('salesmen.commission')}</Table.Th>
                                    <Table.Th className="text-center">{t('salesmen.transactions')}</Table.Th>
                                    <Table.Th className="text-center">{t('salesmen.status')}</Table.Th>
                                    <Table.Th></Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {rows.map((salesman, i) => (
                                    <Table.Tr
                                        key={salesman.id}
                                        className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                    >
                                        <Table.Td className="text-center">
                                            {i + 1 + (salesmen.current_page - 1) * salesmen.per_page}
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex items-center gap-3">
                                                <SalesmanAvatar name={salesman.name} />
                                                <div>
                                                    <div className="font-medium text-slate-800 dark:text-slate-200">
                                                        {salesman.name}
                                                    </div>
                                                    <div className="text-xs text-slate-500 dark:text-slate-400">
                                                        {salesman.code}
                                                    </div>
                                                </div>
                                            </div>
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="space-y-0.5 text-sm">
                                                {salesman.phone ? (
                                                    <div className="text-slate-700 dark:text-slate-300">
                                                        {salesman.phone}
                                                    </div>
                                                ) : null}
                                                {salesman.email ? (
                                                    <div className="text-xs text-slate-500 dark:text-slate-400">
                                                        {salesman.email}
                                                    </div>
                                                ) : null}
                                            </div>
                                        </Table.Td>
                                        <Table.Td className="text-sm text-slate-700 dark:text-slate-300">
                                            {salesman.outlet?.name ?? 'Semua outlet'}
                                        </Table.Td>
                                        <Table.Td className="text-center text-sm text-slate-700 dark:text-slate-300">
                                            {Number(salesman.commission_percent ?? 0)}%
                                        </Table.Td>
                                        <Table.Td className="text-center text-sm text-slate-700 dark:text-slate-300">
                                            {salesman.transactions_count ?? 0}
                                        </Table.Td>
                                        <Table.Td className="text-center">
                                            <span
                                                className={
                                                    salesman.is_active
                                                        ? 'inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                                                        : 'inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                                }
                                            >
                                                {salesman.is_active ? t('salesmen.active') : t('salesmen.inactive')}
                                            </span>
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex items-center justify-center gap-1">
                                                {can('salesmen-edit') && (
                                                    <IconButton
                                                        as={Link}
                                                        href={route('salesmen.edit', salesman.id)}
                                                        icon={<IconPencilCog size={18} />}
                                                        className="text-slate-500 hover:text-primary-600"
                                                    />
                                                )}
                                                {can('salesmen-delete') && (
                                                    <IconButton
                                                        icon={<IconTrash size={18} />}
                                                        onClick={() => setConfirming(salesman)}
                                                        className="text-slate-500 hover:text-rose-600"
                                                    />
                                                )}
                                            </div>
                                        </Table.Td>
                                    </Table.Tr>
                                ))}
                            </Table.Tbody>
                        </Table>
                    </Card>

                    <Pagination links={salesmen.links} />
                </>
            ) : (
                <EmptyState
                    title={t('salesmen.emptyTitle')}
                    description={t('salesmen.emptyDescription')}
                    icon={<IconDatabaseOff size={48} />}
                />
            )}

            <ConfirmDialog
                open={Boolean(confirming)}
                title={t('salesmen.deleteTitle')}
                message={t('salesmen.deleteMessage', { name: confirming?.name ?? '' })}
                onConfirm={remove}
                onClose={() => setConfirming(null)}
            />
        </>
    );
}

SalesmenIndex.layout = (page) => <DashboardLayout children={page} />;

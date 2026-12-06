import { useMemo, useState } from 'react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { Head } from '@inertiajs/react';
import { IconDatabaseOff, IconShield, IconLock } from '@tabler/icons-react';
import Badge from '@/Components/UI/Badge';
import Card from '@/Components/UI/Card';
import Table from '@/Components/UI/Table';
import SearchInput from '@/Components/UI/SearchInput';
import PageHeader from '@/Components/UI/PageHeader';
import {
    actionMeta,
    groupPermissions,
    moduleLabel,
    roleBadges,
    roleLabel,
    splitPermissionName,
} from '@/Utils/permissions';

export default function Index({ permissions = [], filters = {} }) {
    const [search, setSearch] = useState(filters.search || '');
    const [roleFilter, setRoleFilter] = useState('');

    // Pencarian dan filter dikerjakan di klien: seluruh 118 baris sudah ada di
    // halaman, jadi menembak server hanya menambah kedip tanpa manfaat.
    const visible = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        return permissions.filter((permission) => {
            if (roleFilter) {
                const isModuleRole = (role) => role.endsWith('-access');
                const match =
                    roleFilter === '__module-roles__'
                        ? (permission.roles || []).some(isModuleRole)
                        : (permission.roles || []).includes(roleFilter);
                if (!match) return false;
            }
            if (!keyword) return true;

            const haystack = [
                permission.name,
                moduleLabel(splitPermissionName(permission.name).module),
                actionMeta(splitPermissionName(permission.name).action).label,
                ...(permission.roles || []).map(roleLabel),
            ]
                .join(' ')
                .toLowerCase();

            return haystack.includes(keyword);
        });
    }, [permissions, search, roleFilter]);

    const availableRoles = useMemo(() => {
        const set = new Set();
        permissions.forEach((permission) => permission.roles?.forEach((role) => set.add(role)));
        return roleBadges([...set]).map((badge) => ({
            value: badge.key,
            label: badge.label,
        }));
    }, [permissions]);

    const groups = useMemo(() => groupPermissions(visible), [visible]);

    return (
        <>
            <Head title="Hak Akses" />

            <PageHeader
                title="Hak Akses"
                description={`${permissions.length} hak akses dalam ${groupPermissions(permissions).length} modul`}
            />

            {/* Penjelasan singkat: halaman ini hanya untuk melihat. */}
            <div className="mb-4 flex items-start gap-3 rounded-xl border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-800 dark:border-primary-900 dark:bg-primary-950/30 dark:text-primary-300">
                <IconLock size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                <p>
                    Daftar ini hanya untuk dilihat. Untuk mengubah hak akses sebuah peran, buka menu{' '}
                    <a href={route('roles.index')} className="font-semibold underline underline-offset-2">
                        Akses Group
                    </a>
                    .
                </p>
            </div>

            {/* Filter */}
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="w-full sm:w-80">
                    <SearchInput
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        label="Cari hak akses"
                        placeholder="Cari hak akses..."
                    />
                </div>

                <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                    <span className="shrink-0">Dipakai oleh</span>
                    <select
                        value={roleFilter}
                        onChange={(event) => setRoleFilter(event.target.value)}
                        className="h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                        <option value="">Semua peran</option>
                        {availableRoles.map((role) => (
                            <option key={role.value} value={role.value}>
                                {role.label}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            {groups.length > 0 ? (
                <div className="space-y-5">
                    {groups.map((group) => (
                        <Table.Card
                            key={group.module}
                            icon={<IconShield size={16} className="text-primary-600 dark:text-primary-400" />}
                            title={group.label}
                            description={`${group.items.length} hak akses`}
                        >
                            <Table density="sm">
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th className="w-64">Hak Akses</Table.Th>
                                        <Table.Th className="w-24">Aksi</Table.Th>
                                        <Table.Th>Keterangan</Table.Th>
                                        <Table.Th className="w-52">Dipakai oleh Role</Table.Th>
                                    </Table.Tr>
                                </Table.Thead>
                                <Table.Tbody>
                                    {group.items.map((permission) => {
                                        const meta = actionMeta(permission.action);
                                        return (
                                            <Table.Tr key={permission.id}>
                                                <Table.Td>
                                                    <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                                        {permission.name}
                                                    </code>
                                                </Table.Td>
                                                <Table.Td>
                                                    <Badge tone={meta.tone}>{meta.label}</Badge>
                                                </Table.Td>
                                                <Table.Td className="text-slate-500 dark:text-slate-400">
                                                    {meta.hint}
                                                </Table.Td>
                                                <Table.Td className="!whitespace-normal">
                                                    {permission.roles?.length ? (
                                                        <div className="flex flex-wrap items-center gap-1">
                                                            {roleBadges(permission.roles).map((badge) => (
                                                                <Badge
                                                                    key={badge.key}
                                                                    tone="slate"
                                                                    className="w-fit"
                                                                    title={badge.title}
                                                                >
                                                                    {badge.label}
                                                                </Badge>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs text-slate-400 dark:text-slate-500">
                                                            Belum dipakai
                                                        </span>
                                                    )}
                                                </Table.Td>
                                            </Table.Tr>
                                        );
                                    })}
                                </Table.Tbody>
                            </Table>
                        </Table.Card>
                    ))}
                </div>
            ) : (
                <Card className="flex flex-col items-center justify-center py-16">
                    <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                        <IconDatabaseOff size={32} className="text-slate-400" strokeWidth={1.5} />
                    </div>
                    <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200 mb-1">
                        {permissions.length > 0 ? 'Tidak Ada Hasil' : 'Belum Ada Hak Akses'}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {permissions.length > 0
                            ? 'Tidak ada hak akses yang cocok dengan pencarian atau filter Anda.'
                            : 'Hak akses tidak ditemukan.'}
                    </p>
                </Card>
            )}
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;

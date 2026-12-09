import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Head, Link, router, usePage } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import Card from '@/Components/UI/Card';
import PageHeader from '@/Components/UI/PageHeader';
import Button, { buttonStyles } from '@/Components/UI/Button';
import Field from '@/Components/UI/Field';
import Input from '@/Components/UI/Input';
import Textarea from '@/Components/UI/Textarea';
import Badge from '@/Components/UI/Badge';
import StatCard from '@/Components/UI/StatCard';
import { cashierShiftDetailStatus, translatedStatus } from '@/Utils/status';
import {
    IconArrowLeft,
    IconCashBanknote,
    IconPrinter,
    IconReceipt,
    IconRotateClockwise2,
    IconWallet,
} from '@tabler/icons-react';
import { useAuthorization } from '@/Utils/authorization';
import { formatCurrency, formatDateTime } from '@/Utils/format';

export default function Show({ cashierShift, canForceClose = false }) {
    const { t } = useTranslation();
    const { auth, errors } = usePage().props;
    const { can } = useAuthorization();
    const [actualCash, setActualCash] = useState(
        cashierShift.actual_cash !== null ? String(cashierShift.actual_cash) : '',
    );
    const [closeNotes, setCloseNotes] = useState(cashierShift.close_notes || '');

    const canCloseShift = useMemo(() => {
        if (cashierShift.status !== 'open') return false;

        return (
            can('cashier-shifts-close') &&
            (cashierShift.user?.id === auth?.user?.id || auth?.super || canForceClose)
        );
    }, [
        auth?.super,
        auth?.user?.id,
        can,
        canForceClose,
        cashierShift.status,
        cashierShift.user?.id,
    ]);

    const actualCashNumber = Number(actualCash || 0);
    const difference =
        actualCash === '' ? null : actualCashNumber - Number(cashierShift.expected_cash || 0);

    const handleCloseShift = (event) => {
        event.preventDefault();

        router.post(route('cashier-shifts.close', cashierShift.id), {
            actual_cash: actualCashNumber,
            close_notes: closeNotes,
        });
    };

    return (
        <>
            <Head title={t('cashierShifts.shiftHashTitle', { id: cashierShift.id })} />

            <div className="space-y-4">
                <Link
                    href={route('cashier-shifts.index')}
                    className={`mb-3 ${buttonStyles({ variant: 'ghost', size: 'sm' })}`}
                >
                    <IconArrowLeft size={16} />
                    <span>{t('cashierShifts.backToHistory')}</span>
                </Link>
                <PageHeader
                    title={t('cashierShifts.shiftHeading', {
                        name: cashierShift.user?.name || '-',
                    })}
                    description={t('cashierShifts.openedAtDescription', {
                        date: formatDateTime(cashierShift.opened_at),
                    })}
                    actions={
                        <>
                            {cashierShift.status !== 'open' && (
                                <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={() =>
                                        window.open(
                                            route('cashier-shifts.report', {
                                                cashierShift: cashierShift.id,
                                                type: 'z',
                                            }),
                                            '_blank',
                                        )
                                    }
                                >
                                    <IconPrinter size={18} />
                                    <span>{t('cashierShifts.printReportZ')}</span>
                                </Button>
                            )}
                            <Badge
                                tone={
                                    translatedStatus(
                                        t,
                                        'cashierShiftDetail',
                                        cashierShiftDetailStatus,
                                        cashierShift.status,
                                    ).tone
                                }
                                className="px-3 py-1.5 text-sm"
                            >
                                {
                                    translatedStatus(
                                        t,
                                        'cashierShiftDetail',
                                        cashierShiftDetailStatus,
                                        cashierShift.status,
                                    ).label
                                }
                            </Badge>
                        </>
                    }
                />

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                        title={t('cashierShifts.openingCash')}
                        value={formatCurrency(cashierShift.opening_cash)}
                        icon={IconWallet}
                        tone="slate"
                        className="dark:border-slate-800 dark:bg-slate-900"
                    />
                    <StatCard
                        title={t('cashierShifts.expectedCash')}
                        value={formatCurrency(cashierShift.expected_cash)}
                        icon={IconCashBanknote}
                        tone="slate"
                        className="dark:border-slate-800 dark:bg-slate-900"
                    />
                    <StatCard
                        title={t('cashierShifts.cashSales')}
                        value={formatCurrency(cashierShift.cash_sales_total)}
                        icon={IconReceipt}
                        tone="slate"
                        className="dark:border-slate-800 dark:bg-slate-900"
                    />
                    <StatCard
                        title={t('cashierShifts.cashRefund')}
                        value={formatCurrency(cashierShift.cash_refund_total)}
                        icon={IconRotateClockwise2}
                        tone="slate"
                        className="dark:border-slate-800 dark:bg-slate-900"
                    />
                </div>

                <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
                    <Card>
                        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                            {t('cashierShifts.shiftSummary')}
                        </h2>
                        <div className="mt-5 grid gap-4 md:grid-cols-2">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    {t('cashierShifts.cashier')}
                                </p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">
                                    {cashierShift.user?.name || '-'}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    {t('cashierShifts.warehouse')}
                                </p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">
                                    {cashierShift.warehouse?.name || '-'}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    {t('cashierShifts.openedBy')}
                                </p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">
                                    {cashierShift.opened_by?.name || '-'}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    {t('cashierShifts.closedAtTime')}
                                </p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">
                                    {formatDateTime(cashierShift.closed_at)}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    {t('cashierShifts.closedBy')}
                                </p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">
                                    {cashierShift.closed_by?.name || '-'}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    {t('cashierShifts.totalTransactions')}
                                </p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">
                                    {cashierShift.transactions_count}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    {t('cashierShifts.totalReturns')}
                                </p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">
                                    {cashierShift.sales_returns_count}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    {t('cashierShifts.nonCashSales')}
                                </p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">
                                    {formatCurrency(cashierShift.non_cash_sales_total)}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    {t('cashierShifts.nonCashRefund')}
                                </p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">
                                    {formatCurrency(cashierShift.non_cash_refund_total)}
                                </p>
                            </div>
                        </div>

                        <div className="mt-5 grid gap-4 md:grid-cols-2">
                            <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    {t('cashierShifts.shiftNotes')}
                                </p>
                                <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                                    {cashierShift.notes || t('cashierShifts.noOpeningNotes')}
                                </p>
                            </div>
                            <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    {t('cashierShifts.closingNotes')}
                                </p>
                                <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                                    {cashierShift.close_notes || t('cashierShifts.noClosingNotes')}
                                </p>
                            </div>
                        </div>
                    </Card>

                    <div className="space-y-4">
                        <Card>
                            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                                {t('cashierShifts.cashClosing')}
                            </h2>
                            <div className="mt-4 space-y-3">
                                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/60">
                                    <span className="text-sm text-slate-500 dark:text-slate-400">
                                        {t('cashierShifts.expectedCash')}
                                    </span>
                                    <span className="font-semibold text-slate-900 dark:text-white">
                                        {formatCurrency(cashierShift.expected_cash)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/60">
                                    <span className="text-sm text-slate-500 dark:text-slate-400">
                                        {t('cashierShifts.actualCashShort')}
                                    </span>
                                    <span className="font-semibold text-slate-900 dark:text-white">
                                        {cashierShift.actual_cash === null
                                            ? '-'
                                            : formatCurrency(cashierShift.actual_cash)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/60">
                                    <span className="text-sm text-slate-500 dark:text-slate-400">
                                        {t('cashierShifts.difference')}
                                    </span>
                                    <span className="font-semibold text-slate-900 dark:text-white">
                                        {cashierShift.cash_difference === null
                                            ? '-'
                                            : formatCurrency(cashierShift.cash_difference)}
                                    </span>
                                </div>
                            </div>
                        </Card>

                        {canCloseShift && (
                            <Card>
                                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                                    {t('cashierShifts.closeShiftTitle')}
                                </h2>
                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                    {t('cashierShifts.closeShiftHint')}
                                </p>
                                <form onSubmit={handleCloseShift} className="mt-4 space-y-4">
                                    <Field
                                        label={t('cashierShifts.actualCash')}
                                        error={errors?.actual_cash}
                                    >
                                        <Input
                                            type="number"
                                            min="0"
                                            value={actualCash}
                                            onChange={(event) => setActualCash(event.target.value)}
                                        />
                                    </Field>
                                    <Field label={t('cashierShifts.closingNotes')}>
                                        <Textarea
                                            rows={4}
                                            value={closeNotes}
                                            onChange={(event) => setCloseNotes(event.target.value)}
                                            placeholder={t('common.labels.optional')}
                                        />
                                    </Field>
                                    {difference !== null && (
                                        <div
                                            className={`rounded-xl px-4 py-3 text-sm ${
                                                difference === 0
                                                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300'
                                                    : 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300'
                                            }`}
                                        >
                                            {t('cashierShifts.closingDifference', {
                                                amount: formatCurrency(difference),
                                            })}
                                        </div>
                                    )}
                                    <Button type="submit">
                                        <IconCashBanknote size={18} />
                                        <span>{t('cashierShifts.finalizeClosing')}</span>
                                    </Button>
                                </form>
                            </Card>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

Show.layout = (page) => <DashboardLayout children={page} />;

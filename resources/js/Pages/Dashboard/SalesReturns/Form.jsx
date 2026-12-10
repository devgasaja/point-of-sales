import { useEffect, useMemo } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import Card from '@/Components/UI/Card';
import Button from '@/Components/UI/Button';
import Checkbox from '@/Components/UI/Checkbox';
import Field from '@/Components/UI/Field';
import Input from '@/Components/UI/Input';
import Table from '@/Components/UI/Table';
import Textarea from '@/Components/UI/Textarea';
import Select from '@/Components/UI/Select';
import PageHeader from '@/Components/UI/PageHeader';
import { IconArrowLeft, IconCheck, IconDeviceFloppy } from '@tabler/icons-react';
import toast from 'react-hot-toast';
import Badge from '@/Components/UI/Badge';
import { formatCurrency, formatDateTime, formatWeight } from '@/Utils/format';
import { salesReturnStatus } from '@/Utils/status';
import { useTranslation } from 'react-i18next';

export default function SalesReturnForm({
    title,
    transaction,
    salesReturn = null,
    submitRoute,
    submitMethod = 'post',
    canEdit = true,
    canComplete = false,
    completeRoute = null,
}) {
    const { t } = useTranslation();
    const itemDefaults = useMemo(
        () =>
            transaction.details.map((detail) => ({
                transaction_detail_id: detail.id,
                qty_return: detail.draft_item?.qty_return ?? 0,
                return_reason: detail.draft_item?.return_reason ?? '',
                restock_to_inventory: detail.draft_item?.restock_to_inventory ?? true,
            })),
        [transaction.details],
    );

    const form = useForm({
        return_type:
            salesReturn?.return_type && transaction.customer
                ? salesReturn.return_type
                : 'refund_cash',
        notes: salesReturn?.notes ?? '',
        items: itemDefaults,
    });
    const { setData } = form;

    useEffect(() => {
        setData({
            return_type:
                salesReturn?.return_type && transaction.customer
                    ? salesReturn.return_type
                    : 'refund_cash',
            notes: salesReturn?.notes ?? '',
            items: itemDefaults,
        });
    }, [salesReturn, itemDefaults, setData, transaction.customer]);

    const itemStates = useMemo(() => {
        const itemMap = new Map(form.data.items.map((item) => [item.transaction_detail_id, item]));

        return transaction.details.map((detail) => {
            const current = itemMap.get(detail.id) ?? {
                qty_return: 0,
                return_reason: '',
                restock_to_inventory: true,
            };
            const qtyReturn = Number(current.qty_return || 0);
            // detail.price adalah total baris, bukan harga satuan.
            const lineQty = Math.max(1, Number(detail.qty || 0));
            const subtotal = Math.round(
                (Number(detail.price || 0) * qtyReturn) / lineQty,
            );

            return {
                ...detail,
                qty_return: qtyReturn,
                return_reason: current.return_reason || '',
                restock_to_inventory: Boolean(current.restock_to_inventory),
                subtotal,
            };
        });
    }, [form.data.items, transaction.details]);

    const summary = useMemo(() => {
        const selectedItems = itemStates.filter((item) => item.qty_return > 0);
        const totalItems = selectedItems.reduce((carry, item) => carry + item.qty_return, 0);
        const totalAmount = selectedItems.reduce((carry, item) => carry + item.subtotal, 0);
        const restockQty = selectedItems.reduce(
            (carry, item) => carry + (item.restock_to_inventory ? item.qty_return : 0),
            0,
        );

        let receivableAfter = null;
        let settlementAmount = 0;

        if (transaction.payment_method === 'pay_later' && transaction.receivable) {
            receivableAfter = Math.max(0, Number(transaction.receivable.total || 0) - totalAmount);
            settlementAmount = Math.max(
                0,
                Number(transaction.receivable.paid || 0) - receivableAfter,
            );
        } else if (transaction.payment_status === 'paid') {
            settlementAmount = totalAmount;
        }

        const effectiveReturnType =
            !transaction.customer && form.data.return_type === 'store_credit'
                ? 'refund_cash'
                : form.data.return_type;

        return {
            selectedItemsCount: selectedItems.length,
            totalItems,
            totalAmount,
            restockQty,
            receivableAfter,
            refundAmount: effectiveReturnType === 'refund_cash' ? settlementAmount : 0,
            creditedAmount: effectiveReturnType === 'store_credit' ? settlementAmount : 0,
            hasSelectedItems: selectedItems.length > 0,
        };
    }, [
        itemStates,
        form.data.return_type,
        transaction.customer,
        transaction.payment_method,
        transaction.payment_status,
        transaction.receivable,
    ]);

    const updateItem = (transactionDetailId, key, value) => {
        form.setData(
            'items',
            form.data.items.map((item) =>
                item.transaction_detail_id === transactionDetailId
                    ? { ...item, [key]: value }
                    : item,
            ),
        );
    };

    const submit = (event) => {
        event.preventDefault();

        form[submitMethod](submitRoute, {
            preserveScroll: true,
            onSuccess: () =>
                toast.success(
                    salesReturn
                        ? t('salesReturns.toasts.draftUpdated')
                        : t('salesReturns.toasts.draftCreated'),
                ),
            onError: () => toast.error(t('salesReturns.toasts.draftFailed')),
        });
    };

    const complete = () => {
        router.post(
            completeRoute,
            {},
            {
                preserveScroll: true,
                onSuccess: () => toast.success(t('salesReturns.toasts.completed')),
                onError: () => toast.error(t('salesReturns.toasts.completeFailed')),
            },
        );
    };

    return (
        <>
            <Head title={title} />

            <div className="space-y-4">
                <Link
                    href={
                        salesReturn ? route('sales-returns.index') : route('transactions.history')
                    }
                    className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600"
                >
                    <IconArrowLeft size={16} />
                    {salesReturn ? t('salesReturns.backToReturns') : t('salesReturns.backToHistory')}
                </Link>
                <PageHeader
                    title={title}
                    description={t('salesReturns.headDescription', {
                        invoice: transaction.invoice,
                        date: formatDateTime(transaction.created_at, {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                        }),
                    })}
                    actions={
                        salesReturn && (
                            <div className="flex items-center gap-2">
                                <Badge tone={salesReturnStatus[salesReturn.status]?.tone}>
                                    {salesReturnStatus[salesReturn.status]?.label ??
                                        salesReturn.status}
                                </Badge>
                                {salesReturn.completed_at && (
                                    <span className="text-xs text-slate-500 dark:text-slate-400">
                                        {formatDateTime(salesReturn.completed_at, {
                                            dateStyle: 'medium',
                                            timeStyle: 'short',
                                        })}
                                    </span>
                                )}
                            </div>
                        )
                    }
                />

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <InfoCard label={t('common.labels.customer')} value={transaction.customer?.name || 'Umum'} />
                    <InfoCard
                        label={t('salesReturns.paymentMethod')}
                        value={transaction.payment_method?.replaceAll('_', ' ').toUpperCase()}
                    />
                    <InfoCard
                        label={t('salesReturns.totalTransaction')}
                        value={formatCurrency(transaction.grand_total)}
                    />
                    <InfoCard label={t('salesReturns.returnAmount')} value={formatCurrency(summary.totalAmount)} />
                </div>

                <form onSubmit={submit} className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
                    <Card>
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                                {t('salesReturns.itemsTitle')}
                            </h2>
                            {canEdit && (
                                <Button type="submit" disabled={form.processing}>
                                    <IconDeviceFloppy size={18} />
                                    {salesReturn ? t('salesReturns.saveDraft') : t('salesReturns.createDraft')}
                                </Button>
                            )}
                        </div>

                        <Table density="sm" className="mt-4">
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th>{t('common.labels.product')}</Table.Th>
                                    <Table.Th>{t('salesReturns.qtyBought')}</Table.Th>
                                    <Table.Th>{t('salesReturns.alreadyReturned')}</Table.Th>
                                    <Table.Th>{t('common.labels.remaining')}</Table.Th>
                                    <Table.Th>{t('salesReturns.qtyReturn')}</Table.Th>
                                    <Table.Th>{t('salesReturns.reason')}</Table.Th>
                                    <Table.Th>{t('salesReturns.restock')}</Table.Th>
                                    <Table.Th>{t('common.labels.subtotal')}</Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {itemStates.map((item) => (
                                    <Table.Tr key={item.id}>
                                        <Table.Td>
                                            <div>
                                                <p className="font-medium text-slate-800 dark:text-slate-100">
                                                    {item.product?.title || '-'}
                                                </p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    {item.product?.barcode ||
                                                        item.product?.sku ||
                                                        '-'}
                                                </p>
                                            </div>
                                        </Table.Td>
                                        <Table.Td>
                                            {item.is_weighted ? formatWeight(item.qty) : item.qty}
                                        </Table.Td>
                                        <Table.Td>
                                            {item.is_weighted
                                                ? formatWeight(item.returned_completed_qty)
                                                : item.returned_completed_qty}
                                        </Table.Td>
                                        <Table.Td>
                                            {item.is_weighted
                                                ? formatWeight(item.remaining_returnable_qty)
                                                : item.remaining_returnable_qty}
                                        </Table.Td>
                                        <Table.Td>
                                            <Input
                                                type="number"
                                                min="0"
                                                max={item.remaining_returnable_qty}
                                                aria-label={`Qty retur ${item.product?.title || ''}`}
                                                value={item.qty_return}
                                                disabled={!canEdit}
                                                onChange={(event) =>
                                                    updateItem(
                                                        item.id,
                                                        'qty_return',
                                                        event.target.value,
                                                    )
                                                }
                                                className="w-24"
                                            />
                                            {item.is_weighted && (
                                                <span className="ml-1 text-xs text-slate-500">
                                                    gram
                                                </span>
                                            )}
                                        </Table.Td>
                                        <Table.Td>
                                            <Input
                                                type="text"
                                                aria-label={`Alasan retur ${item.product?.title || ''}`}
                                                value={item.return_reason}
                                                disabled={!canEdit}
                                                onChange={(event) =>
                                                    updateItem(
                                                        item.id,
                                                        'return_reason',
                                                        event.target.value,
                                                    )
                                                }
                                                placeholder={t('salesReturns.reasonPlaceholder')}
                                                className="min-w-48"
                                            />
                                        </Table.Td>
                                        <Table.Td>
                                            <Checkbox
                                                checked={item.restock_to_inventory}
                                                disabled={!canEdit}
                                                onChange={(event) =>
                                                    updateItem(
                                                        item.id,
                                                        'restock_to_inventory',
                                                        event.target.checked,
                                                    )
                                                }
                                            />
                                        </Table.Td>
                                        <Table.Td>{formatCurrency(item.subtotal)}</Table.Td>
                                    </Table.Tr>
                                ))}
                            </Table.Tbody>
                        </Table>

                        {form.errors.items && (
                            <p className="mt-3 text-sm text-danger-600">{form.errors.items}</p>
                        )}
                    </Card>

                    <div className="space-y-4">
                        <Card>
                            <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
                                {t('salesReturns.settlementTitle')}
                            </h2>

                            <div className="space-y-4">
                                <div>
                                    <Field label={t('salesReturns.settlementMethod')}>
                                        <Select
                                            id="return_type"
                                            value={form.data.return_type}
                                            disabled={!canEdit || !transaction.customer}
                                            onChange={(event) =>
                                                form.setData('return_type', event.target.value)
                                            }
                                        >
                                            <option value="refund_cash">{t('salesReturns.cashRefund')}</option>
                                            {transaction.customer && (
                                                <option value="store_credit">
                                                    {t('salesReturns.storeCredit')}
                                                </option>
                                            )}
                                        </Select>
                                    </Field>
                                    {!transaction.customer && (
                                        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                                            {t('salesReturns.noCustomerNote')}
                                        </p>
                                    )}
                                    {transaction.payment_method === 'split' && (
                                        <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
                                            {t('salesReturns.splitNote')}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <Field label={t('common.labels.note')}>
                                        <Textarea
                                            id="return_notes"
                                            rows={4}
                                            value={form.data.notes}
                                            disabled={!canEdit}
                                            onChange={(event) =>
                                                form.setData('notes', event.target.value)
                                            }
                                            placeholder={t('salesReturns.notesPlaceholder')}
                                        />
                                    </Field>
                                </div>
                            </div>
                        </Card>

                        <Card>
                            <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
                                {t('salesReturns.previewTitle')}
                            </h2>

                            <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
                                <PreviewRow
                                    label={t('salesReturns.selectedItemsLabel')}
                                    value={t('salesReturns.selectedItemsValue', { count: summary.selectedItemsCount })}
                                />
                                <PreviewRow
                                    label={t('salesReturns.totalQtyLabel')}
                                    value={t('salesReturns.totalQtyValue', { count: summary.totalItems })}
                                />
                                <PreviewRow
                                    label={t('salesReturns.restockLabel')}
                                    value={t('salesReturns.restockValue', { count: summary.restockQty })}
                                />
                                <PreviewRow
                                    label={t('salesReturns.refund')}
                                    value={formatCurrency(summary.refundAmount)}
                                />
                                <PreviewRow
                                    label={t('salesReturns.storeBalance')}
                                    value={formatCurrency(summary.creditedAmount)}
                                />
                                {transaction.receivable && (
                                    <>
                                        <PreviewRow
                                            label={t('salesReturns.receivableNow')}
                                            value={formatCurrency(transaction.receivable.total)}
                                        />
                                        <PreviewRow
                                            label={t('salesReturns.receivableAfter')}
                                            value={formatCurrency(summary.receivableAfter ?? 0)}
                                        />
                                    </>
                                )}
                                <PreviewRow
                                    label={t('salesReturns.returnAmountLower')}
                                    value={formatCurrency(summary.totalAmount)}
                                    strong
                                />
                            </div>

                            {canComplete && (
                                <div className="mt-5">
                                    <Button
                                        type="button"
                                        fullWidth
                                        className="bg-success-500 text-white hover:bg-success-600 disabled:opacity-50"
                                        onClick={complete}
                                        disabled={
                                            !summary.hasSelectedItems ||
                                            form.processing ||
                                            form.isDirty
                                        }
                                    >
                                        <IconCheck size={18} />
                                        {t('salesReturns.completeAction')}
                                    </Button>
                                    {form.isDirty && (
                                        <p className="mt-2 text-xs text-warning-600">
                                            {t('salesReturns.draftFirstNote')}
                                        </p>
                                    )}
                                </div>
                            )}
                        </Card>
                    </div>
                </form>
            </div>
        </>
    );
}

function InfoCard({ label, value }) {
    return (
        <Card>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {label}
            </p>
            <p className="mt-2 text-lg font-semibold text-slate-900 dark:text-white">{value}</p>
        </Card>
    );
}

function PreviewRow({ label, value, strong = false }) {
    return (
        <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500 dark:text-slate-400">{label}</span>
            <span
                className={
                    strong
                        ? 'font-semibold text-slate-900 dark:text-white'
                        : 'font-medium text-slate-800 dark:text-slate-200'
                }
            >
                {value}
            </span>
        </div>
    );
}

SalesReturnForm.layout = (page) => <DashboardLayout children={page} />;

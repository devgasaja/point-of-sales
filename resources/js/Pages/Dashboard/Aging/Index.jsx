import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, usePage } from "@inertiajs/react";
import Card from "@/Components/UI/Card";
import PageHeader from "@/Components/UI/PageHeader";
import Badge from "@/Components/UI/Badge";
import { agingBucketStatus, statusMeta } from "@/Utils/status";
import { formatCurrency } from "@/Utils/format";
import {
    IconAlertTriangle,
    IconClock,
    IconReceipt,
    IconTruck,
} from "@tabler/icons-react";

export default function AgingIndex() {
    const { payableAgingSummary, receivableAgingSummary, payableNotifications, receivableNotifications } = usePage().props;

    const payableTotalOutstanding = payableAgingSummary?.reduce((s, b) => s + (b.remaining || 0), 0) || 0;
    const receivableTotalOutstanding = receivableAgingSummary?.reduce((s, b) => s + (b.remaining || 0), 0) || 0;

    const payablesDueSoon = payableNotifications?.length || 0;
    const receivablesDueSoon = receivableNotifications?.length || 0;

    const overdueTotal = (summary) =>
        (summary?.find((b) => b.bucket === "90+")?.remaining || 0) +
        (summary?.find((b) => b.bucket === "61-90")?.remaining || 0);

    const summaryCards = [
        {
            label: "Total Hutang",
            value: payableTotalOutstanding,
            hint: `${payablesDueSoon} akan jatuh tempo`,
            icon: IconTruck,
            tone: "bg-rose-50 text-rose-500 dark:bg-rose-950/30",
            valueClass: "text-slate-900 dark:text-white",
        },
        {
            label: "Total Piutang",
            value: receivableTotalOutstanding,
            hint: `${receivablesDueSoon} akan jatuh tempo`,
            icon: IconReceipt,
            tone: "bg-primary-50 text-primary-500 dark:bg-primary-950/30",
            valueClass: "text-slate-900 dark:text-white",
        },
        {
            label: "Hutang Overdue",
            value: overdueTotal(payableAgingSummary),
            hint: "61+ hari",
            icon: IconAlertTriangle,
            tone: "bg-amber-50 text-amber-500 dark:bg-amber-950/30",
            valueClass: "text-amber-600 dark:text-amber-400",
        },
        {
            label: "Piutang Overdue",
            value: overdueTotal(receivableAgingSummary),
            hint: "61+ hari",
            icon: IconReceipt,
            tone: "bg-rose-50 text-rose-500 dark:bg-rose-950/30",
            valueClass: "text-rose-600 dark:text-rose-400",
        },
    ];

    return (
        <>
            <Head title="Aging & Pengingat" />
            <PageHeader
                title="Aging & Pengingat"
                description="Ringkasan piutang dan hutang berdasarkan aging bucket, plus pengingat jatuh tempo."
            />

            <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
                {summaryCards.map(({ label, value, hint, icon: Icon, tone, valueClass }) => (
                    <Card key={label}>
                        <div className="mb-3 flex items-center gap-2">
                            <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tone}`}>
                                <Icon size={18} aria-hidden="true" />
                            </span>
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                {label}
                            </p>
                        </div>
                        <p className={`text-2xl font-bold ${valueClass}`}>{formatCurrency(value)}</p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>
                    </Card>
                ))}
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {/* Payable Aging */}
                <Card
                    density="comfortable"
                    title="Aging Hutang Supplier"
                    icon={<IconTruck size={18} />}
                    footer={
                        payableNotifications?.length > 0 ? null : (
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                Tidak ada hutang yang mendekati jatuh tempo.
                            </p>
                        )
                    }
                >
                    <div className="mb-5 space-y-2.5">
                        {payableAgingSummary?.length ? (
                            payableAgingSummary.map((bucket) => {
                                const meta = statusMeta(agingBucketStatus, bucket.bucket);

                                return (
                                    <div key={bucket.bucket} className="flex items-center justify-between gap-3">
                                        <Badge tone={meta.tone}>{meta.label}</Badge>
                                        <div className="text-right">
                                            <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                                {formatCurrency(bucket.remaining)}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {bucket.count} nota
                                            </p>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                                Belum ada data aging hutang.
                            </p>
                        )}
                    </div>

                    {payableNotifications?.length > 0 && (
                        <div>
                            <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                <IconClock size={14} className="text-warning-500" />
                                Akan Jatuh Tempo
                            </h3>
                            <div className="space-y-2">
                                {payableNotifications.map((item) => (
                                    <Link
                                        key={item.id}
                                        href={route("payables.show", item.id)}
                                        className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:border-slate-800 dark:hover:bg-slate-800/50"
                                    >
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                                                {item.title}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">{item.time}</p>
                                        </div>
                                        <p className="shrink-0 text-sm font-semibold text-warning-600 dark:text-warning-400">
                                            {item.subtitle}
                                        </p>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )}
                </Card>

                {/* Receivable Aging */}
                <Card
                    density="comfortable"
                    title="Aging Piutang Pelanggan"
                    icon={<IconReceipt size={18} />}
                    footer={
                        receivableNotifications?.length > 0 ? null : (
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                Tidak ada piutang yang mendekati jatuh tempo.
                            </p>
                        )
                    }
                >
                    <div className="mb-5 space-y-2.5">
                        {receivableAgingSummary?.length ? (
                            receivableAgingSummary.map((bucket) => {
                                const meta = statusMeta(agingBucketStatus, bucket.bucket);

                                return (
                                    <div key={bucket.bucket} className="flex items-center justify-between gap-3">
                                        <Badge tone={meta.tone}>{meta.label}</Badge>
                                        <div className="text-right">
                                            <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                                {formatCurrency(bucket.remaining)}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {bucket.count} nota
                                            </p>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                                Belum ada data aging piutang.
                            </p>
                        )}
                    </div>

                    {receivableNotifications?.length > 0 && (
                        <div>
                            <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                <IconClock size={14} className="text-warning-500" />
                                Akan Jatuh Tempo
                            </h3>
                            <div className="space-y-2">
                                {receivableNotifications.map((item) => (
                                    <Link
                                        key={item.id}
                                        href={route("receivables.show", item.id)}
                                        className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:border-slate-800 dark:hover:bg-slate-800/50"
                                    >
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                                                {item.title}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">{item.time}</p>
                                        </div>
                                        <p className="shrink-0 text-sm font-semibold text-warning-600 dark:text-warning-400">
                                            {item.subtitle}
                                        </p>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )}
                </Card>
            </div>
        </>
    );
}

AgingIndex.layout = (page) => <DashboardLayout children={page} />;

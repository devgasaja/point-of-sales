import { IconUserStar, IconX } from "@tabler/icons-react";

/**
 * Pemilih salesman untuk layar kasir.
 * Opsional: transaksi tanpa salesman tetap sah (penjualan langsung di kasir).
 */
export default function SalesmanSelect({
    salesmen = [],
    selected,
    onSelect,
    label = "Salesman",
    error,
}) {
    return (
        <div className="w-full min-w-0">
            {label && (
                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    {label}
                </label>
            )}

            <div className="flex items-center gap-2">
                <div className="relative min-w-0 flex-1">
                    <IconUserStar
                        size={16}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <select
                        className={`h-10 w-full appearance-none rounded-lg border bg-white pl-9 pr-8 text-sm text-slate-800 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:bg-slate-900 dark:text-slate-200 ${
                            error
                                ? "border-danger-500"
                                : "border-slate-200 dark:border-slate-700"
                        }`}
                        value={selected?.id ?? ""}
                        onChange={(e) => {
                            const id = Number(e.target.value);
                            const found =
                                salesmen.find((s) => s.id === id) ?? null;
                            onSelect(found);
                        }}
                        aria-label="Pilih salesman"
                    >
                        <option value="">Tanpa salesman</option>
                        {salesmen.map((salesman) => (
                            <option key={salesman.id} value={salesman.id}>
                                {salesman.name} ({salesman.code})
                            </option>
                        ))}
                    </select>
                </div>

                {selected && (
                    <button
                        type="button"
                        onClick={() => onSelect(null)}
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                        title="Kosongkan salesman"
                    >
                        <IconX size={16} />
                    </button>
                )}
            </div>

            {error && <p className="mt-1 text-xs text-danger-500">{error}</p>}
        </div>
    );
}

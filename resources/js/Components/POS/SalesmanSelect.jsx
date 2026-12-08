import { IconUserStar, IconX } from "@tabler/icons-react";
import { IconButton } from "@/Components/UI/Button";
import Select from "@/Components/UI/Select";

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
                        className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-slate-400"
                    />
                    <Select
                        className="pl-9"
                        size="md"
                        invalid={Boolean(error)}
                        value={selected?.id ?? ""}
                        onChange={(event) => {
                            const id = Number(event.target.value);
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
                    </Select>
                </div>

                {selected && (
                    <IconButton
                        label="Kosongkan salesman"
                        variant="secondary"
                        size="lg"
                        onClick={() => onSelect(null)}
                        title="Kosongkan salesman"
                    >
                        <IconX size={16} />
                    </IconButton>
                )}
            </div>

            {error && <p className="mt-1 text-xs text-danger-500">{error}</p>}
        </div>
    );
}

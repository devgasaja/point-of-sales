import { useEffect, useMemo, useState } from "react";
import Modal from "@/Components/UI/Modal";
import Button from "@/Components/UI/Button";
import Input from "@/Components/UI/Input";
import Label from "@/Components/UI/Label";
import { formatCurrency } from "@/Utils/format";
import { IconScale } from "@tabler/icons-react";

/**
 * Kalkulator produk timbang (curah) di POS.
 *
 * Kasir memasukkan berat dalam gram, bukan jumlah pcs, lalu sistem menghitung
 * harga berdasarkan harga jual per kilogram.
 *
 * Kolom `carts.qty` bertipe INTEGER, jadi berat dikirim sebagai **gram utuh**
 * (250), bukan pecahan kilogram (0,25). Ini menjaga jalur transaksi inti tidak
 * berubah: stok berkurang 250 gram dan harga per gram dihitung di server.
 */
export default function WeightCalculatorModal({
    open,
    product,
    presets = [],
    pricePerKg = 0,
    unitId = null,
    onClose,
    onConfirm,
    processing = false,
}) {
    const [grams, setGrams] = useState("");

    useEffect(() => {
        if (open) setGrams("");
    }, [open, product?.id]);

    const gramsValue = Number(grams) || 0;

    // Harga dihitung per gram agar tidak ada pembulatan dini ke rupiah.
    const total = useMemo(
        () => Math.round((gramsValue / 1000) * Number(pricePerKg || 0)),
        [gramsValue, pricePerKg]
    );

    const kilograms = useMemo(() => Number((gramsValue / 1000).toFixed(3)), [gramsValue]);

    const isValid = gramsValue > 0 && gramsValue <= 100000;

    const submit = () => {
        if (!isValid || processing) return;
        onConfirm?.({ product, grams: gramsValue, kilograms, total, unitId });

    };

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={`Timbang ${product?.title ?? ""}`}
            size="md"
        >
            <div className="space-y-4">
                <p className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                    <IconScale size={18} aria-hidden="true" />
                    Harga {formatCurrency(pricePerKg)} / kg
                </p>

                <div>
                    <Label htmlFor="weight-grams">Berat (gram)</Label>
                    <Input
                        id="weight-grams"
                        type="number"
                        min="1"
                        max="100000"
                        value={grams}
                        onChange={(e) => setGrams(e.target.value)}
                        autoFocus
                        placeholder="Contoh: 250"
                    />
                </div>

                {presets.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                        {presets.map((preset) => (
                            <Button
                                key={preset}
                                type="button"
                                variant={Number(grams) === Number(preset) ? "primary" : "secondary"}
                                onClick={() => setGrams(String(preset))}
                            >
                                {preset} g
                            </Button>
                        ))}
                    </div>
                )}

                <div className="rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-800">
                    <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-400">Berat</span>
                        <span className="font-medium">{kilograms} kg</span>
                    </div>
                    <div className="mt-1 flex justify-between text-base">
                        <span className="text-slate-500 dark:text-slate-400">Total</span>
                        <span className="font-semibold">{formatCurrency(total)}</span>
                    </div>
                </div>

                {grams !== "" && !isValid && (
                    <p className="text-sm text-red-600">
                        Berat harus antara 1 gram dan 100 kg.
                    </p>
                )}

                <div className="flex justify-end gap-2">
                    <Button type="button" variant="secondary" onClick={onClose}>
                        Batal
                    </Button>
                    <Button type="button" disabled={!isValid || processing} onClick={submit}>
                        {processing ? "Menambahkan..." : "Tambahkan"}
                    </Button>
                </div>
            </div>
        </Modal>
    );
}

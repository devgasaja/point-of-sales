import { useState } from "react";
import { router } from "@inertiajs/react";
import Button from "@/Components/UI/Button";
import Input from "@/Components/UI/Input";
import Label from "@/Components/UI/Label";
import Switch from "@/Components/UI/Switch";
import toast from "react-hot-toast";

/**
 * Pengaturan produk timbang (curah).
 *
 * Harga jual produk timbang dibaca per kilogram, sedangkan kasir memasukkan
 * gram — perbedaan satuan ini sengaja ditulis di UI agar tidak salah tafsir.
 */
export default function WeightForm({ product, onDone }) {
    const [isWeighted, setIsWeighted] = useState(!!product.is_weighted);
    const [presets, setPresets] = useState(
        (product.weight_presets || [250, 500, 1000]).join(", "),
    );
    const [processing, setProcessing] = useState(false);

    const submit = () => {
        setProcessing(true);

        router.put(
            route("product-variants.weight", product.id),
            {
                is_weighted: isWeighted,
                weight_presets: presets
                    .split(",")
                    .map((value) => value.trim())
                    .filter(Boolean)
                    .map(Number),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success("Pengaturan produk timbang disimpan.");
                    onDone?.();
                },
                onError: () => toast.error("Gagal menyimpan pengaturan."),
                onFinish: () => setProcessing(false),
            },
        );
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 p-4 dark:border-slate-700">
                <div>
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                        Jual per berat (curah)
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Harga jual dibaca per kilogram. Kasir memasukkan gram.
                    </p>
                </div>
                <Switch
                    checked={isWeighted}
                    onChange={(e) => setIsWeighted(e.target.checked)}
                    label="Jual per berat"
                />
            </div>

            {isWeighted && (
                <div>
                    <Label>Preset berat (gram)</Label>
                    <Input
                        value={presets}
                        onChange={(e) => setPresets(e.target.value)}
                        placeholder="250, 500, 1000"
                    />
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Pisahkan dengan koma. Muncul sebagai tombol cepat di POS.
                    </p>
                </div>
            )}

            <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" onClick={onDone}>
                    Batal
                </Button>
                <Button type="button" disabled={processing} onClick={submit}>
                    {processing ? "Menyimpan..." : "Simpan"}
                </Button>
            </div>
        </div>
    );
}

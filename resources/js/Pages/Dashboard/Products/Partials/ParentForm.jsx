import { useState } from "react";
import { router } from "@inertiajs/react";
import Button from "@/Components/UI/Button";
import Card from "@/Components/UI/Card";
import Input from "@/Components/UI/Input";
import Label from "@/Components/UI/Label";
import Select from "@/Components/UI/Select";
import toast from "react-hot-toast";
import VariantRows from "./VariantRows";

const emptyVariant = () => ({
    variant_name: "",
    sku: "",
    barcode: "",
    sell_price: "",
});

/**
 * Form induk varian + daftar variannya.
 *
 * Induk tidak menyimpan stok: stok hidup di setiap varian, jadi form ini
 * sengaja tidak punya kolom stok. Stok diisi lewat penerimaan barang/opname.
 */
export default function ParentForm({ categoryOptions, onCancel, onDone }) {
    const [title, setTitle] = useState("");
    const [sku, setSku] = useState("");
    const [categoryId, setCategoryId] = useState("");
    const [variants, setVariants] = useState([emptyVariant()]);
    const [errors, setErrors] = useState({});
    const [processing, setProcessing] = useState(false);

    const updateVariant = (index, key, value) => {
        setVariants((rows) =>
            rows.map((row, i) => (i === index ? { ...row, [key]: value } : row)),
        );
    };

    const submit = (event) => {
        event.preventDefault();
        setProcessing(true);
        setErrors({});

        router.post(
            route("product-variants.store"),
            {
                title,
                sku,
                category_id: categoryId,
                variants: variants.filter((v) => v.variant_name && v.sku),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success("Produk varian berhasil dibuat.");
                    onDone?.();
                },
                onError: (err) => {
                    setErrors(err);
                    toast.error("Periksa kembali isian varian.");
                },
                onFinish: () => setProcessing(false),
            },
        );
    };

    const errorText = (key) =>
        errors[key] ? (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors[key]}</p>
        ) : null;

    return (
        <Card className="mb-6">
            <form onSubmit={submit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <Label required>Nama Produk Induk</Label>
                        <Input
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="cth. Indomie"
                            error={!!errors.title}
                        />
                        {errorText("title")}
                    </div>
                    <div>
                        <Label required>SKU Induk</Label>
                        <Input
                            value={sku}
                            onChange={(e) => setSku(e.target.value)}
                            placeholder="cth. IDM-001"
                            error={!!errors.sku}
                        />
                        {errorText("sku")}
                    </div>
                    <div className="sm:col-span-2">
                        <Label required>Kategori</Label>
                        <Select
                            value={categoryId}
                            onChange={(e) => setCategoryId(e.target.value)}
                        >
                            <option value="">Pilih kategori</option>
                            {categoryOptions.map((category) => (
                                <option key={category.id} value={category.id}>
                                    {category.name}
                                </option>
                            ))}
                        </Select>
                    </div>
                </div>

                <VariantRows
                    variants={variants}
                    errors={errors}
                    onChange={updateVariant}
                    onAdd={() => setVariants((rows) => [...rows, emptyVariant()])}
                    onRemove={(index) =>
                        setVariants((rows) => rows.filter((_, i) => i !== index))
                    }
                />

                <div className="flex justify-end gap-2">
                    <Button type="button" variant="secondary" onClick={onCancel}>
                        Batal
                    </Button>
                    <Button type="submit" disabled={processing}>
                        {processing ? "Menyimpan..." : "Simpan Produk Varian"}
                    </Button>
                </div>
            </form>
        </Card>
    );
}

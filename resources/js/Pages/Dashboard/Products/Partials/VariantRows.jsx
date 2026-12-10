import Button, { IconButton } from "@/Components/UI/Button";
import Input from "@/Components/UI/Input";
import Label from "@/Components/UI/Label";
import { IconCirclePlus, IconTrash } from "@tabler/icons-react";

/**
 * Baris-baris varian di dalam form induk.
 *
 * Dipisah agar ParentForm tetap ringkas: tiap baris punya 4 kolom isian dan
 * bisa ditambah/dihapus tanpa mengganggu state induk.
 */
export default function VariantRows({ variants, errors, onChange, onAdd, onRemove }) {
    return (
        <div>
            <div className="mb-2 flex items-center justify-between">
                <Label required>Daftar Varian</Label>
                <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={onAdd}
                >
                    <IconCirclePlus size={16} aria-hidden="true" />
                    Tambah Varian
                </Button>
            </div>

            <div className="space-y-3">
                {variants.map((variant, index) => (
                    <div
                        key={index}
                        className="grid gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-5 dark:border-slate-700"
                    >
                        <Input
                            value={variant.variant_name}
                            onChange={(e) => onChange(index, "variant_name", e.target.value)}
                            placeholder="Nama varian (Goreng)"
                            aria-label={`Nama varian ${index + 1}`}
                        />
                        <Input
                            value={variant.sku}
                            onChange={(e) => onChange(index, "sku", e.target.value)}
                            placeholder="SKU"
                            aria-label={`SKU varian ${index + 1}`}
                        />
                        <Input
                            value={variant.barcode}
                            onChange={(e) => onChange(index, "barcode", e.target.value)}
                            placeholder="Barcode"
                            aria-label={`Barcode varian ${index + 1}`}
                        />
                        <Input
                            type="number"
                            value={variant.sell_price}
                            onChange={(e) => onChange(index, "sell_price", e.target.value)}
                            placeholder="Harga jual"
                            aria-label={`Harga jual varian ${index + 1}`}
                        />
                        <div className="flex items-center justify-end">
                            <IconButton
                                type="button"
                                variant="danger"
                                label={`Hapus varian ${index + 1}`}
                                disabled={variants.length === 1}
                                onClick={() => onRemove(index)}
                            >
                                <IconTrash size={16} aria-hidden="true" />
                            </IconButton>
                        </div>
                        {errors[`variants.${index}.sku`] && (
                            <p className="text-xs text-red-600 sm:col-span-5 dark:text-red-400">
                                {errors[`variants.${index}.sku`]}
                            </p>
                        )}
                        {errors[`variants.${index}.barcode`] && (
                            <p className="text-xs text-red-600 sm:col-span-5 dark:text-red-400">
                                {errors[`variants.${index}.barcode`]}
                            </p>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}

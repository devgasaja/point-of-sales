import Button from "@/Components/UI/Button";
import EmptyState from "@/Components/UI/EmptyState";
import Table from "@/Components/UI/Table";
import { formatCurrency } from "@/Utils/format";
import { IconStack2, IconWeight } from "@tabler/icons-react";

function SectionTitle({ icon, children }) {
    return (
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
            {icon}
            {children}
        </h2>
    );
}

/**
 * Daftar produk induk varian, satu kartu per induk.
 *
 * Induk ditampilkan tanpa stok karena stok hanya hidup di varian.
 */
export function ParentList({ parents }) {
    return (
        <section className="mb-8">
            <SectionTitle icon={<IconStack2 size={18} aria-hidden="true" />}>
                Produk Varian
            </SectionTitle>

            {parents.length === 0 ? (
                <EmptyState
                    icon={IconStack2}
                    title="Belum ada produk varian"
                    description="Buat produk induk dengan beberapa varian, mis. Indomie Goreng dan Soto."
                />
            ) : (
                <div className="space-y-4">
                    {parents.map((parent) => (
                        <Table.Card
                            key={parent.id}
                            title={parent.title}
                            description={`${parent.variants.length} varian · SKU ${parent.sku}`}
                        >
                            <Table density="sm">
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th>Varian</Table.Th>
                                        <Table.Th>SKU</Table.Th>
                                        <Table.Th>Barcode</Table.Th>
                                        <Table.Th className="text-right">Harga Jual</Table.Th>
                                    </Table.Tr>
                                </Table.Thead>
                                <Table.Tbody>
                                    {parent.variants.map((variant) => (
                                        <Table.Tr key={variant.id}>
                                            <Table.Td>{variant.variant_name}</Table.Td>
                                            <Table.Td>{variant.sku}</Table.Td>
                                            <Table.Td>{variant.barcode || "—"}</Table.Td>
                                            <Table.Td className="text-right">
                                                {formatCurrency(variant.sell_price)}
                                            </Table.Td>
                                        </Table.Tr>
                                    ))}
                                </Table.Tbody>
                            </Table>
                        </Table.Card>
                    ))}
                </div>
            )}
        </section>
    );
}

/**
 * Daftar produk timbang dengan harga per kilogram.
 */
export function WeightedList({ weighted, onConfigure }) {
    return (
        <section>
            <SectionTitle icon={<IconWeight size={18} aria-hidden="true" />}>
                Produk Timbang (Curah)
            </SectionTitle>

            {weighted.length === 0 ? (
                <EmptyState
                    icon={IconWeight}
                    title="Belum ada produk timbang"
                    description="Aktifkan produk timbang dari daftar produk untuk menjual beras, gula, atau cabai curah."
                />
            ) : (
                <Table.Card>
                    <Table density="sm">
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>Produk</Table.Th>
                                <Table.Th className="text-right">Harga / kg</Table.Th>
                                <Table.Th>Preset Berat (gram)</Table.Th>
                                <Table.Th />
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {weighted.map((product) => (
                                <Table.Tr key={product.id}>
                                    <Table.Td>{product.title}</Table.Td>
                                    <Table.Td className="text-right">
                                        {formatCurrency(product.sell_price)}
                                    </Table.Td>
                                    <Table.Td>
                                        {(product.weight_presets || []).join(", ") ||
                                            "250, 500, 1000"}
                                    </Table.Td>
                                    <Table.Td className="text-right">
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            onClick={() => onConfigure(product)}
                                        >
                                            Atur
                                        </Button>
                                    </Table.Td>
                                </Table.Tr>
                            ))}
                        </Table.Tbody>
                    </Table>
                </Table.Card>
            )}
        </section>
    );
}

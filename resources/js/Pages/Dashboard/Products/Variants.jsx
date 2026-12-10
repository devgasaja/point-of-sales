import { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head } from "@inertiajs/react";
import Button from "@/Components/UI/Button";
import Modal from "@/Components/UI/Modal";
import PageHeader from "@/Components/UI/PageHeader";
import { IconCirclePlus } from "@tabler/icons-react";
import ParentForm from "./Partials/ParentForm";
import WeightForm from "./Partials/WeightForm";
import { ParentList, WeightedList } from "./Partials/VariantLists";

/**
 * Halaman varian produk + produk timbang.
 *
 * Dua kebutuhan segmen minimarket (varian) dan grosir (curah) sengaja
 * digabung di satu layar karena keduanya mengatur cara produk dijual, bukan
 * stoknya.
 */
export default function Variants({ parents = [], weighted = [], categories = [] }) {
    const [showParentForm, setShowParentForm] = useState(false);
    const [weightTarget, setWeightTarget] = useState(null);

    return (
        <DashboardLayout>
            <Head title="Varian & Produk Timbang" />

            <PageHeader
                title="Varian & Produk Timbang"
                description="Kelola varian produk minimarket dan produk curah yang dijual per berat."
                actions={
                    <Button onClick={() => setShowParentForm(true)}>
                        <IconCirclePlus size={18} aria-hidden="true" />
                        Produk Varian Baru
                    </Button>
                }
            />

            {showParentForm && (
                <ParentForm
                    categoryOptions={categories}
                    onCancel={() => setShowParentForm(false)}
                    onDone={() => setShowParentForm(false)}
                />
            )}

            <ParentList parents={parents} />

            <WeightedList weighted={weighted} onConfigure={setWeightTarget} />

            <Modal
                open={!!weightTarget}
                onClose={() => setWeightTarget(null)}
                title="Pengaturan Produk Timbang"
                size="lg"
            >
                {weightTarget && (
                    <WeightForm
                        product={weightTarget}
                        onDone={() => setWeightTarget(null)}
                    />
                )}
            </Modal>
        </DashboardLayout>
    );
}

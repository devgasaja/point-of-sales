import { useCallback, useRef, useState } from "react";
import { router } from "@inertiajs/react";
import toast from "react-hot-toast";
import useBarcodeScanner from "@/Hooks/useBarcodeScanner";
import { addToCart, destroyCart, updateCart } from "@/Services/transactions";

/**
 * POS cart mutations.
 *
 * Every mutation is sent over XHR and the cart is re-hydrated from the JSON
 * payload the server returns (`onCartState`). This avoids a full Inertia visit
 * per scan, which used to reload all page props and made the cart feel slow.
 *
 * `applyOptimistic` lets the caller update the cart locally *before* the
 * request resolves, so the cashier sees the item instantly. The server payload
 * then reconciles prices/promos/stock.
 */
export default function usePosCart({ products, carts, onCartState, applyOptimistic }) {
    const [addingProductId, setAddingProductId] = useState(null);
    const [removingItemId, setRemovingItemId] = useState(null);
    const [modifierTarget, setModifierTarget] = useState(null);
    const [weightTarget, setWeightTarget] = useState(null);
    const [updatingCartId, setUpdatingCartId] = useState(null);
    const [isHolding, setIsHolding] = useState(false);

    const hydrate = useCallback(
        (response) => {
            const state = response?.data?.data;
            if (state && typeof onCartState === "function") {
                onCartState(state);
            }
            return state;
        },
        [onCartState]
    );

    // Keep the latest handler in a ref so the barcode listener is registered
    // once and never re-binds while the cashier is scanning.
    const scanHandlerRef = useRef(null);
    scanHandlerRef.current = (barcode) => {
        const product = products.find(
            (p) => p.barcode?.toLowerCase() === barcode.toLowerCase()
        );

        if (!product) {
            toast.error(`Produk tidak ditemukan: ${barcode}`);
            return;
        }

        if (product.track_stock !== false && !(product.stock > 0)) {
            toast.error(`${product.title} stok habis`);
            return;
        }

        if (product.has_modifiers) {
            handleSelectModifiers(product);
            return;
        }

        // Produk curah: kasir menimbang dulu, bukan menambah 1 pcs.
        if (product.is_weighted) {
            handleSelectWeight(product);
            return;
        }

        // handleAddToCart already reports success/failure via toast.
        handleAddToCart(product);
    };

    useBarcodeScanner((barcode) => scanHandlerRef.current?.(barcode), {
        enabled: true,
        minLength: 3,
    });

    const handleAddToCart = async (product, unit = null, extras = {}) => {
        if (!product?.id) return;

        const qty = extras.qty ?? 1;

        setAddingProductId(product.id);

        // Show the line immediately; the server response reconciles the total.
        applyOptimistic?.({ type: "add", product, unit, extras: { ...extras, qty } });

        try {
            const response = await addToCart({
                product_id: product.id,
                sell_price: unit ? unit.sell_price : product.sell_price,
                qty,
                unit_id: unit ? unit.unit_id : undefined,
                modifier_ids: extras.modifier_ids ?? [],
                note: extras.note ?? null,
            });

            hydrate(response);
            toast.success(`${product.title}${unit ? ` (${unit.code})` : ""} ditambahkan`);
        } catch (error) {
            applyOptimistic?.({ type: "revert" });
            toast.error(error?.message || "Gagal menambahkan produk");
        } finally {
            setAddingProductId(null);
        }
    };

    /**
     * Produk curah dijual per berat, jadi kasir harus memasukkan gram dulu.
     * Dipakai bersama oleh grid produk dan pemindaian barcode.
     */
    const handleSelectWeight = (product) => {
        setWeightTarget(product);
    };

    const handleConfirmWeight = ({ product, grams }) => {
        // Kirim gram utuh (integer) karena `carts.qty` bertipe INTEGER.
        handleAddToCart(product, null, { qty: Math.round(grams) });
        setWeightTarget(null);
    };

    const handleSelectModifiers = (product, unit = null) => {
        setModifierTarget({ product, unit, modifierIds: [], note: null });
    };

    const handleConfirmModifiers = ({ product, unit, modifierIds, note }) => {
        handleAddToCart(product, unit, { modifier_ids: modifierIds, note });
        setModifierTarget(null);
    };

    const handleEditModifiers = async (item) => {
        const fullProduct = products.find(
            (candidate) => Number(candidate.id) === Number(item.product?.id)
        );

        if (!fullProduct) {
            toast.error("Produk tidak ditemukan");
            return;
        }

        const unit =
            fullProduct.units?.find(
                (candidate) =>
                    !candidate.is_base &&
                    Number(candidate.unit_id) === Number(item.unit_id)
            ) || null;
        const modifierIds = (item.modifiers || [])
            .map((modifier) => Number(modifier.modifier_id))
            .filter(Boolean);

        setRemovingItemId(item.id);

        try {
            const response = await destroyCart(item.id);
            hydrate(response);
            setModifierTarget({
                product: fullProduct,
                unit,
                modifierIds,
                note: item.note || null,
            });
        } catch {
            toast.error("Gagal mengubah item");
        } finally {
            setRemovingItemId(null);
        }
    };

    const handleUpdateQty = async (cartId, newQty) => {
        if (newQty < 1) return;
        setUpdatingCartId(cartId);

        applyOptimistic?.({ type: "qty", cartId, qty: newQty });

        try {
            const response = await updateCart(cartId, { qty: newQty });
            hydrate(response);
        } catch (error) {
            applyOptimistic?.({ type: "revert" });
            toast.error(error?.message || "Gagal update quantity");
        } finally {
            setUpdatingCartId(null);
        }
    };

    const handleHoldCart = async (label = null) => {
        if (carts.length === 0) {
            toast.error("Keranjang kosong");
            return;
        }

        setIsHolding(true);

        router.post(
            route("transactions.hold"),
            { label },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success("Transaksi ditahan");
                    setIsHolding(false);
                },
                onError: (errors) => {
                    toast.error(errors?.message || "Gagal menahan transaksi");
                    setIsHolding(false);
                },
            }
        );
    };

    const handleRemoveFromCart = async (cartId) => {
        setRemovingItemId(cartId);

        applyOptimistic?.({ type: "remove", cartId });

        try {
            const response = await destroyCart(cartId);
            hydrate(response);
            toast.success("Item dihapus dari keranjang");
        } catch (error) {
            applyOptimistic?.({ type: "revert" });
            toast.error(error?.message || "Gagal menghapus item");
        } finally {
            setRemovingItemId(null);
        }
    };

    return {
        addingProductId,
        removingItemId,
        updatingCartId,
        handleAddToCart,
        modifierTarget,
        setModifierTarget,
        weightTarget,
        setWeightTarget,
        handleSelectWeight,
        handleConfirmWeight,
        handleSelectModifiers,
        handleConfirmModifiers,
        handleEditModifiers,
        handleUpdateQty,
        handleHoldCart,
        handleRemoveFromCart,
        isHolding,
    };
}
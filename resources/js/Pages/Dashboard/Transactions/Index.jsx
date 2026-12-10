import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Head, usePage } from "@inertiajs/react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import POSLayout from "@/Layouts/POSLayout";
import ProductGrid from "@/Components/POS/ProductGrid";
import ModifierModal from "@/Components/POS/ModifierModal";
import WeightCalculatorModal from "@/Components/POS/WeightCalculatorModal";
import CustomerSelect from "@/Components/POS/CustomerSelect";
import SalesmanSelect from "@/Components/POS/SalesmanSelect";
import NumpadModal from "@/Components/POS/NumpadModal";
import TableSelector from "@/Components/POS/TableSelector";
import HeldTransactions from "@/Components/POS/HeldTransactions";
import PosShiftGate from "@/Components/POS/PosShiftGate";
import PosMobileTabs from "@/Components/POS/PosMobileTabs";
import PosCartTable from "@/Components/POS/PosCartTable";
import PosPaymentSection from "@/Components/POS/PosPaymentSection";
import PosSummary from "@/Components/POS/PosSummary";
import PosShortcutModal from "@/Components/POS/PosShortcutModal";
import usePosCart from "./hooks/usePosCart";
import usePosPricing from "./hooks/usePosPricing";
import useOfflineSync from "./hooks/useOfflineSync";
import usePosCheckout from "./hooks/usePosCheckout";
import usePosShortcuts from "./hooks/usePosShortcuts";
import { useAuthorization } from "@/Utils/authorization";
import { countCartItems } from "./posMath";
import { applyCartAction } from "./cartState";

export default function Index({
    carts: initialCarts = [],
    carts_total: initialCartsTotal = 0,
    heldCarts = [],
    customers = [],
    salesmen = [],
    products = [],
    categories = [],
    initialPricingPreview = { items: [], summary: {} },
    paymentGateways = [],
    defaultPaymentGateway = "cash",
    bankAccounts = [],
    warehouses = [],
    loyaltyTierOptions = [],
    dineTables = [],
    dineSessions = [],
}) {
    const {
        auth,
        errors,
        flash,
        activeCashierShift,
    } = usePage().props;
    const offlineScopeKey = `${auth?.user?.id ?? "guest"}:${activeCashierShift?.warehouse_id ?? "none"}`;
    const { can } = useAuthorization();
    const { t } = useTranslation();
    const canOpenShift = can("cashier-shifts-open");

    // The cart is owned by the client and re-hydrated from the JSON payload
    // returned by cart mutations. Keeping it in state (instead of reloading
    // the whole Inertia page) is what makes scanning feel instant.
    const [carts, setCarts] = useState(initialCarts);
    const [cartsTotal, setCartsTotal] = useState(initialCartsTotal);
    const [serverPricingPreview, setServerPricingPreview] = useState(null);

    // Re-sync when the page props change (shift change, resume hold, ...).
    useEffect(() => {
        setCarts(initialCarts);
        setCartsTotal(initialCartsTotal);
    }, [initialCarts, initialCartsTotal]);

    const snapshotRef = useRef(null);

    const applyOptimistic = useCallback((action) => {
        if (action?.type === "revert") {
            if (snapshotRef.current) {
                setCarts(snapshotRef.current);
                snapshotRef.current = null;
            }
            return;
        }

        setCarts((current) => {
            snapshotRef.current = current;

            return applyCartAction(current, action);
        });
    }, []);

    const onCartState = useCallback((state) => {
        snapshotRef.current = null;

        if (Array.isArray(state.items)) {
            setCarts(state.items);
        }

        if (typeof state.carts_total === "number") {
            setCartsTotal(state.carts_total);
        }

        if (state.pricing_preview) {
            setServerPricingPreview(state.pricing_preview);
        }
    }, []);

    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [mobileView, setMobileView] = useState("products");
    const [numpadOpen, setNumpadOpen] = useState(false);
    const [showShortcuts, setShowShortcuts] = useState(false);

    const searchInputRef = useRef(null);

    const { refreshPendingCount } = useOfflineSync(offlineScopeKey);

    const pricing = usePosPricing({
        carts,
        cartsTotal: cartsTotal,
        selectedCustomer,
        initialPricingPreview,
        serverPricingPreview,
    });

    const checkout = usePosCheckout({
        carts,
        selectedCustomer,
        setSelectedCustomer,
        payable: pricing.payable,
        discount: pricing.discount,
        setDiscountInput: pricing.setDiscountInput,
        redeemPointsInput: pricing.redeemPointsInput,
        setRedeemPointsInput: pricing.setRedeemPointsInput,
        shipping: pricing.shipping,
        setShippingInput: pricing.setShippingInput,
        selectedVoucherId: pricing.selectedVoucherId,
        setSelectedVoucherId: pricing.setSelectedVoucherId,
        defaultPaymentGateway,
        paymentGateways,
        offlineScopeKey,
        refreshPendingCount,
        initialPricingPreview,
        setActivePricingPreview: pricing.setActivePricingPreview,
    });

    const {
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
    } = usePosCart({ products, carts, onCartState, applyOptimistic });

    usePosShortcuts({
        searchInputRef,
        carts,
        selectedCustomer,
        mobileView,
        setMobileView,
        showShortcuts,
        setShowShortcuts,
        setNumpadOpen,
        setSearchQuery,
        handleSubmitTransaction: checkout.handleSubmitTransaction,
    });

    const { setCashInput } = checkout;

    const handleNumpadConfirm = useCallback((value) => {
        setCashInput(String(value));
    }, [setCashInput]);

    useEffect(() => {
        if (flash?.error) toast.error(flash.error);
        if (flash?.success) toast.success(flash.success);
    }, [flash]);

    const cartCount = useMemo(() => countCartItems(carts), [carts]);

    if (!activeCashierShift) {
        return (
            <PosShiftGate
                warehouses={warehouses}
                errors={errors}
                canOpenShift={canOpenShift}
            />
        );
    }

    return (
        <>
            <Head title={t("transactions.title")} />

            <div className="h-[calc(100vh-4rem)] flex flex-col lg:flex-row">
                <PosMobileTabs
                    mobileView={mobileView}
                    setMobileView={setMobileView}
                    cartCount={cartCount}
                />

                <div
                    data-tour="pos-products"
                    className={`flex-1 bg-slate-100 dark:bg-slate-950 overflow-hidden ${
                        mobileView !== "products"
                            ? "hidden lg:flex lg:flex-col"
                            : "flex flex-col"
                    }`}
                >
                    <ProductGrid
                        products={products}
                        categories={categories}
                        selectedCategory={selectedCategory}
                        onCategoryChange={(categoryId) =>
                            setSelectedCategory(
                                categoryId === null ? null : Number(categoryId)
                            )
                        }
                        searchQuery={searchQuery}
                        onSearchChange={setSearchQuery}
                        onAddToCart={handleAddToCart}
                        onSelectModifiers={handleSelectModifiers}
                        onSelectWeight={handleSelectWeight}
                        addingProductId={addingProductId}
                        searchInputRef={searchInputRef}
                    />
                </div>

                <div
                    className={`h-[calc(100vh-4rem)] w-full min-w-0 lg:w-[420px] xl:w-[480px] flex flex-col bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 min-h-0 overflow-hidden ${
                        mobileView !== "cart" ? "hidden lg:flex" : "flex"
                    }`}
                >
                    {dineTables.length > 0 && (
                        <div className="border-b border-slate-200 dark:border-slate-800 flex-shrink-0 p-3">
                            <TableSelector
                                tables={dineTables}
                                sessions={dineSessions}
                                selectedTable={checkout.selectedDineTable}
                                selectedBillId={checkout.selectedDineBillId}
                                onSelectTable={(table) => {
                                    checkout.setSelectedDineTable(table);
                                    const session = table
                                        ? (dineSessions ?? []).find((candidate) => candidate.dine_table_id === table.id)
                                        : null;
                                    checkout.setSelectedDineBillId(
                                        (session?.bills ?? []).find((bill) => bill.status === "open")?.id ?? null
                                    );
                                }}
                                onSelectBill={checkout.setSelectedDineBillId}
                                onClear={() => {
                                    checkout.setSelectedDineTable(null);
                                    checkout.setSelectedDineBillId(null);
                                }}
                            />
                        </div>
                    )}

                    <div
                        data-tour="pos-customer"
                        className="min-w-0 p-3 border-b border-slate-200 dark:border-slate-800 flex-shrink-0"
                    >
                        <CustomerSelect
                            customers={customers}
                            selected={selectedCustomer}
                            onSelect={setSelectedCustomer}
                            placeholder="Pilih pelanggan..."
                            error={errors?.customer_id}
                            label="Pelanggan"
                            tierOptions={loyaltyTierOptions}
                        />
                    </div>

                    <div className="min-w-0 flex-shrink-0 border-b border-slate-200 p-3 dark:border-slate-800">
                        <SalesmanSelect
                            salesmen={salesmen}
                            selected={checkout.selectedSalesman}
                            onSelect={checkout.setSelectedSalesman}
                            error={errors?.salesman_id}
                        />
                    </div>

                    {heldCarts.length > 0 && (
                        <div className="p-3 border-b border-slate-200 dark:border-slate-800">
                            <HeldTransactions
                                heldCarts={heldCarts}
                                hasActiveCart={carts.length > 0}
                            />
                        </div>
                    )}

                    <div data-tour="pos-cart" className="flex-1 overflow-y-auto min-h-0">
                        <PosCartTable
                            carts={carts}
                            cartCount={cartCount}
                            pricingItemsByCartId={pricing.pricingItemsByCartId}
                            onEditModifiers={handleEditModifiers}
                            onUpdateQty={handleUpdateQty}
                            onRemoveFromCart={handleRemoveFromCart}
                            onHold={handleHoldCart}
                            isHolding={isHolding}
                            removingItemId={removingItemId}
                            updatingCartId={updatingCartId}
                        />

                        <PosPaymentSection
                            checkout={checkout}
                            pricing={pricing}
                            selectedCustomer={selectedCustomer}
                            bankAccounts={bankAccounts}
                            hidden={Boolean(checkout.selectedDineTable)}
                        />
                    </div>

                    <PosSummary
                        checkout={checkout}
                        pricing={pricing}
                        carts={carts}
                        selectedCustomer={selectedCustomer}
                        isLoadingPricing={pricing.isLoadingPricing}
                    />
                </div>
            </div>

            <NumpadModal
                isOpen={numpadOpen}
                onClose={() => setNumpadOpen(false)}
                onConfirm={handleNumpadConfirm}
                title="Jumlah Bayar"
                initialValue={Number(checkout.cashInput) || 0}
                isCurrency={true}
            />

            <ModifierModal
                show={Boolean(modifierTarget)}
                product={modifierTarget?.product}
                unit={modifierTarget?.unit}
                initialModifierIds={modifierTarget?.modifierIds}
                initialNote={modifierTarget?.note}
                onClose={() => setModifierTarget(null)}
                onConfirm={handleConfirmModifiers}
            />

            <WeightCalculatorModal
                open={Boolean(weightTarget)}
                product={weightTarget}
                presets={weightTarget?.weight_presets ?? []}
                pricePerKg={weightTarget?.sell_price ?? 0}
                processing={addingProductId === weightTarget?.id}
                onClose={() => setWeightTarget(null)}
                onConfirm={handleConfirmWeight}
            />

            <PosShortcutModal
                open={showShortcuts}
                onClose={() => setShowShortcuts(false)}
            />
        </>
    );
}

Index.layout = (page) => <POSLayout children={page} />;
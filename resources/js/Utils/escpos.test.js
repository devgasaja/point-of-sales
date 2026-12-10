import { describe, expect, it } from "vitest";
import { buildReceiptBytes } from "./escpos";

/** Decode the generated ESC/POS bytes back to text for assertions. */
function receiptText(data, paperSize = "80mm") {
    // useBuiltInEncoding default recreates UTF-8 output.
    return new TextDecoder().decode(buildReceiptBytes(data, paperSize));
}

const base = {
    store_name: "Toko Uji",
    invoice: "INV-1",
    money: (value) => `Rp${value}`,
    subtotal: 3750,
    grand_total: 3750,
};

describe("escpos receipt", () => {
    it("prints weighted lines as weight, not a count", () => {
        const text = receiptText({
            ...base,
            items: [{ qty: 250, name: "Beras Curah", price: 3750, is_weighted: true }],
        });

        expect(text).toContain("250 g Beras Curah");
        // "250x" akan salah: itu berarti 250 kemasan, bukan 250 gram.
        expect(text).not.toContain("250x");
    });

    it("keeps the count suffix for non-weighted lines", () => {
        const text = receiptText({
            ...base,
            items: [{ qty: 3, name: "Air Mineral", price: 15000, is_weighted: false }],
        });

        expect(text).toContain("3x Air Mineral");
    });

    it("prints whole kilograms without a trailing decimal", () => {
        const text = receiptText({
            ...base,
            items: [{ qty: 1000, name: "Gula Curah", price: 15000, product: { is_weighted: true } }],
        });

        expect(text).toContain("1 kg Gula Curah");
    });
});
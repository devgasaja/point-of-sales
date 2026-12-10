import { describe, expect, it } from "vitest";
import {
    formatCurrency,
    formatDate,
    formatDateTime,
    formatNumber,
    formatQtyLabel,
    formatTime,
    formatWeight,
    getFormatContext,
    setFormatContext,
} from "./format";

describe("format utilities", () => {
    it("formats currency as rupiah without decimals", () => {
        expect(formatCurrency(150000)).toBe("Rp 150.000");
        expect(formatCurrency(null)).toBe("Rp 0");
        expect(formatCurrency(-2500)).toBe("-Rp 2.500");
    });

    it("ignores currency overrides because IDR is fixed", () => {
        // Even if a stale/legacy payload still carries currency settings, the
        // formatter must keep rendering Rupiah.
        setFormatContext({
            currency: { code: "USD", symbol: "$", position: "prefix", decimals: 2 },
        });

        expect(formatCurrency(1234.5)).toBe("Rp 1.235");
        expect(getFormatContext().currency).toBeUndefined();

        // Locale still applies to numbers.
        setFormatContext({ locale: "en" });
        expect(formatNumber(1234567)).toBe("1,234,567");

        setFormatContext({ locale: "id" });
        expect(formatNumber(1234567)).toBe("1.234.567");
    });

    it("formats numbers with Indonesian separators", () => {
        expect(formatNumber(1234567)).toBe("1.234.567");
        expect(formatNumber(12.345, { maximumFractionDigits: 2 })).toBe("12,35");
    });

    it("formats dates and returns a dash for empty values", () => {
        expect(formatDate("2026-11-29")).toBe("29 Nov 2026");
        expect(formatDate(null)).toBe("-");
        expect(formatDate("not-a-date")).toBe("-");
    });

    it("formats date time and time", () => {
        expect(formatDateTime("2026-11-29T14:30:00")).toContain("2026");
        expect(formatTime("2026-11-29T14:30:00")).toMatch(/14[.:]30/);
    });

    it("supports dateStyle without conflicting date components", () => {
        expect(formatDate("2026-11-29", { dateStyle: "medium" })).toContain(
            "2026"
        );
        expect(
            formatDateTime("2026-11-29T14:30:00", {
                dateStyle: "medium",
                timeStyle: "short",
            })
        ).toContain("2026");
    });

    it("supports explicit components without conflicting style options", () => {
        expect(
            formatDateTime("2026-11-29T14:30:00", {
                year: "numeric",
                month: "long",
                day: "numeric",
            })
        ).toContain("2026");
        expect(formatTime("2026-11-29T14:30:00", { hour: "2-digit" })).toMatch(
            /14/
        );
    });

    it("formats grams as a readable weight label", () => {
        expect(formatWeight(250)).toBe("250 g");
        expect(formatWeight(1)).toBe("1 g");
        expect(formatWeight(1000)).toBe("1 kg");
        expect(formatWeight(1500)).toBe("1,5 kg");
        expect(formatWeight(2000)).toBe("2 kg");
    });

    it("returns an empty weight label for invalid input", () => {
        expect(formatWeight(0)).toBe("");
        expect(formatWeight(null)).toBe("");
        expect(formatWeight(undefined)).toBe("");
        expect(formatWeight(-50)).toBe("");
    });

    it("uses a weight label only for weighted lines", () => {
        expect(formatQtyLabel({ qty: 250, is_weighted: true })).toBe("250 g");
        expect(formatQtyLabel({ qty: 250, product: { is_weighted: true } })).toBe(
            "250 g"
        );
        // Produk biasa tetap menampilkan qty apa adanya.
        expect(formatQtyLabel({ qty: 3, is_weighted: false })).toBe("3");
        expect(formatQtyLabel({ qty: 3 })).toBe("3");
        expect(formatQtyLabel(null)).toBe("");
    });
});

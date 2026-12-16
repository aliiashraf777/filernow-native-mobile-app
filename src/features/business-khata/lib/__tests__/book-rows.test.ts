// nativeApp\src\features\business-khata\lib\__tests__\book-rows.test.ts

import { describe, expect, it } from "@jest/globals";

import { type BookLabels, bookRows, searchRows } from "@/features/business-khata/lib/book-rows";
import { EMPTY_BUSINESS_KHATA, type BusinessKhataData } from "@/features/khata/types/business";

const labels: BookLabels = {
    partyName: (id) => (id === "p1" ? "Ali Traders" : undefined),
    walkIn: "Walk in",
    uncategorized: "Other",
    kind: { sale: "Sale", purchase: "Purchase" },
    method: { cash: "Cash", bank: "Bank", jazzcash: "JazzCash", easypaisa: "Easypaisa" },
    formatDate: (date, time) => (time ? `${date} ${time}` : date),
};

const data: BusinessKhataData = {
    ...EMPTY_BUSINESS_KHATA,
    stockItems: [
        { id: "s1", name: "Sugar", unit: "kg", buyRate: 140, sellRate: 160, openingQty: 10, supplierId: "p1", createdAt: "2026-01-01", updatedAt: "2026-01-01" },
        { id: "s2", name: "Rice", unit: "kg", buyRate: 300, sellRate: 340, openingQty: 5, createdAt: "2026-01-01", updatedAt: "2026-02-01" },
    ],
    bills: [
        { id: "b1", kind: "sale", number: "INV 0001", date: "2026-02-03", lines: [], discount: 0, discountType: "amount", taxPercent: 0, templateId: "classic", updateStock: true, createdAt: "2026-02-03", updatedAt: "2026-02-03" },
        { id: "b2", kind: "purchase", number: "PUR 0001", partyId: "p1", date: "2026-02-05", lines: [], discount: 0, discountType: "amount", taxPercent: 0, templateId: "classic", updateStock: true, createdAt: "2026-02-05", updatedAt: "2026-02-05" },
    ],
    cashEntries: [
        { id: "c1", direction: "in", amount: 1500, date: "2026-02-01", categoryId: "sale", createdAt: "2026-02-01" },
        { id: "c2", direction: "out", amount: 700, date: "2026-02-02", time: "10:30", categoryId: "rent", method: "jazzcash", createdAt: "2026-02-02" },
    ],
    cashCategories: [{ id: "sale", label: "Sale", kind: "income", color: "primary" }],
};

describe("bookRows", () => {
    it("lists stock newest update first with supplier and sell rate", () => {
        const rows = bookRows("stockbook", data, labels);
        expect(rows.map((r) => r.title)).toEqual(["Rice", "Sugar"]);
        expect(rows[1]).toMatchObject({ subtitle: "Ali Traders", value: "Rs 160", tone: "neutral" });
    });

    it("lists bills newest first with walk in for no party", () => {
        const rows = bookRows("billbook", data, labels);
        expect(rows.map((r) => r.title)).toEqual(["PUR 0001", "INV 0001"]);
        expect(rows[0]).toMatchObject({ subtitle: "Ali Traders · 2026-02-05", value: "Purchase", tone: "out" });
        expect(rows[1].subtitle).toBe("Walk in · 2026-02-03");
    });

    it("lists cash with sign, method (cash when missing) and category fallback", () => {
        const rows = bookRows("cashbook", data, labels);
        expect(rows[0]).toMatchObject({ title: "Other", subtitle: "2026-02-02 10:30 · JazzCash", value: "-Rs 700", tone: "out" });
        expect(rows[1]).toMatchObject({ title: "Sale", subtitle: "2026-02-01 · Cash", value: "+Rs 1,500", tone: "in" });
    });

    it("searches title and subtitle", () => {
        const rows = bookRows("billbook", data, labels);
        expect(searchRows(rows, "ali").map((r) => r.id)).toEqual(["b2"]);
        expect(searchRows(rows, "")).toHaveLength(2);
    });
});

// nativeApp\src\features\khata\data\__tests__\demo-history.test.ts

import { describe, expect, it } from "@jest/globals";

import { createDemoBusinessKhata } from "@/features/business-khata/data/demo-business-khata";
import { buildDemoEntries } from "@/features/khata/data/demo-history";
import { DEMO_EXAMPLE_PARTY_ID, dummyExpenseEntries, dummyParties } from "@/features/khata/data/dummy-entries";
import { entrySortKey } from "@/lib/date-format";

describe("demo data", () => {
    it("makes Ali Ashraf's entry the newest, so he is first in the party list by default", () => {
        const entries = buildDemoEntries(dummyExpenseEntries, dummyParties);
        const newest = [...entries].sort((a, b) => entrySortKey(b).localeCompare(entrySortKey(a)))[0];
        expect(newest.partyId).toBe(DEMO_EXAMPLE_PARTY_ID);
    });

    it("uses Ali Ashraf in Daily and Udhaar examples", () => {
        const entries = buildDemoEntries(dummyExpenseEntries, dummyParties);
        const ali = entries.filter((e) => e.partyId === DEMO_EXAMPLE_PARTY_ID);
        expect(ali.some((e) => e.kind === "income")).toBe(true);
        expect(ali.some((e) => e.kind === "debt")).toBe(true);
    });

    it("makes Ali Ashraf a partner and uses him for Business sales and purchases", () => {
        expect(dummyParties.find((p) => p.id === DEMO_EXAMPLE_PARTY_ID)?.type).toBe("partner");
        const business = createDemoBusinessKhata(new Date(2026, 11, 17));
        expect(business.stockMoves.filter((m) => m.partyId).every((m) => m.partyId === DEMO_EXAMPLE_PARTY_ID)).toBe(true);
        expect(business.stockItems.filter((s) => s.supplierId).every((s) => s.supplierId === DEMO_EXAMPLE_PARTY_ID)).toBe(true);
        expect(business.cashEntries.filter((c) => c.partyId).every((c) => c.partyId === DEMO_EXAMPLE_PARTY_ID)).toBe(true);
    });
});

// nativeApp\src\features\party\lib\__tests__\party.test.ts

import { describe, expect, it, jest } from "@jest/globals";

import { useBusinessStore } from "@/features/business/store/business-store";
import { useKhataStore, type DemoBusinessData } from "@/features/khata/store/khata-store";
import type { IExpenseEntry, IParty } from "@/features/khata/types/types";
import { cleanRole, partyEntryCounts, partyInitials, recentPartyIds } from "@/features/party/lib/party";
import { parseBulkParties } from "@/features/party/lib/party-bulk";
import { partyActivity } from "@/features/party/lib/party-activity";

jest.mock("@/lib/toast", () => ({
    toast: { error: jest.fn(), success: jest.fn() },
}));

const partyId = "party-test";
const businessId = "business-test";

const entry = (id: string, kind: IExpenseEntry["kind"], linkedPartyId?: string): IExpenseEntry => ({
    id,
    kind,
    subject: id,
    categoryId: kind === "debt" ? "cat-udhaar-liya" : `cat-${kind}`,
    amount: 100,
    date: "2026-12-01",
    partyId: linkedPartyId,
});

describe("party entry handling", () => {
    it("counts linked debt and income/expense entries without counting unlinked entries", () => {
        const counts = partyEntryCounts([
            entry("debt-1", "debt", partyId),
            entry("debt-2", "debt", partyId),
            entry("income-1", "income", partyId),
            entry("expense-1", "expense", partyId),
            entry("unlinked", "income"),
        ]);

        expect(counts.get(partyId)).toEqual({ debtCount: 2, unlinkCount: 2 });
        expect(counts.has("unlinked")).toBe(false);
    });

    it("deletes the party without deleting income or expense entries", () => {
        const party: IParty = {
            id: partyId,
            slug: "test-party",
            name: "Test party",
            type: "customer",
            createdAt: "2026-12-01T00:00:00.000Z",
        };
        const demoData: DemoBusinessData = {
            entries: [
                entry("debt-1", "debt", partyId),
                entry("income-1", "income", partyId),
                entry("expense-1", "expense", partyId),
            ],
            parties: [party],
            cards: [],
            categories: [],
        };

        useBusinessStore.setState({ activeId: businessId });
        useKhataStore.setState({
            dataMode: { [businessId]: "demo" },
            demoData: { [businessId]: demoData },
        });

        expect(useKhataStore.getState().deleteParty(partyId, true)).toBe(true);

        const after = useKhataStore.getState().demoData[businessId];
        expect(after.parties).toEqual([]);
        expect(after.entries).toEqual([
            { ...entry("income-1", "income", partyId), partyId: undefined },
            { ...entry("expense-1", "expense", partyId), partyId: undefined },
        ]);
    });

    it("lists recent parties by their newest linked entry", () => {
        const at = (id: string, party: string, date: string) => ({ ...entry(id, "income", party), date });
        const ids = recentPartyIds(
            [at("a", "p1", "2026-11-01"), at("b", "p2", "2026-12-03"), at("c", "p1", "2026-12-05"), at("d", "p3", "2026-10-01"), entry("e", "income")],
            2,
        );
        expect(ids).toEqual(["p1", "p2"]);
    });

    it("builds initials from up to two words", () => {
        expect(partyInitials("ali  ashraf khan")).toBe("AA");
        expect(partyInitials("")).toBe("");
    });

    it("cleans roles: presets by key, custom text clipped to 24 characters", () => {
        expect(cleanRole("Retailer")).toBe("retailer");
        expect(cleanRole("  Darzi  ")).toBe("Darzi");
        expect(cleanRole("x".repeat(30))).toHaveLength(24);
        expect(cleanRole("   ")).toBeUndefined();
    });

    it("reads the bulk role column and lets a preset role set the type", () => {
        const [row] = parseBulkParties("Hassan Traders, 03211234567, , wholesaler", []);
        expect(row).toMatchObject({ status: "ok", role: "wholesaler", type: "supplier" });
        const [long] = parseBulkParties(`Ali, , , ${"x".repeat(30)}`, []);
        expect(long).toMatchObject({ status: "error", message: "errRole" });
    });

    it("accepts partner as a type and as a role", () => {
        const [typed] = parseBulkParties("Ali Ashraf, 03001234567, partner", []);
        expect(typed).toMatchObject({ status: "ok", type: "partner" });
        const [byRole] = parseBulkParties("Ali Ashraf, , , partner", []);
        expect(byRole).toMatchObject({ status: "ok", role: "partner", type: "partner" });
    });

    it("collects a party's activity with Daily totals, newest first", () => {
        const at = (id: string, kind: IExpenseEntry["kind"], date: string, amount: number) => ({ ...entry(id, kind, partyId), date, amount });
        const result = partyActivity(
            [at("i", "income", "2026-12-02", 500), at("x", "expense", "2026-12-03", 200), at("d", "debt", "2026-12-01", 900), entry("o", "income")],
            partyId,
        );
        expect(result.rows.map((e) => e.id)).toEqual(["x", "i", "d"]);
        expect(result.received).toBe(500);
        expect(result.paid).toBe(200);
        expect(result.counts).toEqual({ all: 3, income: 1, expense: 1, debt: 1 });
    });
});

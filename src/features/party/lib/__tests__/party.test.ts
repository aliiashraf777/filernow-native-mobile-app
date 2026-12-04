import { describe, expect, it, jest } from "@jest/globals";

import { useBusinessStore } from "@/features/business/store/business-store";
import { useKhataStore, type DemoBusinessData } from "@/features/khata/store/khata-store";
import type { IExpenseEntry, IParty } from "@/features/khata/types/types";
import { partyEntryCounts } from "@/features/party/lib/party";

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
});

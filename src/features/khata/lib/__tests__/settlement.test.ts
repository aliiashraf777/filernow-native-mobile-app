import { describe, expect, it, jest } from "@jest/globals";

import { useBusinessStore } from "@/features/business/store/business-store";
import { buildBackup, parseBackup } from "@/features/khata/lib/khata-backup";
import { debtBalances } from "@/features/khata/lib/debt";
import { useKhataStore } from "@/features/khata/store/khata-store";
import type { IParty } from "@/features/khata/types/types";

// expo-crypto has no native random source under jest
let mockNextId = 0;
jest.mock("@/lib/id", () => ({ newId: () => `id-${++mockNextId}` }));
jest.mock("@/lib/toast", () => ({
    toast: Object.assign(jest.fn(), { error: jest.fn(), success: jest.fn() }),
}));

const businessId = "business-settle";
const party: IParty = { id: "p1", slug: "ali-1", name: "Ali", type: "customer", createdAt: "2026-12-01T00:00:00.000Z" };

const demo = () => useKhataStore.getState().demoData[businessId];
const settlements = () => demo().entries.filter((e) => e.source?.type === "daily");

describe("settlement toggle (P5)", () => {
    it("saves, follows edits of, and deletes the linked Udhaar settlement", async () => {
        useBusinessStore.setState({ activeId: businessId });
        useKhataStore.setState({
            dataMode: { [businessId]: "demo" },
            demoData: {
                [businessId]: {
                    // Ali owes 1000 (udhaar given)
                    entries: [{ id: "d0", kind: "debt", subject: "Ali", categoryId: "cat-udhaar-diya", amount: 1000, date: "2026-12-01", partyId: "p1" }],
                    parties: [party],
                    cards: [],
                    categories: [],
                },
            },
        });
        const { addEntry, updateEntry, deleteEntry } = useKhataStore.getState();

        await addEntry(
            { kind: "income", subject: "Payment", categoryId: "cat-x", amount: 400, date: "2026-12-05", partyId: "p1" },
            { settle: true },
        );
        const income = demo().entries.find((e) => e.kind === "income")!;
        expect(settlements()).toHaveLength(1);
        expect(settlements()[0]).toMatchObject({ categoryId: "cat-udhaar-diya-wapis-liya", amount: 400, partyId: "p1" });
        expect(debtBalances(demo().entries).get("p1")).toBe(600);

        updateEntry(income.id, { amount: 1000 });
        expect(settlements()[0].amount).toBe(1000);
        expect(debtBalances(demo().entries).get("p1")).toBe(0);

        updateEntry(income.id, {}, { settle: false });
        expect(settlements()).toHaveLength(0);

        updateEntry(income.id, {}, { settle: true });
        expect(settlements()).toHaveLength(1);
        deleteEntry(income.id);
        expect(settlements()).toHaveLength(0);
        expect(demo().entries.map((e) => e.id)).toEqual(["d0"]);
    });

    it("does nothing without a party, and the link survives a backup", async () => {
        await useKhataStore.getState().addEntry(
            { kind: "expense", subject: "Tea", categoryId: "cat-x", amount: 50, date: "2026-12-05" },
            { settle: true },
        );
        expect(settlements()).toHaveLength(0);

        const parsed = parseBackup(
            JSON.stringify(
                buildBackup({
                    entries: [{ id: "d9", kind: "debt", subject: "Ali", categoryId: "cat-udhaar-liya-wapis-diya", amount: 5, date: "2026-12-05", partyId: "p1", source: { type: "daily", id: "local-x" } }],
                    categories: [],
                    cards: [],
                    parties: [party],
                    entryPartyLinks: {},
                    pendingEntries: [],
                }),
            ),
        );
        expect(parsed?.entries[0]?.source).toEqual({ type: "daily", id: "local-x" });
    });
});

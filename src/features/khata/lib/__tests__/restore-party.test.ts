// nativeApp\src\features\khata\lib\__tests__\restore-party.test.ts

import { describe, expect, it, jest } from "@jest/globals";

import { useBusinessStore } from "@/features/business/store/business-store";
import { EMPTY_LOCAL, useKhataStore } from "@/features/khata/store/khata-store";
import type { IParty } from "@/features/khata/types/types";

jest.mock("@/lib/id", () => ({ newId: () => "id-x" }));
jest.mock("@/lib/toast", () => ({
    toast: Object.assign(jest.fn(), { error: jest.fn(), success: jest.fn() }),
}));

const businessId = "business-restore";
const base: IParty = { id: "p1", slug: "ali-1", name: "Ali", type: "customer", createdAt: "2026-12-01T00:00:00.000Z" };
const empty = { entries: [], categories: [], cards: [], entryPartyLinks: {}, pendingEntries: [] };

describe("restore and party role/address", () => {
    it("fills a missing role/address on an existing party and never overwrites one", () => {
        useBusinessStore.setState({ activeId: businessId });
        useKhataStore.setState({
            dataMode: {},
            data: { [businessId]: { ...EMPTY_LOCAL, parties: [base, { ...base, id: "p2", slug: "sara-2", name: "Sara", role: "landlord" }] } },
        });

        useKhataStore.getState().restoreLocalData({
            ...empty,
            parties: [
                { ...base, role: "supplier", address: "Shop 4, Anarkali" },
                { ...base, id: "p2", slug: "sara-2", name: "Sara", role: "family" },
            ],
        });

        const [p1, p2] = useKhataStore.getState().data[businessId].parties;
        expect(p1).toMatchObject({ role: "supplier", address: "Shop 4, Anarkali" });
        expect(p2.role).toBe("landlord");
    });
});

// nativeApp\src\features\khata\lib\__tests__\settlement-sync.test.ts

import { describe, expect, it, jest } from "@jest/globals";

import { useAuthStore } from "@/features/auth/store/auth-store";
import { useBusinessStore } from "@/features/business/store/business-store";
import { EMPTY_LOCAL, useKhataStore } from "@/features/khata/store/khata-store";

jest.mock("@/lib/id", () => ({ newId: () => "id-x" }));
jest.mock("@/lib/toast", () => ({
    toast: Object.assign(jest.fn(), { error: jest.fn(), success: jest.fn() }),
}));
// the server has accepted the queued income: same client_request_id, new server id 77
jest.mock("@/features/khata/api/expenses-api", () => ({
    expensesApi: {
        categories: () => Promise.resolve([]),
        cards: () => Promise.resolve([]),
        transactions: () =>
            Promise.resolve([
                {
                    id: 77,
                    expense_type: "income",
                    subject: "Payment",
                    category: "Sales",
                    amount: "400",
                    entry_date: "2026-12-05",
                    account_id: null,
                    description: null,
                    created_at: "2026-12-05T10:00:00.000Z",
                    updated_at: "2026-12-05T10:00:00.000Z",
                    client_request_id: "crq-1",
                },
            ]),
    },
}));

const businessId = "business-sync";

describe("sync moves settlement links to server ids", () => {
    it("relinks source.id from the local id to the srv- id after upload", async () => {
        useBusinessStore.setState({ activeId: businessId });
        useAuthStore.setState({ token: "token" });
        useKhataStore.setState({
            dataMode: {}, // live (not demo)
            data: {
                [businessId]: {
                    ...EMPTY_LOCAL,
                    entries: [
                        {
                            id: "s1",
                            kind: "debt",
                            subject: "Ali",
                            categoryId: "cat-udhaar-diya-wapis-liya",
                            amount: 400,
                            date: "2026-12-05",
                            partyId: "p1",
                            source: { type: "daily", id: "local-crq-1" },
                        },
                    ],
                    pendingEntries: [
                        {
                            clientRequestId: "crq-1",
                            entry: { id: "local-crq-1", kind: "income", subject: "Payment", categoryId: "cat-x", amount: 400, date: "2026-12-05", partyId: "p1" },
                            categoryName: "Sales",
                            categoryColor: "primary",
                        },
                    ],
                },
            },
        });

        await useKhataStore.getState().sync();

        const local = useKhataStore.getState().data[businessId];
        expect(local.entries[0].source).toEqual({ type: "daily", id: "srv-77" });
        expect(local.pendingEntries).toHaveLength(0);
    });
});

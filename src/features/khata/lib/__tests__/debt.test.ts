// nativeApp\src\features\khata\lib\__tests__\debt.test.ts

import { describe, expect, it } from "@jest/globals";

import { cashFlow, debtBalances } from "@/features/khata/lib/debt";
import { DEBT_TYPE_META, type DebtType, type IExpenseEntry } from "@/features/khata/types/types";

const cases: { type: DebtType; balance: number; cash: -1 | 0 | 1 }[] = [
    { type: "liya", balance: -100, cash: 1 },
    { type: "diya", balance: 100, cash: -1 },
    { type: "liya_wapis_diya", balance: 100, cash: -1 },
    { type: "diya_wapis_liya", balance: -100, cash: 1 },
    { type: "liya_maaf", balance: 100, cash: 0 },
    { type: "diya_maaf", balance: -100, cash: 0 },
];

const debtEntry = (type: DebtType, partyId: string): IExpenseEntry => ({
    id: `entry-${type}`,
    kind: "debt",
    subject: "Ali",
    categoryId: DEBT_TYPE_META[type].categoryId,
    amount: 100,
    date: "2026-01-02",
    partyId,
});

describe("Udhaar money rules", () => {
    it.each(cases)("$type has the expected balance and cash flow", ({ type, balance, cash }) => {
        const entry = debtEntry(type, `party-${type}`);

        expect(debtBalances([entry]).get(`party-${type}`)).toBe(balance);
        expect(cashFlow(entry)).toBe(cash);
    });
});

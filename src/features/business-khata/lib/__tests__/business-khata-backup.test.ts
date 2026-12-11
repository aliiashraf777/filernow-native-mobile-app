// nativeApp\src\features\business-khata\lib\__tests__\business-khata-backup.test.ts

import { describe, expect, it } from "@jest/globals";

import { createDemoBusinessKhata } from "@/features/business-khata/data/demo-business-khata";
import { buildBackup, parseBackup } from "@/features/khata/lib/khata-backup";
import { EMPTY_BUSINESS_KHATA } from "@/features/khata/types/business";

const base = { entries: [], categories: [], cards: [], parties: [], entryPartyLinks: {}, pendingEntries: [] };
const sample = createDemoBusinessKhata(new Date(2026, 11, 11));

describe("businessKhata backup key", () => {
    it("round trips every record", () => {
        const parsed = parseBackup(JSON.stringify(buildBackup({ ...base, businessKhata: sample })));
        expect(parsed?.businessKhata).toEqual(sample);
    });

    it("is left out when there is nothing to save, and older files parse without it", () => {
        const file = buildBackup({ ...base, businessKhata: EMPTY_BUSINESS_KHATA });
        expect("businessKhata" in file).toBe(false);
        expect(parseBackup(JSON.stringify(file))?.businessKhata).toBeUndefined();
    });

    it("skips bad rows and orphan movements, keeps the good ones", () => {
        const raw = {
            ...sample,
            stockItems: [...sample.stockItems, { id: "bad", name: "", unit: "pcs" }],
            stockMoves: [...sample.stockMoves, { ...sample.stockMoves[0], id: "orphan", itemId: "missing" }],
            cashEntries: [...sample.cashEntries, { ...sample.cashEntries[0], id: "neg", amount: -5 }],
        };
        const parsed = parseBackup(JSON.stringify({ ...buildBackup(base), businessKhata: raw }));
        expect(parsed?.businessKhata?.stockItems).toHaveLength(sample.stockItems.length);
        expect(parsed?.businessKhata?.stockMoves).toHaveLength(sample.stockMoves.length);
        expect(parsed?.businessKhata?.cashEntries).toHaveLength(sample.cashEntries.length);
    });

    it("reads an unknown payment method as cash (no value)", () => {
        const raw = { ...sample, cashEntries: [{ ...sample.cashEntries[0], method: "paypal" }] };
        const parsed = parseBackup(JSON.stringify({ ...buildBackup(base), businessKhata: raw }));
        expect(parsed?.businessKhata?.cashEntries[0].method).toBeUndefined();
    });
});

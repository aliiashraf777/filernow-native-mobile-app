// nativeApp\src\features\khata\lib\__tests__\khata-backup.test.ts

import { describe, expect, it } from "@jest/globals";

import { buildBackup, parseBackup } from "@/features/khata/lib/khata-backup";
import type { KhataBackupData } from "@/features/khata/lib/khata-backup";

const backupData: KhataBackupData = {
    entries: [
        {
            id: "local-queued-1",
            kind: "expense",
            subject: "Stock",
            categoryId: "cat-stock",
            amount: 750,
            date: "2026-12-01",
            cardId: "card-1",
            partyId: "party-1",
        },
    ],
    categories: [{ id: "cat-stock", label: "Stock", kind: "expense", color: "primary" }],
    cards: [
        {
            id: "card-1",
            label: "Business",
            balance: 1250,
            last4: "1234",
            expiryMonth: 9,
            expiryYear: 28,
            gradient: "primary",
        },
    ],
    parties: [
        {
            id: "party-1",
            slug: "ali-12345",
            name: "Ali",
            type: "supplier",
            createdAt: "2026-11-01T10:00:00.000Z",
        },
    ],
    entryPartyLinks: { "srv-12": "party-1" },
    pendingEntries: [
        {
            clientRequestId: "queued-1",
            entryId: "local-queued-1",
            categoryName: "Stock",
            categoryColor: "primary",
        },
    ],
};

describe("Khata backup", () => {
    it("round-trips queued entries, cards, and party links", () => {
        const parsed = parseBackup(JSON.stringify(buildBackup(backupData)));

        expect(parsed).not.toBeNull();
        expect(parsed?.entries[0]?.id).toBe("local-queued-1");
        expect(parsed?.entries[0]?.amount).toBe(750);
        expect(parsed?.entries[0]?.partyId).toBe("party-1");
        expect(parsed?.cards).toEqual(backupData.cards);
        expect(parsed?.entryPartyLinks).toEqual(backupData.entryPartyLinks);
        expect(parsed?.pendingEntries).toEqual(backupData.pendingEntries);
    });

    it("keeps party role and address, and trims bad values", () => {
        const withRole = {
            ...backupData,
            parties: [{ ...backupData.parties[0], role: " Wholesaler ", address: "  Akbari Mandi, Lahore " }],
        };
        const parsed = parseBackup(JSON.stringify(buildBackup(withRole)));
        expect(parsed?.parties[0]?.role).toBe("wholesaler");
        expect(parsed?.parties[0]?.address).toBe("Akbari Mandi, Lahore");

        const raw = { ...buildBackup(backupData), parties: [{ ...backupData.parties[0], role: 42, address: "" }] };
        const cleaned = parseBackup(JSON.stringify(raw));
        expect(cleaned?.parties[0]?.role).toBeUndefined();
        expect(cleaned?.parties[0]?.address).toBeUndefined();
    });
});

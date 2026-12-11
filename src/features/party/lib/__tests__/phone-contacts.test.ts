// nativeApp\src\features\party\lib\__tests__\phone-contacts.test.ts

import { describe, expect, it } from "@jest/globals";

import type { IParty } from "@/features/khata/types/types";
import { contactChoices, contactsToBulkText } from "@/features/party/lib/party-contacts";
import { parseBulkParties } from "@/features/party/lib/party-bulk";
import { isValidPhone, normalizePhone, phoneKey } from "@/features/party/lib/phone";

const party = (phone: string): IParty => ({ id: phone, slug: phone, name: `P ${phone}`, phone, type: "customer", createdAt: "2026-12-01T00:00:00.000Z" });

describe("phone rule", () => {
    it("accepts Pakistani mobiles and E.164 international numbers", () => {
        expect(normalizePhone("0300-123 4567")).toBe("03001234567");
        expect(normalizePhone("3001234567")).toBe("03001234567");
        expect(normalizePhone("923001234567")).toBe("+923001234567");
        expect(normalizePhone("0044 7911 123456")).toBe("+447911123456");
        expect(isValidPhone("+447911123456")).toBe(true);
        expect(isValidPhone("03001234567")).toBe(true);
        expect(isValidPhone("0421234567")).toBe(false);
        expect(isValidPhone("+0123")).toBe(false);
    });

    it("treats local and +92 forms as the same number", () => {
        expect(phoneKey("03001234567")).toBe(phoneKey("+92 300 1234567"));
        expect(phoneKey("abc")).toBe("");
    });

    it("bulk import skips a number that exists in the other form", () => {
        const [row] = parseBulkParties("Ali, +923001234567", [party("03001234567")]);
        expect(row.status).toBe("duplicate");
        const [intl] = parseBulkParties("John, +447911123456", []);
        expect(intl.status).toBe("ok");
    });
});

describe("contacts import", () => {
    it("keeps one valid number per contact, marks existing, drops duplicates and blanks", () => {
        const rows = contactChoices(
            [
                { id: "1", fullName: "Zain, Shop", phones: [{ number: "042 111" }, { number: "0321 1234567" }] },
                { id: "2", fullName: "Ali", phones: [{ number: "+92 300 1234567" }] },
                { id: "3", fullName: "Ali again", phones: [{ number: "+923211234567" }] },
                { id: "4", fullName: "No number", phones: [] },
                { id: "5", fullName: null, phones: [{ number: "03331234567" }] },
            ],
            [party("03001234567")],
        );
        expect(rows.map((r) => [r.id, r.phone, r.exists])).toEqual([
            ["2", "+923001234567", true],
            ["1", "03211234567", false],
        ]);
        expect(rows[1].name).toBe("Zain Shop");
        expect(contactsToBulkText([rows[1]])).toBe("Zain Shop, 03211234567");
    });
});

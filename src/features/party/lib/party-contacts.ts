// nativeApp\src\features\party\lib\party-contacts.ts

import type { IParty } from "@/features/khata/types/types";
import { isValidPhone, normalizePhone, phoneKey } from "@/features/party/lib/phone";

/** What the device gives us per contact (expo-contacts getAllDetails with fullName + phones). */
export type RawContact = { id: string; fullName?: string | null; phones?: { number?: string | null }[] | null };
export type ContactChoice = { id: string; name: string; phone: string; key: string; exists: boolean };

/**
 * One row per contact with a usable number: the first number that passes the phone rule.
 * Contacts without a name or number are left out; the same number twice is shown once.
 * exists = a party already has this number (shown, but cannot be selected).
 */
export function contactChoices(contacts: RawContact[], parties: IParty[]): ContactChoice[] {
    const have = new Set(parties.map((p) => phoneKey(p.phone)).filter(Boolean));
    const seen = new Set<string>();
    const out: ContactChoice[] = [];
    for (const c of contacts) {
        const name = (c.fullName ?? "").replace(/[,;\t\r\n]+/g, " ").replace(/\s+/g, " ").trim();
        if (name.length < 2) continue;
        const phone = (c.phones ?? []).map((p) => normalizePhone(p.number ?? "")).find(isValidPhone);
        if (!phone) continue;
        const key = phoneKey(phone);
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ id: c.id, name, phone, key, exists: have.has(key) });
    }
    return out.sort((a, b) => a.name.localeCompare(b.name));
}

/** Selected contacts as BulkPartySheet lines ("Name, Phone"), so the same preview and checks run. */
export const contactsToBulkText = (rows: Pick<ContactChoice, "name" | "phone">[]) => rows.map((r) => `${r.name}, ${r.phone}`).join("\n");

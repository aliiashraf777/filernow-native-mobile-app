// nativeApp\src\features\party\lib\party.ts

import type { Href } from "expo-router";

import type { IExpenseEntry, IParty } from "@/features/khata/types/types";
import { entrySortKey } from "@/lib/date-format";
import { newId } from "@/lib/id";

export const PARTY_BASE = "/khata/party";

export type PartyEntryCounts = { debtCount: number; unlinkCount: number };
export const NO_COUNTS: PartyEntryCounts = { debtCount: 0, unlinkCount: 0 };

/** One pass over all entries. Deleting a party deletes its Udhaar entries and keeps (unlinks) income/expense entries. */
export function partyEntryCounts(entries: Pick<IExpenseEntry, "kind" | "partyId">[]) {
    const map = new Map<string, PartyEntryCounts>();
    for (const e of entries) {
        if (!e.partyId) continue;
        const c = map.get(e.partyId) ?? { debtCount: 0, unlinkCount: 0 };
        if (e.kind === "debt") c.debtCount++;
        else c.unlinkCount++;
        map.set(e.partyId, c);
    }
    return map;
}

// name + 5-char random suffix: readable, and two "Ali"s never collide
export function makeSlug(name: string) {
    const base =
        name
            .toLowerCase()
            .normalize("NFKD")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 30) || "party";

    return `${base}-${newId().replace(/-/g, "").slice(0, 5)}`;
}

export const partyHref = (p: Pick<IParty, "slug">, sub: "" | "/report" = ""): Href =>
    `${PARTY_BASE}/${p.slug}${sub}` as Href;
/** "Ali Ashraf" -> "AA". Empty for names without letters. */
export const partyInitials = (name: string) =>
    name
        .split(/\s+/)
        .filter(Boolean)
        .map((word) => word[0])
        .slice(0, 2)
        .join("")
        .toLocaleUpperCase();

/** Ids of the parties with the most recent linked entries (any kind), newest first. */
export function recentPartyIds(entries: Pick<IExpenseEntry, "partyId" | "date" | "time" | "createdAt">[], limit: number) {
    const latest = new Map<string, string>();
    for (const e of entries) {
        if (!e.partyId) continue;
        const key = `${entrySortKey(e)}|${e.createdAt ?? ""}`;
        if ((latest.get(e.partyId) ?? "") < key) latest.set(e.partyId, key);
    }
    return [...latest.entries()]
        .sort((a, b) => b[1].localeCompare(a[1]))
        .slice(0, limit)
        .map(([id]) => id);
}

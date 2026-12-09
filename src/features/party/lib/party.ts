// nativeApp\src\features\party\lib\party.ts

import type { Href } from "expo-router";

import {
    type IExpenseEntry,
    type IParty,
    PARTY_ADDRESS_MAX,
    PARTY_ROLE_DEFAULT_TYPE,
    PARTY_ROLE_MAX,
    type PartyRolePreset,
} from "@/features/khata/types/types";
import i18n from "@/i18n";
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

export const isRolePreset = (role?: string): role is PartyRolePreset => !!role && role in PARTY_ROLE_DEFAULT_TYPE;

/** Preset roles are translated; custom roles are shown as typed. */
export const partyRoleLabel = (role?: string) => (isRolePreset(role) ? i18n.t(`party:roles.${role}`) : (role ?? ""));

const clip = (raw: unknown, max: number) => {
    if (typeof raw !== "string") return undefined;
    const clean = raw.trim().replace(/\s+/g, " ").slice(0, max).trim();
    return clean || undefined;
};
/** Trimmed role, max PARTY_ROLE_MAX characters, undefined when empty. Used by the store, backups and migration. */
export const cleanRole = (raw: unknown) => {
    const role = clip(raw, PARTY_ROLE_MAX);
    // a preset typed in any case ("Supplier") is stored as its key
    const key = role?.toLowerCase();
    return isRolePreset(key) ? key : role;
};
/** Trimmed address, max PARTY_ADDRESS_MAX characters, undefined when empty. */
export const cleanAddress = (raw: unknown) => clip(raw, PARTY_ADDRESS_MAX);

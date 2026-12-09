// nativeApp\src\features\khata\lib\khata-backup.ts

import { DEBT_CATEGORY_TYPE, ENTRY_SOURCE_TYPES, PARTY_TYPES, type ICard, type ICategory, type IExpenseEntry, type IParty } from "@/features/khata/types/types";
import { SERVER_ENTRY_PREFIX } from "@/features/khata/lib/server-mapping";
import { cleanAddress, cleanRole } from "@/features/party/lib/party";

const APP = "filernow-khata-backup";
const VERSION = 1;
const LOCAL_ENTRY_PREFIX = "local-";
const KINDS = ["expense", "income", "debt"] as const;
const COLORS = ["primary", "secondary", "warning", "info", "danger", "neutral"] as const;
const GRADIENTS = ["primary", "secondary", "dark"] as const;

export type BackupPendingEntry = {
    clientRequestId: string;
    entryId: string;
    categoryName: string;
    categoryColor: ICategory["color"];
    serverId?: string;
};

export type KhataBackupData = {
    entries: IExpenseEntry[];
    categories: ICategory[];
    cards: ICard[];
    parties: IParty[];
    entryPartyLinks: Record<string, string>;
    pendingEntries: BackupPendingEntry[];
};

export type KhataBackup = KhataBackupData & { app: typeof APP; version: number; exportedAt: string };

export function buildBackup(data: KhataBackupData): KhataBackup {
    return {
        app: APP,
        version: VERSION,
        exportedAt: new Date().toISOString(),
        entries: data.entries,
        categories: data.categories.map((category) => ({
            id: category.id,
            label: category.label,
            kind: category.kind,
            color: category.color,
        })),
        cards: data.cards.map((card) => {
            const expiryMonth = card.expiryMonth ?? 0;
            const expiryYear = card.expiryYear ?? 0;
            const hasExpiry = hasValidExpiry(expiryMonth, expiryYear);
            return {
                id: card.id,
                label: card.label,
                balance: card.balance,
                last4: card.last4,
                expiryMonth: hasExpiry ? expiryMonth : 0,
                expiryYear: hasExpiry ? expiryYear : 0,
                gradient: card.gradient,
            };
        }),
        parties: data.parties,
        entryPartyLinks: data.entryPartyLinks,
        pendingEntries: data.pendingEntries,
    };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): v is string => typeof v === "string" && v.length > 0;
const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const optStr = (v: unknown) => (typeof v === "string" ? v : undefined);
const oneOf = <T extends string>(list: readonly T[], v: unknown): v is T => typeof v === "string" && (list as readonly string[]).includes(v);
const hasValidExpiry = (month: unknown, year: unknown): boolean =>
    num(month) && num(year) && Number.isInteger(month) && Number.isInteger(year) && month >= 1 && month <= 12 && year >= 0 && year <= 99;

function cleanEntry(raw: unknown): IExpenseEntry | null {
    if (!isObj(raw)) return null;
    if (!str(raw.id) || !str(raw.subject) || !str(raw.date) || !str(raw.categoryId)) return null;
    if (!oneOf(KINDS, raw.kind) || !num(raw.amount) || raw.amount <= 0) return null;
    if (raw.kind === "debt" && !(raw.categoryId in DEBT_CATEGORY_TYPE)) return null;
    return {
        id: raw.id,
        kind: raw.kind,
        subject: raw.subject,
        categoryId: raw.categoryId,
        amount: raw.amount,
        date: raw.date,
        time: optStr(raw.time),
        description: optStr(raw.description),
        receiptImage: optStr(raw.receiptImage),
        cardId: optStr(raw.cardId),
        partyId: optStr(raw.partyId),
        createdAt: optStr(raw.createdAt),
        remote: raw.remote === true || raw.id.startsWith(SERVER_ENTRY_PREFIX) ? true : undefined,
        source:
            isObj(raw.source) && oneOf(ENTRY_SOURCE_TYPES, raw.source.type) && str(raw.source.id)
                ? { type: raw.source.type, id: raw.source.id }
                : undefined,
    };
}

function cleanCategory(raw: unknown): ICategory | null {
    if (!isObj(raw) || !str(raw.id) || !str(raw.label)) return null;
    if (!oneOf(KINDS, raw.kind) || !oneOf(COLORS, raw.color)) return null;
    return { id: raw.id, label: raw.label, kind: raw.kind, color: raw.color };
}

function cleanCard(raw: unknown): ICard | null {
    if (!isObj(raw) || !str(raw.id) || !str(raw.label) || !str(raw.last4)) return null;
    if (!num(raw.balance) || !oneOf(GRADIENTS, raw.gradient)) return null;
    const expiryMonth = num(raw.expiryMonth) ? raw.expiryMonth : undefined;
    const expiryYear = num(raw.expiryYear) ? raw.expiryYear : undefined;
    const hasExpiry = hasValidExpiry(expiryMonth, expiryYear);
    return {
        id: raw.id,
        label: raw.label,
        balance: raw.balance,
        last4: raw.last4,
        expiryMonth: hasExpiry ? expiryMonth : undefined,
        expiryYear: hasExpiry ? expiryYear : undefined,
        gradient: raw.gradient,
    };
}

function cleanParty(raw: unknown): IParty | null {
    if (!isObj(raw) || !str(raw.id) || !str(raw.name) || !str(raw.createdAt) || !oneOf(PARTY_TYPES, raw.type)) return null;
    return {
        id: raw.id,
        slug: str(raw.slug) ? raw.slug : raw.id,
        name: raw.name,
        phone: optStr(raw.phone),
        type: raw.type,
        role: cleanRole(raw.role),
        address: cleanAddress(raw.address),
        createdAt: raw.createdAt,
        reminderDate: optStr(raw.reminderDate),
    };
}

const list = <T,>(raw: unknown, clean: (r: unknown) => T | null): T[] =>
    Array.isArray(raw) ? raw.map(clean).filter((x): x is T => x !== null) : [];

function cleanLinks(raw: unknown): Record<string, string> {
    if (!isObj(raw)) return {};
    const links: Record<string, string> = {};
    for (const [id, partyId] of Object.entries(raw)) {
        if (str(id) && str(partyId)) links[id] = partyId;
    }
    return links;
}

function cleanPendingEntries(raw: unknown, entries: IExpenseEntry[], categories: ICategory[]): BackupPendingEntry[] {
    const entriesById = new Map(entries.map((entry) => [entry.id, entry]));
    const seen = new Set<string>();
    const seenEntryIds = new Set<string>();
    const pending: BackupPendingEntry[] = (Array.isArray(raw) ? raw : []).flatMap((item) => {
        if (!isObj(item) || !str(item.clientRequestId) || !str(item.entryId) || !str(item.categoryName)) return [];
        if (!oneOf(COLORS, item.categoryColor) || seen.has(item.clientRequestId) || seenEntryIds.has(item.entryId)) return [];
        const entry = entriesById.get(item.entryId);
        if (!entry || (entry.kind !== "income" && entry.kind !== "expense")) return [];
        seen.add(item.clientRequestId);
        seenEntryIds.add(item.entryId);
        return [{
            clientRequestId: item.clientRequestId,
            entryId: item.entryId,
            categoryName: item.categoryName,
            categoryColor: item.categoryColor,
            serverId: optStr(item.serverId),
        }];
    });
    for (const entry of entries) {
        if (!entry.id.startsWith(LOCAL_ENTRY_PREFIX) || seenEntryIds.has(entry.id)) continue;
        if (seen.has(entry.id.slice(LOCAL_ENTRY_PREFIX.length))) continue;
        if (entry.kind !== "income" && entry.kind !== "expense") continue;
        const category = categories.find((item) => item.id === entry.categoryId && item.kind === entry.kind);
        if (!category) continue;
        const clientRequestId = entry.id.slice(LOCAL_ENTRY_PREFIX.length);
        if (!clientRequestId) continue;
        seen.add(clientRequestId);
        seenEntryIds.add(entry.id);
        pending.push({
            clientRequestId,
            entryId: entry.id,
            categoryName: category.label,
            categoryColor: category.color,
        });
    }
    return pending;
}

/** Accepts the shared dashboard v1 format and the original mobile v1 Udhaar-only format. */
export function parseBackup(text: string): KhataBackupData | null {
    try {
        const raw: unknown = JSON.parse(text);
        if (!isObj(raw) || raw.app !== APP || !num(raw.version) || raw.version < 1 || raw.version > VERSION) return null;
        if (!Array.isArray(raw.entries) || !Array.isArray(raw.parties)) return null;
        const entries = list(raw.entries, cleanEntry);
        const categories = list(raw.categories, cleanCategory);
        return {
            entries,
            categories,
            cards: list(raw.cards, cleanCard),
            parties: list(raw.parties, cleanParty),
            entryPartyLinks: cleanLinks(raw.entryPartyLinks),
            pendingEntries: cleanPendingEntries(raw.pendingEntries, entries, categories),
        };
    } catch {
        return null;
    }
}

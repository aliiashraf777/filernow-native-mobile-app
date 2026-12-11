// nativeApp\src\features\khata\lib\backup-guards.ts

import type { ICategory } from "@/features/khata/types/types";

/** Small type checks shared by every backup parser (Khata and Business Khata). A row that fails is skipped, never guessed. */

export const ENTRY_KINDS = ["expense", "income", "debt"] as const;
export const CATEGORY_COLORS = ["primary", "secondary", "warning", "info", "danger", "neutral"] as const;

export const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
export const str = (v: unknown): v is string => typeof v === "string" && v.length > 0;
export const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
export const optStr = (v: unknown) => (typeof v === "string" ? v : undefined);
export const optNum = (v: unknown) => (num(v) ? v : undefined);
export const oneOf = <T extends string>(list: readonly T[], v: unknown): v is T =>
    typeof v === "string" && (list as readonly string[]).includes(v);

/** Keeps the rows that pass `clean`, drops the rest. */
export const list = <T,>(raw: unknown, clean: (r: unknown) => T | null): T[] =>
    Array.isArray(raw) ? raw.map(clean).filter((x): x is T => x !== null) : [];

export function cleanCategory(raw: unknown): ICategory | null {
    if (!isObj(raw) || !str(raw.id) || !str(raw.label)) return null;
    if (!oneOf(ENTRY_KINDS, raw.kind) || !oneOf(CATEGORY_COLORS, raw.color)) return null;
    return { id: raw.id, label: raw.label, kind: raw.kind, color: raw.color };
}

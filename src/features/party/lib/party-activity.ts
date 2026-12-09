// nativeApp\src\features\party\lib\party-activity.ts

import type { EntryKind, IExpenseEntry } from "@/features/khata/types/types";
import { entrySortKey } from "@/lib/date-format";

export type ActivityFilter = "all" | EntryKind;
export const ACTIVITY_FILTERS: ActivityFilter[] = ["all", "income", "expense", "debt"];

/**
 * Everything linked to one party, newest first, with Daily money totals.
 * Read only: Activity never changes the party balance (only the Udhaar ledger does).
 * received = income from this party, paid = expense to this party.
 */
export function partyActivity(entries: IExpenseEntry[], partyId: string) {
    const rows = entries
        .filter((e) => e.partyId === partyId)
        .sort((a, b) => entrySortKey(b).localeCompare(entrySortKey(a)) || (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
    let received = 0;
    let paid = 0;
    const counts: Record<ActivityFilter, number> = { all: rows.length, income: 0, expense: 0, debt: 0 };
    for (const e of rows) {
        counts[e.kind]++;
        if (e.kind === "income") received += e.amount;
        else if (e.kind === "expense") paid += e.amount;
    }
    return { rows, received, paid, counts };
}

// nativeApp\src\features\khata\lib\transaction-sort.ts

import type { IExpenseEntry } from "@/features/khata/types/types";
import { entrySortKey } from "@/lib/date-format";

export type TransactionSortKey = "date_desc" | "date_asc" | "amount_desc" | "amount_asc" | "subject_asc";

export const TRANSACTION_COMPARATORS: Record<TransactionSortKey, (a: IExpenseEntry, b: IExpenseEntry) => number> = {
    date_desc: (a, b) => entrySortKey(b).localeCompare(entrySortKey(a)),
    date_asc: (a, b) => entrySortKey(a).localeCompare(entrySortKey(b)),
    amount_desc: (a, b) => b.amount - a.amount,
    amount_asc: (a, b) => a.amount - b.amount,
    subject_asc: (a, b) => a.subject.localeCompare(b.subject),
};

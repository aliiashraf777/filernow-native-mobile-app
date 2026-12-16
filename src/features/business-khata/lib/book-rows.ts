// nativeApp\src\features\business-khata\lib\book-rows.ts

import { pkr } from "@/features/khata/lib/debt";
import type { BillKind, BusinessKhataData, PaymentMethod } from "@/features/khata/types/business";

/** The three Business books, in tab order. */
export const BOOK_TABS = ["stockbook", "billbook", "cashbook"] as const;
export type BookTab = (typeof BOOK_TABS)[number];

/** in = money or goods coming in (green), out = going out (red), neutral = no direction. */
export type BookTone = "in" | "out" | "neutral";

/** One line in a book list and in its export. Each book gets its own rich row in 4B2 to 4B4; this is the shared first version. */
export type BookRow = { id: string; title: string; subtitle: string; value: string; tone: BookTone; search: string };

/** Everything a row needs from outside the book: names and translated words. Passed in so this file stays pure and testable. */
export type BookLabels = {
    partyName: (id?: string) => string | undefined;
    walkIn: string;
    uncategorized: string;
    kind: Record<BillKind, string>;
    method: Record<PaymentMethod, string>;
    formatDate: (date: string, time?: string) => string;
};

const join = (parts: (string | undefined)[]) => parts.filter(Boolean).join(" · ");
const row = (r: Omit<BookRow, "search">): BookRow => ({ ...r, search: `${r.title} ${r.subtitle}`.toLowerCase() });

/** Rows of one book, newest first (stock by last update). */
export function bookRows(tab: BookTab, data: BusinessKhataData, labels: BookLabels): BookRow[] {
    if (tab === "stockbook") {
        return [...data.stockItems]
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
            .map((item) =>
                row({
                    id: item.id,
                    title: item.name,
                    subtitle: join([item.sku, item.category, labels.partyName(item.supplierId)]),
                    value: pkr(item.sellRate),
                    tone: "neutral",
                }),
            );
    }
    if (tab === "billbook") {
        return [...data.bills]
            .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
            .map((bill) =>
                row({
                    id: bill.id,
                    title: bill.number,
                    subtitle: join([labels.partyName(bill.partyId) ?? labels.walkIn, labels.formatDate(bill.date.slice(0, 10))]),
                    value: labels.kind[bill.kind],
                    tone: bill.kind === "sale" ? "in" : "out",
                }),
            );
    }
    const category = new Map(data.cashCategories.map((c) => [c.id, c.label]));
    return [...data.cashEntries]
        .sort((a, b) => `${b.date}${b.time ?? ""}`.localeCompare(`${a.date}${a.time ?? ""}`) || b.createdAt.localeCompare(a.createdAt))
        .map((entry) =>
            row({
                id: entry.id,
                title: category.get(entry.categoryId) ?? labels.uncategorized,
                subtitle: join([labels.formatDate(entry.date.slice(0, 10), entry.time), labels.method[entry.method ?? "cash"], labels.partyName(entry.partyId), entry.note]),
                value: `${entry.direction === "in" ? "+" : "-"}${pkr(entry.amount)}`,
                tone: entry.direction,
            }),
        );
}

/** Rows whose title or subtitle contains the search text (already trimmed and lower case). */
export const searchRows = (rows: BookRow[], search: string) => (search ? rows.filter((r) => r.search.includes(search)) : rows);

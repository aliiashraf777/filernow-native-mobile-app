// nativeApp\src\features\khata\lib\debt.ts

import { DEBT_CATEGORY_TYPE, DEBT_TYPE_META, type DebtType, IExpenseEntry, type PartyType } from "../types/types";
import i18n from "@/i18n";
import { entrySortKey } from "@/lib/date-format";

/** The currency symbol. One place: amounts (`pkr`), amount inputs (`prefix`) and hidden balances all use it. */
export const CURRENCY = "Rs";
/** A balance hidden by the eye toggle. */
export const PKR_HIDDEN = `${CURRENCY} ••••`;
// Formats a raw numerical value into a standard Pakistani Rupee currency string layout with comma groups.
export const pkr = (n: number) => `${CURRENCY} ${n.toLocaleString("en-PK")}`;

// Extracts the immutable financial direction modifier (+1, -1, or 0) based on the transaction category ID matrix.
export function debtSign(e: Pick<IExpenseEntry, "kind" | "categoryId">): 1 | -1 | 0 {
    if (e.kind !== "debt") {
        return 0;
    }
    const t = DEBT_CATEGORY_TYPE[e.categoryId];
    return t ? DEBT_TYPE_META[t].sign : 0;
}

/**
 * Cash effect of an entry: 1 = money in, -1 = money out, 0 = none.
 * Income/expense follow their kind. Udhaar: borrowing or being repaid brings cash in, lending or repaying
 * sends it out, and "maaf" (forgiven) moves no cash at all.
 * Example: "liya" (you borrowed) -> 1, "diya" (you lent) -> -1, "diya_maaf" -> 0.
 */
export function cashFlow(e: Pick<IExpenseEntry, "kind" | "categoryId">): 1 | -1 | 0 {
    if (e.kind === "income") return 1;
    if (e.kind === "expense") return -1;
    const type = DEBT_CATEGORY_TYPE[e.categoryId];
    if (!type || type === "liya_maaf" || type === "diya_maaf") return 0;
    return debtSign(e) < 0 ? 1 : -1; // ledger sign -1 (you owe more / they owe less) = cash in
}

// Translated names (party namespace). Components showing them call useTranslation() so they re-render.
export const debtLabel = (categoryId: string) => {
    const type = DEBT_CATEGORY_TYPE[categoryId];
    return type ? i18n.t(`party:debtTypes.${type}.label`) : i18n.t("party:debtTypes.fallback");
};

export const partyTypeLabel = (type: PartyType) => i18n.t(`party:types.${type}`);

// Generates a lookup identity grouping key mapping directly to a specific account profile identifier or a lowercase text fallback.
export const debtKey = (e: Pick<IExpenseEntry, "partyId" | "subject">) =>
    e.partyId ?? `s:${e.subject.trim().toLowerCase()}`;

// Loops across the full array log history streams to accumulate and track net cash totals per customer or supplier key index.
export function debtBalances(entries: IExpenseEntry[]) {
    const m = new Map<string, number>();

    for (const e of entries) {
        const s = debtSign(e);
        if (s) {
            m.set(debtKey(e), (m.get(debtKey(e)) ?? 0) + s * e.amount);
        }
    }
    return m;
}

// Scans all net compiled totals to separate individual asset rows into clear global indicators: You Will Get vs You Will Give.
export function debtTotals(balances: Map<string, number>) {
    let youWillGet = 0;
    let youWillGive = 0;

    balances.forEach((b) => (b > 0 ? (youWillGet += b) : (youWillGive -= b)));
    return { youWillGet, youWillGive };
}

/** Net udhaar (you will get - you will give), counting only entries dated on or before `cutoff` ("YYYY-MM-DD"; none = all). */
export function netUdhaar(entries: IExpenseEntry[], cutoff?: string) {
    const upTo = cutoff ? entries.filter((e) => e.date.slice(0, 10) <= cutoff) : entries;
    const { youWillGet, youWillGive } = debtTotals(debtBalances(upTo));
    return youWillGet - youWillGive;
}

// Gathers individual immutable transactions, sorts them chronologically, and calculates a running row-by-row balance history list.
export function buildLedger(entries: IExpenseEntry[], key: string) {
    let bal = 0;

    return entries
        .filter((e) => e.kind === "debt" && debtKey(e) === key)
        .sort((a, b) => entrySortKey(a).localeCompare(entrySortKey(b)) || (a.createdAt ?? "").localeCompare(b.createdAt ?? ""))
        .map((entry) => {
            const sign = debtSign(entry) as 1 | -1;
            bal += sign * entry.amount;
            return { entry, sign, balance: bal };
        });
}

export type LedgerRow = ReturnType<typeof buildLedger>[number];

/**
 * The Udhaar type a payment settles (the settlement toggle, P5).
 * Money received from a party pays back udhaar you gave ("diya_wapis_liya", balance goes down).
 * Money paid to a party pays back udhaar you took ("liya_wapis_diya", balance goes up).
 */
export const settlementDebtType = (kind: "income" | "expense"): DebtType =>
    kind === "income" ? "diya_wapis_liya" : "liya_wapis_diya";

/** True for the Udhaar entry that a Daily entry created through the settlement toggle. */
export const isSettlementOf = (e: Pick<IExpenseEntry, "source">, dailyId: string) =>
    e.source?.type === "daily" && e.source.id === dailyId;

/** A party's Udhaar balance without the settlement of `dailyId` (the "before" state while that entry is edited). */
export const balanceBefore = (entries: IExpenseEntry[], partyId: string, dailyId?: string) =>
    debtBalances(dailyId ? entries.filter((e) => !isSettlementOf(e, dailyId)) : entries).get(partyId) ?? 0;

/**
 * The most a payment can settle: what is owed in its direction, never more than the payment itself.
 * Income settles what they owe you (balance > 0), expense settles what you owe them (balance < 0).
 * Example: they owe 11,000 and pay 50,000 -> 11,000 settles the udhaar, 39,000 stays income.
 * A settlement never flips the balance: that would turn a payment into new udhaar.
 */
export const settlementCap = (kind: "income" | "expense", balance: number, amount: number) =>
    Math.max(0, Math.min(amount, kind === "income" ? balance : -balance));

/** Amount settled by each Daily entry, keyed by the Daily entry id. */
export function settledByDaily(entries: IExpenseEntry[]) {
    const m = new Map<string, number>();
    for (const e of entries) if (e.kind === "debt" && e.source?.type === "daily") m.set(e.source.id, e.amount);
    return m;
}

/**
 * Entries with income/expense reduced to their own part: the settled share is udhaar, not income or expense.
 * Use it for income/expense totals only. Cash and card balances keep the full amount (all of it moved).
 * Pass `settled` from the full entry list when `entries` is a filtered slice without the Udhaar rows.
 */
export function ownAmounts(entries: IExpenseEntry[], settled = settledByDaily(entries)) {
    if (settled.size === 0) return entries;
    return entries.map((e) => {
        const part = e.kind === "debt" ? 0 : (settled.get(e.id) ?? 0);
        return part ? { ...e, amount: e.amount - part } : e;
    });
}

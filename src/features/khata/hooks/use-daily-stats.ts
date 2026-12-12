// nativeApp\src\features\khata\hooks\use-daily-stats.ts

import type { SymbolViewProps } from "expo-symbols";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { useBusinessData } from "@/features/khata/hooks/use-business-data";
import { cashFlow, debtBalances, debtTotals, netUdhaar, ownAmounts, pkr } from "@/features/khata/lib/debt";
import type { EntryKind, FilterTab, IExpenseEntry, IExpenseStatItem } from "@/features/khata/types/types";
import { lastMonthEnd } from "@/lib/date-format";
import { localMonthKey, monthOverMonth, trendBetween, type Trend } from "@/lib/month-trend";

export type StatItem = IExpenseStatItem & { filter: FilterTab; ctaLabel?: string };

const ICONS = {
    balance: { ios: "creditcard.fill", android: "account_balance_wallet", web: "account_balance_wallet" },
    income: { ios: "arrow.up.right", android: "trending_up", web: "trending_up" },
    expense: { ios: "arrow.down.right", android: "trending_down", web: "trending_down" },
    debt: { ios: "arrow.left.arrow.right", android: "swap_horiz", web: "swap_horiz" },
} as const satisfies Record<string, SymbolViewProps["name"]>;

/** This month vs last month for one kind (income or expense). */
const kindTrend = (entries: IExpenseEntry[], kind: EntryKind): Trend =>
    monthOverMonth(
        entries.filter((e) => e.kind === kind),
        (e) => e.date,
        (e) => e.amount,
    );

export function useDailyStats(): StatItem[] {
    const { t } = useTranslation("khata");
    const { entries, cards } = useBusinessData();

    return useMemo<StatItem[]>(() => {
        // income/expense count only their own part: a settled share is udhaar, not income or expense
        const own = ownAmounts(entries);
        const sum = (kind: EntryKind) => own.filter((e) => e.kind === kind).reduce((s, e) => s + e.amount, 0);
        const { youWillGet, youWillGive } = debtTotals(debtBalances(entries));
        const cardsBalance = cards.reduce((s, c) => s + c.balance, 0);

        // The card shows a BALANCE, so its trend compares the balance now with the balance at the start of
        // this month (= end of last month). That is today's balance minus this month's card cash flow.
        const monthStart = `${localMonthKey(new Date())}-01`;
        const flowThisMonth = entries
            .filter((e) => e.cardId && e.kind !== "debt" && e.date.slice(0, 10) >= monthStart)
            .reduce((s, e) => s + cashFlow(e) * e.amount, 0);
        const startBalance = cardsBalance - flowThisMonth;
        const bal = trendBetween(cardsBalance, startBalance);

        const inc = kindTrend(own, "income");
        const exp = kindTrend(own, "expense");

        // The card shows NET udhaar |get - give|, so its trend compares that exposure now with the end of last month.
        const cutoff = lastMonthEnd();
        const exposureNow = Math.abs(netUdhaar(entries));
        const exposureBefore = Math.abs(netUdhaar(entries, cutoff));
        const debt = trendBetween(exposureNow, exposureBefore);

        const label = t("trend.vsLastMonth");

        return [
            {
                id: "balance", title: t("daily.stats.balance"), value: pkr(cardsBalance),
                trendDirection: bal.direction, trendPercent: bal.percent, trendLabel: label,
                icon: ICONS.balance, chip: "green", isPositive: bal.direction === "up", filter: "all",
            },
            {
                id: "income", title: t("daily.stats.income"), value: pkr(sum("income")),
                trendDirection: inc.direction, trendPercent: inc.percent, trendLabel: label,
                icon: ICONS.income, chip: "blue", isPositive: inc.direction === "up", filter: "income", ctaLabel: t("daily.add.income"),
            },
            {
                id: "expense", title: t("daily.stats.expense"), value: pkr(sum("expense")),
                trendDirection: exp.direction, trendPercent: exp.percent, trendLabel: label,
                icon: ICONS.expense, chip: "purple", isPositive: exp.direction === "down", filter: "expense", ctaLabel: t("daily.add.expense"),
            },
            {
                id: "debt", title: t("daily.stats.debt"), value: pkr(Math.abs(youWillGet - youWillGive)),
                trendDirection: debt.direction, trendPercent: debt.percent, trendLabel: label,
                icon: ICONS.debt, chip: "red", isPositive: debt.direction === "down", filter: "debt", ctaLabel: t("daily.add.debt"),
            },
        ];
    }, [entries, cards, t]);
}
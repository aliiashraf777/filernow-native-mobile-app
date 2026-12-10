// nativeApp\src\hooks\use-daily-charts.ts
// nativeApp\src\features\khata\hooks\use-daily-charts.ts

import { useMemo } from "react";

import { useBusinessData } from "@/features/khata/hooks/use-business-data";
import { ownAmounts } from "@/features/khata/lib/debt";
import { GRAIN, type Granularity, type TrendRow, buildTrend } from "@/features/khata/lib/trend";
import type { ICategoryBreakdownItem } from "@/features/khata/types/types";

/** Everything the Daily Khata charts need, for the active business. */
export function useDailyCharts() {
    const { entries, categories } = useBusinessData();

    return useMemo(() => {
        // a settled share is udhaar, not income or expense
        const own = ownAmounts(entries);
        const trends = {
            day: buildTrend(own, GRAIN.day.keyFn, GRAIN.day.limit),
            week: buildTrend(own, GRAIN.week.keyFn, GRAIN.week.limit),
            month: buildTrend(own, GRAIN.month.keyFn, GRAIN.month.limit),
        } satisfies Record<Granularity, TrendRow[]>;

        const totals = categories
            .map((category) => ({
                category,
                amount: own.filter((e) => e.kind === "expense" && e.categoryId === category.id).reduce((s, e) => s + e.amount, 0),
            }))
            .filter((c) => c.amount > 0);
        const total = totals.reduce((s, c) => s + c.amount, 0);
        const breakdown: ICategoryBreakdownItem[] = totals
            .map((c) => ({ ...c, percentOfTotal: total > 0 ? Math.round((c.amount / total) * 100) : 0 }))
            .sort((a, b) => b.amount - a.amount);

        return { trends, breakdown, total };
    }, [entries, categories]);
}
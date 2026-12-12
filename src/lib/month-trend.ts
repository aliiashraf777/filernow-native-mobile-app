// nativeApp\src\lib\month-trend.ts

/**
 * Month over month trend for stat cards (Daily, Udhaar, and the Business books from 4B1).
 * Every card shows "x% vs last month": the change as a whole percent plus its direction.
 */
export type Trend = { percent: number; direction: "up" | "down" };

/** Nothing to compare against (blank data, or nothing last month): 0%, shown as a neutral chip. */
export const FLAT_TREND: Trend = { percent: 0, direction: "up" };

/** "YYYY-MM" in LOCAL time. toISOString() is UTC: on the 1st of a month in Pakistan it would still be last month. */
export const localMonthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

/** Moves a "YYYY-MM" key by whole months (handles the year change). */
export const shiftMonth = (key: string, offset: number) => {
    const [y, m] = key.split("-").map(Number);
    return localMonthKey(new Date(y, m - 1 + offset, 1));
};

/** Change from `previous` to `current`. A previous value of 0 gives FLAT_TREND. */
export function trendBetween(current: number, previous: number): Trend {
    if (previous === 0) return FLAT_TREND;
    return {
        percent: Math.round((Math.abs(current - previous) / Math.abs(previous)) * 100),
        direction: current >= previous ? "up" : "down",
    };
}

/** Sums the rows dated this month and last month (by `dateOf`, "YYYY-MM-DD..." strings) and compares them. */
export function monthOverMonth<T>(
    rows: readonly T[],
    dateOf: (row: T) => string,
    amountOf: (row: T) => number,
    now: Date = new Date(),
): Trend {
    const thisMonth = localMonthKey(now);
    const lastMonth = shiftMonth(thisMonth, -1);
    let current = 0;
    let previous = 0;
    for (const row of rows) {
        const key = dateOf(row).slice(0, 7);
        if (key === thisMonth) current += amountOf(row);
        else if (key === lastMonth) previous += amountOf(row);
    }
    return trendBetween(current, previous);
}

// nativeApp\src\lib\__tests__\month-trend.test.ts

import { describe, expect, it } from "@jest/globals";

import { FLAT_TREND, localMonthKey, monthOverMonth, shiftMonth, trendBetween } from "@/lib/month-trend";

type Row = { date: string; amount: number };
const dateOf = (r: Row) => r.date;
const amountOf = (r: Row) => r.amount;

describe("month trend", () => {
    it("builds local month keys and shifts across the year", () => {
        expect(localMonthKey(new Date(2026, 0, 1))).toBe("2026-01");
        expect(shiftMonth("2026-01", -1)).toBe("2025-12");
        expect(shiftMonth("2025-12", 1)).toBe("2026-01");
    });

    it("compares two values as a rounded percent with a direction", () => {
        expect(trendBetween(150, 100)).toEqual({ percent: 50, direction: "up" });
        expect(trendBetween(50, 100)).toEqual({ percent: 50, direction: "down" });
        expect(trendBetween(-30, -20)).toEqual({ percent: 50, direction: "down" });
        expect(trendBetween(100, 100)).toEqual({ percent: 0, direction: "up" });
    });

    it("is flat when there is nothing to compare against", () => {
        expect(trendBetween(500, 0)).toBe(FLAT_TREND);
        expect(monthOverMonth<Row>([], dateOf, amountOf)).toBe(FLAT_TREND);
    });

    it("sums this month against last month and ignores older months", () => {
        const now = new Date(2026, 0, 15); // January 2026, so last month is December 2025
        const rows: Row[] = [
            { date: "2026-01-02", amount: 300 },
            { date: "2026-01-20T10:00", amount: 100 },
            { date: "2025-12-31", amount: 200 },
            { date: "2025-11-10", amount: 9999 },
        ];
        expect(monthOverMonth(rows, dateOf, amountOf, now)).toEqual({ percent: 100, direction: "up" });
    });
});

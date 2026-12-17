// nativeApp\src\features\business-khata\data\demo-business-khata.ts

import { DEMO_EXAMPLE_PARTY_ID } from "@/features/khata/data/dummy-entries";
import { type BusinessKhataData, DEFAULT_BILL_SETTINGS, EMPTY_BUSINESS_KHATA } from "@/features/khata/types/business";
import { localDate } from "@/lib/date-format";

/** A day `back` days before `today`, as YYYY-MM-DD. */
const daysAgo = (today: Date, back: number) => localDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() - back));

/**
 * Practice data for Demo mode. Sales and purchases both use Ali Ashraf (the demo example party, a partner), a Khata demo party, so chips and the
 * party screen link up. Never in backups. Bills arrive with the Billbook (4B4).
 */
export function createDemoBusinessKhata(today = new Date()): BusinessKhataData {
    // Ali Ashraf is a partner (sells to you and buys from you), so every demo example uses him
    const supplier = DEMO_EXAMPLE_PARTY_ID;
    const customer = DEMO_EXAMPLE_PARTY_ID;
    const at = today.toISOString();
    return {
        ...EMPTY_BUSINESS_KHATA,
        stockItems: [
            { id: "demo-s1", name: "Basmati Rice 5 kg", category: "Grocery", unit: "pack", buyRate: 1850, sellRate: 2100, openingQty: 40, lowStockAt: 10, supplierId: supplier, createdAt: at, updatedAt: at },
            { id: "demo-s2", name: "Cooking Oil 1 litre", category: "Grocery", unit: "pcs", buyRate: 520, sellRate: 590, openingQty: 60, lowStockAt: 15, supplierId: supplier, createdAt: at, updatedAt: at },
            { id: "demo-s3", name: "Sugar", category: "Grocery", unit: "kg", buyRate: 150, sellRate: 170, openingQty: 8, lowStockAt: 10, createdAt: at, updatedAt: at },
            { id: "demo-s4", name: "Tea 950 g", category: "Beverages", unit: "pack", buyRate: 1650, sellRate: 1850, openingQty: 0, lowStockAt: 5, supplierId: supplier, createdAt: at, updatedAt: at },
        ],
        stockMoves: [
            { id: "demo-m1", itemId: "demo-s1", kind: "out", qty: 6, rate: 2100, date: daysAgo(today, 2), reason: "sale", partyId: customer, createdAt: at },
            { id: "demo-m2", itemId: "demo-s2", kind: "in", qty: 24, rate: 520, date: daysAgo(today, 5), reason: "purchase", partyId: supplier, createdAt: at },
            { id: "demo-m3", itemId: "demo-s2", kind: "out", qty: 10, rate: 590, date: daysAgo(today, 1), reason: "sale", createdAt: at },
        ],
        cashCategories: [
            { id: "demo-cc-sale", label: "Sale", kind: "income", color: "primary" },
            { id: "demo-cc-purchase", label: "Purchase", kind: "expense", color: "warning" },
            { id: "demo-cc-rent", label: "Rent", kind: "expense", color: "info" },
        ],
        cashEntries: [
            { id: "demo-c1", direction: "in", amount: 12600, date: daysAgo(today, 2), categoryId: "demo-cc-sale", method: "cash", partyId: customer, createdAt: at },
            { id: "demo-c2", direction: "in", amount: 5900, date: daysAgo(today, 1), categoryId: "demo-cc-sale", method: "jazzcash", createdAt: at },
            { id: "demo-c3", direction: "out", amount: 12480, date: daysAgo(today, 5), categoryId: "demo-cc-purchase", method: "bank", partyId: supplier, createdAt: at },
            { id: "demo-c4", direction: "out", amount: 25000, date: daysAgo(today, 9), categoryId: "demo-cc-rent", method: "easypaisa", createdAt: at },
        ],
        openingCash: 50000,
        settings: { ...DEFAULT_BILL_SETTINGS, businessName: "Demo Store" },
    };
}

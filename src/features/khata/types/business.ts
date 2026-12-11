// nativeApp\src\features\khata\types\business.ts

import type { ICategory } from "@/features/khata/types/types";

/** Business Khata domain types (kickoff section 3). Derived values (stock on hand, bill totals and status, cash in hand) are never stored. */

export const STOCK_UNIT_PRESETS = ["pcs", "kg", "g", "litre", "ml", "dozen", "box", "pack", "meter"] as const;
export type StockUnitPreset = (typeof STOCK_UNIT_PRESETS)[number];

export interface IStockItem {
    id: string;
    name: string;
    sku?: string;
    category?: string;
    /** A preset key or custom text. */
    unit: string;
    buyRate: number;
    sellRate: number;
    openingQty: number;
    lowStockAt?: number;
    /** A supplier party (P7); name and phone always come from the party. */
    supplierId?: string;
    note?: string;
    createdAt: string;
    updatedAt: string;
}

export const STOCK_MOVE_KINDS = ["in", "out", "adjust"] as const;
export type StockMoveKind = (typeof STOCK_MOVE_KINDS)[number];
export const STOCK_MOVE_REASONS = ["purchase", "sale", "return", "damage", "manual"] as const;
export type StockMoveReason = (typeof STOCK_MOVE_REASONS)[number];

export interface IStockMove {
    id: string;
    itemId: string;
    kind: StockMoveKind;
    qty: number;
    rate: number;
    date: string;
    reason?: StockMoveReason;
    partyId?: string;
    billId?: string;
    note?: string;
    createdAt: string;
}

export const BILL_KINDS = ["sale", "purchase"] as const;
export type BillKind = (typeof BILL_KINDS)[number];
export const BILL_TEMPLATES = ["classic", "modern", "receipt"] as const;
export type BillTemplateId = (typeof BILL_TEMPLATES)[number];
export const DISCOUNT_TYPES = ["amount", "percent"] as const;
export type DiscountType = (typeof DISCOUNT_TYPES)[number];

export interface IBillLine {
    id: string;
    itemId?: string;
    name: string;
    unit?: string;
    qty: number;
    rate: number;
}

export interface IBill {
    id: string;
    kind: BillKind;
    /** "INV 0001" / "PUR 0001", per business. */
    number: string;
    /** No party = walk in customer: no ledger posting. */
    partyId?: string;
    date: string;
    dueDate?: string;
    lines: IBillLine[];
    discount: number;
    discountType: DiscountType;
    taxPercent: number;
    note?: string;
    templateId: BillTemplateId;
    updateStock: boolean;
    createdAt: string;
    updatedAt: string;
}

/** How the money moved. Every method counts in cash in hand (kickoff section 8, item 13); it is a label and a filter. Same values as the web `paymentMethod`. */
export const PAYMENT_METHODS = ["cash", "bank", "jazzcash", "easypaisa"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const CASH_DIRECTIONS = ["in", "out"] as const;
export type CashDirection = (typeof CASH_DIRECTIONS)[number];

export interface ICashEntry {
    id: string;
    direction: CashDirection;
    amount: number;
    date: string;
    time?: string;
    categoryId: string;
    /** Missing reads as "cash". */
    method?: PaymentMethod;
    partyId?: string;
    /** A payment against a bill; the bill's paid amount is derived from these. */
    billId?: string;
    note?: string;
    createdAt: string;
}

export interface IBillSettings {
    businessName: string;
    address?: string;
    phone?: string;
    taxId?: string;
    footer?: string;
    templateId: BillTemplateId;
    /** A colour token name from src/theme/tokens.js, never a hex value. */
    accent: string;
    showUnit: boolean;
    showDiscount: boolean;
}

export interface BusinessKhataData {
    stockItems: IStockItem[];
    stockMoves: IStockMove[];
    bills: IBill[];
    cashEntries: ICashEntry[];
    /** Its own list (decision 5): in → kind "income", out → kind "expense". Defaults arrive with the Cashbook (4B3). */
    cashCategories: ICategory[];
    openingCash: number;
    settings: IBillSettings;
}

export const DEFAULT_BILL_SETTINGS: IBillSettings = {
    businessName: "",
    templateId: "classic",
    accent: "primary",
    showUnit: true,
    showDiscount: true,
};

export const EMPTY_BUSINESS_KHATA: BusinessKhataData = {
    stockItems: [],
    stockMoves: [],
    bills: [],
    cashEntries: [],
    cashCategories: [],
    openingCash: 0,
    settings: DEFAULT_BILL_SETTINGS,
};

// nativeApp\src\features\khata\types\types.ts

// REPLACED: Swapped vector icons out for Apple SF Symbols support via expo-symbols
import type { SymbolViewProps } from "expo-symbols";

export type TrendDirectionTy = "up" | "down";
export type StatChipVariantTy = "green" | "blue" | "purple" | "red";

export type TrendDirection = TrendDirectionTy;
export type StatChipVariant = StatChipVariantTy;

export interface IExpenseStatItem {
    id: string;
    title: string;
    value: string;          // pre-formatted currency string from backend/formatter
    trendDirection: TrendDirectionTy;
    trendPercent: number;    // e.g. 16, 2, 23, 4, sign is implied by trendDirection
    trendLabel: string;      // "Increase since last month."
    isPositive: boolean;     // whether the trend is good news; independent of arrow direction
    icon: SymbolViewProps["name"]; // REPLACED: Strongly typed SF Symbol literal name string
    chip: StatChipVariantTy;
}

export type EntryKind = "expense" | "income" | "debt";

export interface ICategory {
    id: string;
    label: string;
    kind: EntryKind;
    color: "primary" | "secondary" | "warning" | "info" | "danger" | "neutral";
    localOnly?: boolean;
}

export interface IExpenseEntry {
    id: string;
    cardId?: string;         // persisted so edit/delete can reconcile card balance
    kind: EntryKind;
    subject: string;
    categoryId: string;      // references ICategory.id
    amount: number;
    date: string;            // ISO string
    time?: string;
    description?: string;
    receiptImage?: string;   // base64 / local file URI
    partyId?: string;
    createdAt?: string;      // ISO timestamp, orders same-day entries in ledgers
    /** Stored on the server (income/expense). The API can't edit or delete these yet. */
    remote?: boolean;
    /** Set on a derived Udhaar entry: the record that created it (a Daily entry now, bills and cash in 4B). */
    source?: IEntrySource;
}

export type EntrySourceType = "bill" | "cash" | "daily";
export const ENTRY_SOURCE_TYPES: readonly EntrySourceType[] = ["bill", "cash", "daily"];
export interface IEntrySource {
    type: EntrySourceType;
    id: string;
}

export type SortField = "date" | "amount" | "subject";
export type SortDirection = "asc" | "desc";

export interface ICategoryBreakdownItem {
    category: ICategory;
    amount: number;
    percentOfTotal: number;
}

export interface IExpenseManagerSummary {
    isSetup: boolean;
    balance: number;
    totalIncome: number;
    totalExpenses: number;
    linkedAccountLast4: string;
    asOfLabel: string;
}

export interface ICard {
    id: string;
    label: string;
    balance: number;
    last4: string;
    localOnly?: boolean;
    /** Only known if the card was added on this phone (the server doesn't return expiry). */
    expiryMonth?: number;
    expiryYear?: number;
    gradient: "primary" | "secondary" | "dark";
}

export type FilterTab = "all" | EntryKind;

export const KHATA_LABELS: Record<EntryKind, {
    title: string;
    verb: string;
    noun: string;
    subjectLabel: string;
    subjectPlaceholder: string;
    categoryHint: string;
    cardLabel?: string;
}> = {
    income: {
        title: "Total Aamdani",
        verb: "Add Aamdani",
        noun: "Aamdani",
        subjectLabel: "Kis se aamdani? (jaise: Salary, Sales)",
        subjectPlaceholder: "Ahmed se payment",
        categoryHint: "jaise: Salary, Sales",
        cardLabel: "Kis card me jama karein (optional)"
    },
    expense: {
        title: "Total Kharcha",
        verb: "Add Kharcha",
        noun: "Kharcha",
        subjectLabel: "Kis cheez ka kharcha? (jaise: Bijli, Grocery)",
        subjectPlaceholder: "Bijli ka bill",
        categoryHint: "jaise: Food, Rent",
        cardLabel: "Kis card se kharcha karein (optional)"
    },
    debt: {
        title: "Total Udhaar",
        verb: "Add Udhaar",
        noun: "Udhaar",
        subjectLabel: "Kis ka udhaar? (jaise: Ali Bhai, Bank Loan)",
        subjectPlaceholder: "Ali Bhai",
        categoryHint: "Udhaar ki qism",
    },
};

export const MAX_CARDS = 3;

export type DebtType = "liya" | "diya" | "liya_wapis_diya" | "diya_wapis_liya" | "liya_maaf" | "diya_maaf";

export const DEBT_TYPE_META: Record<
    DebtType,
    {
        categoryId: string;
        label: string;
        sign: 1 | -1;
        color: ICategory["color"];
    }
> = {
    liya: {
        categoryId: "cat-udhaar-liya",
        label: "Udhaar liya",
        sign: -1,
        color: "danger"
    },
    diya: {
        categoryId: "cat-udhaar-diya",
        label: "Udhaar diya",
        sign: 1,
        color: "info"
    },
    liya_wapis_diya: {
        categoryId: "cat-udhaar-liya-wapis-diya",
        label: "Liya udhaar wapis diya",
        sign: 1,
        color: "warning"
    },
    diya_wapis_liya: {
        categoryId: "cat-udhaar-diya-wapis-liya",
        label: "Diya udhaar wapis liya",
        sign: -1,
        color: "secondary"
    },
    liya_maaf: {
        categoryId: "cat-udhaar-liya-maaf",
        label: "Liya udhaar maaf hua",
        sign: 1,
        color: "neutral"
    },
    diya_maaf: {
        categoryId: "cat-udhaar-diya-maaf",
        label: "Diya udhaar maaf kiya",
        sign: -1,
        color: "neutral"
    },
};

export const DEBT_CATEGORY_TYPE: Record<string, DebtType> = Object.fromEntries(
    (
        Object.entries(DEBT_TYPE_META) as [
            DebtType,
            (typeof DEBT_TYPE_META)[DebtType]
        ][]
    ).map(([t, m]) => [m.categoryId, t])
);

/** partner: someone you both sell to and buy from (or a business partner); any Udhaar type fits. */
export const PARTY_TYPES = ["customer", "supplier", "partner"] as const;

export type PartyType = (typeof PARTY_TYPES)[number];

// Display names live in party:types.<type> (see partyTypeLabel in khata/lib/debt).

/**
 * Role presets (display label only). Each suggests a type when picked; the type still drives the Udhaar sign rules.
 * Labels live in party:roles.<key>. "other" means custom text, stored as the role itself (max PARTY_ROLE_MAX).
 */
export const PARTY_ROLE_DEFAULT_TYPE = {
    customer: "customer",
    supplier: "supplier",
    partner: "partner",
    wholesaler: "supplier",
    retailer: "customer",
    distributor: "supplier",
    employee: "supplier",
    landlord: "supplier",
    lender: "supplier",
    borrower: "customer",
    family: "customer",
    other: "customer",
} as const satisfies Record<string, PartyType>;

export type PartyRolePreset = keyof typeof PARTY_ROLE_DEFAULT_TYPE;
export const PARTY_ROLE_PRESETS = Object.keys(PARTY_ROLE_DEFAULT_TYPE) as PartyRolePreset[];
export const PARTY_ROLE_MAX = 24;
export const PARTY_ADDRESS_MAX = 160;

export interface IParty {
    id: string;
    slug: string; // used in URLs, e.g. "ali-ashraf-3fa9c"
    name: string;
    phone?: string;
    type: PartyType;
    /** A PartyRolePreset key or custom text (max PARTY_ROLE_MAX). Optional, display only. */
    role?: string;
    /** Optional, shown on invoices later (4B4). */
    address?: string;
    createdAt: string;
    reminderDate?: string; // YYYY-MM-DD
}

// Labels and hints for each debt type live in party:debtTypes.<type> (translated).

// APPENDED: Clean partial type matching your request configuration parameters
export type NewParty = Pick<IParty, "name" | "phone" | "type" | "role" | "address">;
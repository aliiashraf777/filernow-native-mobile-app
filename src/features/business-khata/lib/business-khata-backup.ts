// nativeApp\src\features\business-khata\lib\business-khata-backup.ts

import { cleanCategory, isObj, list, num, oneOf, optNum, optStr, str } from "@/features/khata/lib/backup-guards";
import {
    BILL_KINDS,
    BILL_TEMPLATES,
    type BusinessKhataData,
    CASH_DIRECTIONS,
    DEFAULT_BILL_SETTINGS,
    DISCOUNT_TYPES,
    type IBill,
    type IBillLine,
    type IBillSettings,
    type ICashEntry,
    type IStockItem,
    type IStockMove,
    PAYMENT_METHODS,
    STOCK_MOVE_KINDS,
    STOCK_MOVE_REASONS,
} from "@/features/khata/types/business";

/**
 * The `businessKhata` key of the shared backup (format v1, decision 8). Every row is checked; a bad
 * row is skipped, never guessed. Derived values are not in the file, so nothing here can drift.
 */

const positive = (v: unknown): v is number => num(v) && v > 0;
const notNegative = (v: unknown): v is number => num(v) && v >= 0;

function cleanStockItem(raw: unknown): IStockItem | null {
    if (!isObj(raw) || !str(raw.id) || !str(raw.name) || !str(raw.unit) || !str(raw.createdAt)) return null;
    if (!notNegative(raw.buyRate) || !notNegative(raw.sellRate) || !notNegative(raw.openingQty)) return null;
    return {
        id: raw.id,
        name: raw.name,
        sku: optStr(raw.sku),
        category: optStr(raw.category),
        unit: raw.unit,
        buyRate: raw.buyRate,
        sellRate: raw.sellRate,
        openingQty: raw.openingQty,
        lowStockAt: notNegative(raw.lowStockAt) ? raw.lowStockAt : undefined,
        supplierId: optStr(raw.supplierId),
        note: optStr(raw.note),
        createdAt: raw.createdAt,
        updatedAt: str(raw.updatedAt) ? raw.updatedAt : raw.createdAt,
    };
}

function cleanStockMove(raw: unknown): IStockMove | null {
    if (!isObj(raw) || !str(raw.id) || !str(raw.itemId) || !str(raw.date) || !str(raw.createdAt)) return null;
    // "adjust" may correct stock down, so only its quantity can be negative
    if (!oneOf(STOCK_MOVE_KINDS, raw.kind) || !num(raw.qty) || (raw.kind !== "adjust" && raw.qty <= 0)) return null;
    if (!notNegative(raw.rate)) return null;
    return {
        id: raw.id,
        itemId: raw.itemId,
        kind: raw.kind,
        qty: raw.qty,
        rate: raw.rate,
        date: raw.date,
        reason: oneOf(STOCK_MOVE_REASONS, raw.reason) ? raw.reason : undefined,
        partyId: optStr(raw.partyId),
        billId: optStr(raw.billId),
        note: optStr(raw.note),
        createdAt: raw.createdAt,
    };
}

function cleanBillLine(raw: unknown): IBillLine | null {
    if (!isObj(raw) || !str(raw.id) || !str(raw.name) || !positive(raw.qty) || !notNegative(raw.rate)) return null;
    return { id: raw.id, itemId: optStr(raw.itemId), name: raw.name, unit: optStr(raw.unit), qty: raw.qty, rate: raw.rate };
}

function cleanBill(raw: unknown): IBill | null {
    if (!isObj(raw) || !str(raw.id) || !oneOf(BILL_KINDS, raw.kind) || !str(raw.number) || !str(raw.date) || !str(raw.createdAt)) return null;
    const lines = list(raw.lines, cleanBillLine);
    if (lines.length === 0) return null;
    return {
        id: raw.id,
        kind: raw.kind,
        number: raw.number,
        partyId: optStr(raw.partyId),
        date: raw.date,
        dueDate: optStr(raw.dueDate),
        lines,
        discount: notNegative(raw.discount) ? raw.discount : 0,
        discountType: oneOf(DISCOUNT_TYPES, raw.discountType) ? raw.discountType : "amount",
        taxPercent: notNegative(raw.taxPercent) ? raw.taxPercent : 0,
        note: optStr(raw.note),
        templateId: oneOf(BILL_TEMPLATES, raw.templateId) ? raw.templateId : "classic",
        updateStock: raw.updateStock === true,
        createdAt: raw.createdAt,
        updatedAt: str(raw.updatedAt) ? raw.updatedAt : raw.createdAt,
    };
}

function cleanCashEntry(raw: unknown): ICashEntry | null {
    if (!isObj(raw) || !str(raw.id) || !oneOf(CASH_DIRECTIONS, raw.direction) || !positive(raw.amount)) return null;
    if (!str(raw.date) || !str(raw.categoryId) || !str(raw.createdAt)) return null;
    return {
        id: raw.id,
        direction: raw.direction,
        amount: raw.amount,
        date: raw.date,
        time: optStr(raw.time),
        categoryId: raw.categoryId,
        // an unknown method reads as cash, the same as a missing one
        method: oneOf(PAYMENT_METHODS, raw.method) ? raw.method : undefined,
        partyId: optStr(raw.partyId),
        billId: optStr(raw.billId),
        note: optStr(raw.note),
        createdAt: raw.createdAt,
    };
}

function cleanSettings(raw: unknown): IBillSettings {
    if (!isObj(raw)) return DEFAULT_BILL_SETTINGS;
    return {
        businessName: optStr(raw.businessName) ?? "",
        address: optStr(raw.address),
        phone: optStr(raw.phone),
        taxId: optStr(raw.taxId),
        footer: optStr(raw.footer),
        templateId: oneOf(BILL_TEMPLATES, raw.templateId) ? raw.templateId : DEFAULT_BILL_SETTINGS.templateId,
        accent: str(raw.accent) ? raw.accent : DEFAULT_BILL_SETTINGS.accent,
        showUnit: typeof raw.showUnit === "boolean" ? raw.showUnit : DEFAULT_BILL_SETTINGS.showUnit,
        showDiscount: typeof raw.showDiscount === "boolean" ? raw.showDiscount : DEFAULT_BILL_SETTINGS.showDiscount,
    };
}

/** `undefined` when the file has no (or an unusable) `businessKhata` key: older and dashboard backups. */
export function parseBusinessKhata(raw: unknown): BusinessKhataData | undefined {
    if (!isObj(raw)) return undefined;
    const stockItems = list(raw.stockItems, cleanStockItem);
    const itemIds = new Set(stockItems.map((item) => item.id));
    return {
        stockItems,
        // a movement without its item would count stock for nothing
        stockMoves: list(raw.stockMoves, cleanStockMove).filter((move) => itemIds.has(move.itemId)),
        bills: list(raw.bills, cleanBill),
        cashEntries: list(raw.cashEntries, cleanCashEntry),
        cashCategories: list(raw.cashCategories, cleanCategory),
        openingCash: optNum(raw.openingCash) ?? 0,
        settings: cleanSettings(raw.settings),
    };
}

/** True when there is nothing worth writing to a backup. */
export const isEmptyBusinessKhata = (data: BusinessKhataData) =>
    data.stockItems.length + data.stockMoves.length + data.bills.length + data.cashEntries.length + data.cashCategories.length === 0 &&
    data.openingCash === 0;

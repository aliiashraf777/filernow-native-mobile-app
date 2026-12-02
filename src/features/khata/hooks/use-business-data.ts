// nativeApp\src\features\khata\hooks\use-business-data.ts

import { useMemo } from "react";

import { useBusinessStore } from "@/features/business/store/business-store";
import {
    type DataMode,
    type DemoBusinessData,
    EMPTY_DEMO_DATA,
    EMPTY_LOCAL,
    EMPTY_REMOTE,
    type LocalData,
    type RemoteData,
    useKhataStore,
} from "@/features/khata/store/khata-store";
import type { ICard, ICategory, IExpenseEntry, IParty } from "@/features/khata/types/types";

export type BusinessData = { entries: IExpenseEntry[]; parties: IParty[]; cards: ICard[]; categories: ICategory[]; dataMode: DataMode };

/**
 * Where each field comes from:
 *
 * | field      | demo mode           | live mode                                           |
 * |------------|---------------------|-----------------------------------------------------|
 * | entries    | demo.entries        | server + restored phone entries + Udhaar + queue    |
 * | parties    | demo.parties        | phone parties                                       |
 * | cards      | demo.cards          | server cards + restored phone snapshots             |
 * | categories | demo.categories     | server + restored phone categories + Udhaar types  |
 */
export function composeBusinessData(
    dataMode: DataMode,
    demo: DemoBusinessData,
    local: LocalData,
    remote: RemoteData,
    categories: ICategory[],
): BusinessData {
    if (dataMode === "demo") {
        return { entries: demo.entries, parties: demo.parties, cards: demo.cards, categories: demo.categories, dataMode };
    }
    const pending = local.pendingEntries ?? [];
    const serverCards = remote.cards.map((card) => {
        const pendingDelta = pending.reduce((total, { entry }) => {
            if (entry.cardId !== card.id) return total;
            return total + (entry.kind === "income" ? entry.amount : -entry.amount);
        }, 0);
        return pendingDelta ? { ...card, balance: card.balance + pendingDelta } : card;
    });
    const cardsById = new Map((local.cards ?? []).map((card) => [card.id, card]));
    for (const card of serverCards) {
        const saved = cardsById.get(card.id);
        cardsById.set(card.id, {
            ...saved,
            ...card,
            expiryMonth: card.expiryMonth ?? saved?.expiryMonth,
            expiryYear: card.expiryYear ?? saved?.expiryYear,
            gradient: saved?.gradient ?? card.gradient,
            localOnly: false,
        });
    }
    const categoryKey = (category: ICategory) => `${category.kind}:${category.label.trim().toLowerCase()}`;
    const categoriesByName = new Map(
        [...(local.categories ?? []), ...categories].map((category) => [categoryKey(category), category]),
    );
    const categoriesById = new Map([...(local.categories ?? []), ...categories].map((category) => [category.id, category]));
    const normalizeEntry = (entry: IExpenseEntry): IExpenseEntry => {
        const source = categoriesById.get(entry.categoryId);
        const canonical = source ? categoriesByName.get(categoryKey(source)) : undefined;
        return canonical && canonical.id !== entry.categoryId ? { ...entry, categoryId: canonical.id } : entry;
    };
    const entriesById = new Map(
        [
            ...local.entries.map(normalizeEntry),
            ...pending.map(({ entry }) => normalizeEntry(entry)),
            ...remote.entries.map((entry) => ({
                ...normalizeEntry(entry),
                partyId: entry.partyId ?? local.entryPartyLinks?.[entry.id],
            })),
        ].map((entry) => [entry.id, entry]),
    );
    return {
        entries: [...entriesById.values()],
        parties: local.parties,
        cards: [...cardsById.values()],
        categories: [...categoriesByName.values()],
        dataMode,
    };
}

/** Active business data, or its isolated editable demo copy while demo mode is on. */
export function useBusinessData(): BusinessData {
    const businessId = useBusinessStore((s) => s.activeId);
    const local = useKhataStore((s) => s.data[businessId] ?? EMPTY_LOCAL);
    const remote = useKhataStore((s) => s.remote[businessId] ?? EMPTY_REMOTE);
    const demo = useKhataStore((s) => s.demoData[businessId] ?? EMPTY_DEMO_DATA);
    const categories = useKhataStore((s) => s.categories);
    const dataMode = useKhataStore((s) => s.dataMode[businessId] ?? "blank");
    return useMemo(() => composeBusinessData(dataMode, demo, local, remote, categories), [dataMode, demo, local, remote, categories]);
}
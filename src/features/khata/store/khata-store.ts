// nativeApp\src\features\khata\store\khata-store.ts

import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { useAuthStore } from "@/features/auth/store/auth-store";
import { DEFAULT_BUSINESS_ID } from "@/features/business/data/business-options";
import { useBusinessStore } from "@/features/business/store/business-store";
import { expensesApi } from "@/features/khata/api/expenses-api";
import { dummyCards } from "@/features/khata/data/dummy-cards";
import { defaultCategories } from "@/features/khata/data/default-categories";
import { dummyExpenseEntries, dummyParties } from "@/features/khata/data/dummy-entries";
import { buildDemoEntries } from "@/features/khata/data/demo-history";
import type { KhataBackupData } from "@/features/khata/lib/khata-backup";
import { categoryKey, categoryKeyOf } from "@/features/khata/lib/category-key";
import {
    CARD_COLOR,
    type CardMeta,
    SERVER_ENTRY_PREFIX,
    apiTypeOf,
    cardTxnSum,
    categoryHex,
    linkCategories,
    toCard,
    toCategory,
    toEntry,
} from "@/features/khata/lib/server-mapping";
import {
    DEBT_TYPE_META,
    type EntryKind,
    type ICard,
    type ICategory,
    type IExpenseEntry,
    type IParty,
    type NewParty,
    MAX_CARDS,
} from "@/features/khata/types/types";
import { balanceBefore, isSettlementOf, settlementCap, settlementDebtType } from "@/features/khata/lib/debt";
import { cleanAddress, cleanRole, makeSlug } from "@/features/party/lib/party";
import i18n from "@/i18n";
import { apiErrorMessage } from "@/lib/api/errors";
import { registerBusinessPurger } from "@/lib/business-data";
import { newId } from "@/lib/id";
import { toast } from "@/lib/toast";

/**
 * Where Khata data lives:
 * - new income/expense entries are saved here first and queued per business until the server confirms them;
 * - restored backup snapshots stay on this phone; server cards and categories are cached separately;
 * - Udhaar entries, parties and income/expense-to-party links → this phone only;
 * - demo data → a practice copy per business, saved on this phone but never sent to the API.
 */

type PendingMoneyEntry = IExpenseEntry & { kind: "income" | "expense" };

export type PendingKhataEntry = {
    clientRequestId: string;
    entry: PendingMoneyEntry;
    categoryName: string;
    categoryColor: ICategory["color"];
    serverId?: string;
};
/** Phone data of ONE business, including the durable upload queue. */
export type LocalData = {
    entries: IExpenseEntry[];
    parties: IParty[];
    categories: ICategory[];
    cards: ICard[];
    entryPartyLinks?: Record<string, string>;
    pendingEntries?: PendingKhataEntry[];
};
/** Server data of ONE business (last successful sync). */
export type RemoteData = { entries: IExpenseEntry[]; cards: ICard[]; categories: ICategory[]; syncedAt: string | null };
export type DataMode = "demo" | "blank";
export type DemoBusinessData = { entries: IExpenseEntry[]; parties: IParty[]; cards: ICard[]; categories: ICategory[] };

export const EMPTY_LOCAL: LocalData = { entries: [], parties: [], categories: [], cards: [], entryPartyLinks: {}, pendingEntries: [] };
export const EMPTY_REMOTE: RemoteData = { entries: [], cards: [], categories: [], syncedAt: null };
export const EMPTY_DEMO_DATA: DemoBusinessData = { entries: [], parties: [], cards: [], categories: [] };

const mergeCategories = (serverCategories: ICategory[]) => {
    const serverByName = new Map(serverCategories.map((category) => [categoryKey(category), category]));
    const seen = new Set(serverByName.keys());
    return [...serverByName.values(), ...defaultCategories.filter((category) => !seen.has(categoryKey(category)))];
};
const cardDelta = (entry: Pick<IExpenseEntry, "kind" | "amount">) =>
    entry.kind === "income" ? entry.amount : entry.kind === "expense" ? -entry.amount : 0;
const createDemoData = (): DemoBusinessData => ({
    entries: buildDemoEntries(dummyExpenseEntries, dummyParties),
    parties: dummyParties.map((party) => ({ ...party })),
    cards: dummyCards.map((card) => ({ ...card })),
    categories: defaultCategories.map((category) => ({ ...category })),
});

type NewEntry = Omit<IExpenseEntry, "id">;
/**
 * settle: true adds or keeps the linked Udhaar settlement, false removes it, left out keeps what exists.
 * settleAmount: how much of the payment settles udhaar; capped by settlementCap, defaults to the cap.
 */
type EntryOptions = { settle?: boolean; settleAmount?: number };

/** One place that trims optional party text, so the form, bulk import, restore and migration agree. */
const cleanParty = <T extends Partial<Pick<IParty, "role" | "address">>>(p: T): T => ({
    ...p,
    role: cleanRole(p.role),
    address: cleanAddress(p.address),
});

type KhataState = {
    /** Categories of the ACTIVE business: server income/expense ones + the app's Udhaar types. */
    categories: ICategory[];
    /** Phone-only data per business id. */
    data: Record<string, LocalData>;
    /** Server data per business id. */
    remote: Record<string, RemoteData>;
    /** Card expiry/colour the server doesn't store, kept for cards added on this phone. */
    cardMeta: Record<string, CardMeta>;
    /** Editable per-business practice copy, saved on this phone and never sent to the live account API. */
    demoData: Record<string, DemoBusinessData>;
    /** Active data mode per business. */
    dataMode: Record<string, DataMode>;
    syncing: boolean;
    syncError: string | null;
    outboxSyncing: boolean;

    /** Reloads the active business's entries, cards and categories from the server. */
    sync: () => Promise<boolean>;
    /** Uploads locally saved entries for the active business, then refreshes the server snapshot. */
    syncKhata: () => Promise<void>;
    loadDemoData: () => void;
    resetToBlank: () => void;
    /** Moves a business's phone-only data to a new id (pre-backend "my-expenses" → server id). */
    adoptBusinessData: (fromId: string, toId: string) => void;
    /** Adds the Udhaar entries/parties of a backup that this business doesn't have yet (never deletes). */
    restoreLocalData: (backup: KhataBackupData) => { entries: number; parties: number; categories: number; cards: number };

    // All actions below work on the ACTIVE business. Server-backed ones resolve true on success.
    /** settle: also save the matching Udhaar settlement for the entry's party (income/expense only, P5). */
    addEntry: (entry: NewEntry, options?: EntryOptions) => Promise<boolean>;
    /** settle true/false adds or removes the linked settlement; left out, an existing one just follows the edit. */
    updateEntry: (id: string, patch: Partial<IExpenseEntry>, options?: EntryOptions) => boolean;
    deleteEntry: (id: string) => boolean;

    addParty: (p: NewParty) => IParty;
    addParties: (list: NewParty[]) => number;
    updateParty: (id: string, patch: Partial<IParty>) => void;
    deleteParty: (id: string, withEntries?: boolean) => boolean;

    addCategory: (label: string, color: ICategory["color"], kind: EntryKind) => Promise<boolean>;
    deleteCategory: (id: string) => Promise<boolean>;

    addCard: (card: Omit<ICard, "id">) => Promise<boolean>;
    updateCard: (id: string, patch: Partial<ICard>) => Promise<boolean>;
    deleteCard: (id: string) => Promise<boolean>;
    transferBetweenCards: (fromId: string, toId: string, amount: number) => Promise<boolean>;
};

/**
 * The money actions that differ between demo (fake, in memory) and live (real, on the server).
 * Both implementations MUST provide every member: adding one here and forgetting a side is a compile error.
 * Shared validation happens before these run, so they receive already-checked objects.
 */
type MoneyOps = {
    addCategory: (label: string, color: ICategory["color"], kind: Exclude<EntryKind, "debt">) => Promise<boolean>;
    deleteCategory: (target: ICategory) => Promise<boolean>;
    addCard: (card: Omit<ICard, "id">) => Promise<boolean>;
    updateCard: (card: ICard, patch: Partial<ICard>) => Promise<boolean>;
    deleteCard: (card: ICard) => Promise<boolean>;
    transfer: (from: ICard, to: ICard, amount: number) => Promise<boolean>;
};

// These fields are persisted so offline entries and practice data survive app restarts.
type Persisted = Pick<KhataState, "categories" | "data" | "remote" | "cardMeta" | "demoData" | "dataMode">;

const money = (n: number) => `PKR ${n.toLocaleString("en-PK")}`;
// store messages follow the app language
const t = i18n.getFixedT(null, "khata", "toast");
const syncT = i18n.getFixedT(null, "khata", "sync");

const activeId = () => useBusinessStore.getState().activeId;

// Select primitives or stable references only: useKhataStore((s) => s.categories).
export const useKhataStore = create<KhataState>()(
    persist(
        (set, get) => {
            const local = (): LocalData => get().data[activeId()] ?? EMPTY_LOCAL;
            const remote = (): RemoteData => get().remote[activeId()] ?? EMPTY_REMOTE;
            const demo = (): DemoBusinessData => get().demoData[activeId()] ?? EMPTY_DEMO_DATA;
            const isDemoMode = () => get().dataMode[activeId()] === "demo";
            const updateDemo = (patch: (d: DemoBusinessData) => Partial<DemoBusinessData>) => {
                const id = activeId();
                set((s) => {
                    const cur = s.demoData[id] ?? EMPTY_DEMO_DATA;
                    return { demoData: { ...s.demoData, [id]: { ...cur, ...patch(cur) } } };
                });
            };
            const updateLocal = (patch: (d: LocalData) => Partial<LocalData>) => {
                const id = activeId();
                set((s) => {
                    const cur = s.data[id] ?? EMPTY_LOCAL;
                    return { data: { ...s.data, [id]: { ...cur, ...patch(cur) } } };
                });
            };

            /* ---- "pick the notebook once" ---- */
            /** The demo copy in demo mode, the saved local data otherwise. */
            const book = (): LocalData => (isDemoMode() ? demo() : local());
            const updateBook = (patch: (b: LocalData) => Partial<LocalData>) => (isDemoMode() ? updateDemo(patch) : updateLocal(patch));
            const activeCards = () => (isDemoMode() ? demo().cards : remote().cards);
            const activeCategories = () =>
                isDemoMode() ? demo().categories : mergeCategories([...(local().categories ?? []), ...get().categories]);
            /** Card balances: the server computes them in live mode, so only the demo copy is adjusted here. */
            const adjustDemoCards = (deltas: Record<string, number>) => {
                if (!isDemoMode()) return;
                updateDemo((d) => ({
                    cards: d.cards.map((c) => (deltas[c.id] ? { ...c, balance: c.balance + deltas[c.id] } : c)),
                }));
            };

            /* ---- settlement: a Daily entry can also pay a party's udhaar (P5) ---- */
            /** The Udhaar entry derived from this Daily entry, if any. */
            const settlementOf = (dailyId: string) => book().entries.find((e) => e.kind === "debt" && isSettlementOf(e, dailyId));
            /**
             * Keeps the derived settlement in step with its Daily entry: creates, updates or removes it.
             * It settles only what is owed (settlementCap); the rest of the payment stays income/expense.
             * Udhaar entries live in book() in both modes.
             */
            const applySettlement = (daily: IExpenseEntry, options?: EntryOptions) => {
                const linked = settlementOf(daily.id);
                const party = daily.partyId ? book().parties.find((p) => p.id === daily.partyId) : undefined;
                const cap =
                    party && daily.kind !== "debt"
                        ? settlementCap(daily.kind, balanceBefore(book().entries, party.id, daily.id), daily.amount)
                        : 0;
                const want = options?.settle ?? !!linked;
                const amount = Math.min(cap, Math.max(0, options?.settleAmount ?? linked?.amount ?? cap));
                if (!want || !party || daily.kind === "debt" || !(amount > 0)) {
                    if (linked) updateBook((b) => ({ entries: b.entries.filter((e) => e.id !== linked.id) }));
                    return false;
                }
                const fields: Omit<IExpenseEntry, "id"> = {
                    kind: "debt",
                    subject: party.name,
                    categoryId: DEBT_TYPE_META[settlementDebtType(daily.kind)].categoryId,
                    amount,
                    date: daily.date,
                    time: daily.time,
                    description: daily.subject,
                    partyId: party.id,
                    source: { type: "daily", id: daily.id },
                };
                if (linked) {
                    updateBook((b) => ({ entries: b.entries.map((e) => (e.id === linked.id ? { ...e, ...fields } : e)) }));
                } else {
                    const created: IExpenseEntry = { ...fields, id: newId(), createdAt: new Date().toISOString() };
                    updateBook((b) => ({ entries: [created, ...b.entries] }));
                }
                return true;
            };

            /** Runs a server write; on failure shows the API's message and resolves false. */
            const write = async (fn: () => Promise<unknown>, success: string) => {
                try {
                    await fn();
                } catch (e) {
                    toast.error(apiErrorMessage(e));
                    return false;
                }
                toast.success(success);
                await get().sync();
                return true;
            };

            /* ---- money actions: demo vs live ---- */
            const demoOps: MoneyOps = {
                addCategory: async (label, color, kind) => {
                    updateDemo((d) => ({ categories: [...d.categories, { id: newId(), label, color, kind }] }));
                    toast.success(t("categoryAdded", { name: label }));
                    return true;
                },
                deleteCategory: async (target) => {
                    const fallback = demo().categories.find((c) => c.kind === target.kind && c.label === "Other" && c.id !== target.id);
                    if (!fallback) {
                        toast.error(t("otherCategoryLocked"));
                        return false;
                    }
                    updateDemo((d) => ({
                        categories: d.categories.filter((c) => c.id !== target.id),
                        entries: d.entries.map((e) => (e.categoryId === target.id ? { ...e, categoryId: fallback.id } : e)),
                    }));
                    toast.success(t("categoryRemoved", { name: target.label }));
                    return true;
                },
                addCard: async (card) => {
                    updateDemo((d) => ({ cards: [...d.cards, { ...card, id: newId() }] }));
                    toast.success(t("cardAdded", { name: card.label }));
                    return true;
                },
                updateCard: async (card, patch) => {
                    updateDemo((d) => ({ cards: d.cards.map((c) => (c.id === card.id ? { ...c, ...patch } : c)) }));
                    toast.success(t("cardUpdated"));
                    return true;
                },
                deleteCard: async (card) => {
                    updateDemo((d) => ({
                        cards: d.cards.filter((c) => c.id !== card.id),
                        entries: d.entries.map((entry) => (entry.cardId === card.id ? { ...entry, cardId: undefined } : entry)),
                    }));
                    toast.success(t("cardRemoved", { name: card.label }));
                    return true;
                },
                transfer: async (from, to, amount) => {
                    updateDemo((d) => ({
                        cards: d.cards.map((c) =>
                            c.id === from.id ? { ...c, balance: c.balance - amount }
                                : c.id === to.id ? { ...c, balance: c.balance + amount }
                                    : c,
                        ),
                    }));
                    toast.success(t("transferred", { amount: money(amount), from: from.label, to: to.label }));
                    return true;
                },
            };

            const liveOps: MoneyOps = {
                addCategory: (label, color, kind) =>
                    write(
                        () => expensesApi.createCategory({ name: label, type: apiTypeOf(kind), color: categoryHex(color) }),
                        t("categoryAdded", { name: label }),
                    ),
                deleteCategory: async (target) => {
                    if (target.localOnly || !/^\d+$/.test(target.id)) {
                        toast.error(t("categoryUnavailable"));
                        return false;
                    }
                    return write(() => expensesApi.deleteCategory(Number(target.id)), t("categoryRemoved", { name: target.label }));
                },
                addCard: async (card) => {
                    let createdId: number | null = null;
                    const ok = await write(async () => {
                        const created = await expensesApi.createCard({
                            card_number: card.last4,
                            bank_name: card.label,
                            balance: card.balance,
                            card_color: CARD_COLOR[card.gradient],
                            expiry_month: card.expiryMonth ?? null,
                            // the form asks for YY
                            expiry_year: card.expiryYear != null ? 2000 + card.expiryYear : null,
                        });
                        createdId = created.id;
                        set((s) => ({
                            cardMeta: {
                                ...s.cardMeta,
                                [String(created.id)]: {
                                    expiryMonth: card.expiryMonth,
                                    expiryYear: card.expiryYear,
                                    gradient: card.gradient,
                                },
                            },
                        }));
                    }, t("cardAdded", { name: card.label }));
                    return ok && createdId !== null;
                },
                updateCard: async (card, patch) => {
                    if ((patch.label !== undefined && patch.label !== card.label) || (patch.last4 !== undefined && patch.last4 !== card.last4)) {
                        toast.error(t("cardRenameUnsupported"));
                        return false;
                    }
                    // expiry/colour are kept on this phone
                    set((s) => ({
                        cardMeta: {
                            ...s.cardMeta,
                            [card.id]: {
                                ...s.cardMeta[card.id],
                                ...(patch.expiryMonth !== undefined ? { expiryMonth: patch.expiryMonth } : {}),
                                ...(patch.expiryYear !== undefined ? { expiryYear: patch.expiryYear } : {}),
                                ...(patch.gradient !== undefined ? { gradient: patch.gradient } : {}),
                            },
                        },
                    }));
                    if (patch.balance === undefined || patch.balance === card.balance) {
                        toast.success(t("cardUpdated"));
                        await get().sync();
                        return true;
                    }
                    // the server stores an opening balance (> 0); entries on the card are added on top
                    const txnSum = cardTxnSum(card.id, remote().entries);
                    const opening = patch.balance - txnSum;
                    if (!(opening > 0)) {
                        toast.error(t("balanceTooLow", { amount: money(txnSum) }));
                        return false;
                    }
                    return write(() => expensesApi.setCardBalance(Number(card.id), opening), t("cardUpdated"));
                },
                deleteCard: async () => {
                    toast.error(t("cardDeleteUnavailable"));
                    return false;
                },
                transfer: (from, to, amount) =>
                    write(
                        () => expensesApi.transfer(Number(from.id), Number(to.id), amount),
                        t("transferred", { amount: money(amount), from: from.label, to: to.label }),
                    ),
            };
            const ops = (): MoneyOps => (isDemoMode() ? demoOps : liveOps);

            return {
                categories: [...defaultCategories],
                data: {},
                remote: {},
                cardMeta: {},
                demoData: {},
                dataMode: {},
                syncing: false,
                syncError: null,
                outboxSyncing: false,

                sync: async () => {
                    if (!useAuthStore.getState().token) return false;
                    const businessId = activeId();
                    set({ syncing: true, syncError: null });
                    try {
                        const [apiCategories, apiCards, apiEntries] = await Promise.all([
                            expensesApi.categories(),
                            expensesApi.cards(),
                            expensesApi.transactions(),
                        ]);
                        const businessData = get().data[businessId] ?? EMPTY_LOCAL;
                        const pendingPartyLinks = Object.fromEntries(
                            (businessData.pendingEntries ?? [])
                                .map((pending) => {
                                    const matchingEntry = apiEntries.find((entry) => entry.client_request_id === pending.clientRequestId);
                                    return matchingEntry && pending.entry.partyId
                                        ? [`${SERVER_ENTRY_PREFIX}${matchingEntry.id}`, pending.entry.partyId]
                                        : null;
                                })
                                .filter((link): link is [string, string] => link !== null),
                        );
                        const entryPartyLinks = { ...businessData.entryPartyLinks, ...pendingPartyLinks };
                        // uploaded queue entries get server ids: move settlement links (source.id) along with them
                        const uploadedIds = new Map(
                            (businessData.pendingEntries ?? []).flatMap((pending) => {
                                const match = apiEntries.find(
                                    (entry) =>
                                        entry.client_request_id === pending.clientRequestId ||
                                        (pending.serverId !== undefined && String(entry.id) === pending.serverId),
                                );
                                return match ? [[pending.entry.id, `${SERVER_ENTRY_PREFIX}${match.id}`] as const] : [];
                            }),
                        );
                        const relinkSource = (entry: IExpenseEntry): IExpenseEntry => {
                            const to = entry.source ? uploadedIds.get(entry.source.id) : undefined;
                            return to && entry.source ? { ...entry, source: { ...entry.source, id: to } } : entry;
                        };
                        const cats = apiCategories.map(toCategory).filter((c): c is ICategory => c !== null);
                        const linked = linkCategories(cats, apiEntries);
                        const entries = apiEntries
                            .map((e) => toEntry(e, linked.idFor(e.expense_type === "Expense" ? "expense" : "income", e.category) ?? ""))
                            .filter((e): e is IExpenseEntry => e !== null)
                            .map((entry) => ({
                                ...entry,
                                partyId: entryPartyLinks[entry.id],
                            }));
                        const { cardMeta } = get();
                        const cards = apiCards.map((c, i) => toCard(c, i, entries, cardMeta[String(c.id)]));
                        const next: RemoteData = { entries, cards, categories: linked.all, syncedAt: new Date().toISOString() };
                        set((s) => ({
                            remote: { ...s.remote, [businessId]: next },
                            data: {
                                ...s.data,
                                [businessId]: {
                                    ...(s.data[businessId] ?? EMPTY_LOCAL),
                                    entries: (s.data[businessId]?.entries ?? [])
                                        .filter((entry) => !entries.some((remoteEntry) => remoteEntry.id === entry.id))
                                        .map(relinkSource),
                                    entryPartyLinks: { ...s.data[businessId]?.entryPartyLinks, ...pendingPartyLinks },
                                    pendingEntries: (s.data[businessId]?.pendingEntries ?? [])
                                        .filter(
                                            (pending) =>
                                                (!pending.serverId || !apiEntries.some((entry) => String(entry.id) === pending.serverId)) &&
                                                !apiEntries.some((entry) => entry.client_request_id === pending.clientRequestId),
                                        )
                                        .map((pending) => {
                                            const category = linked.all.find(
                                                (candidate) =>
                                                    categoryKey(candidate) === categoryKeyOf(pending.entry.kind, pending.categoryName),
                                            );
                                            return category
                                                ? { ...pending, entry: { ...pending.entry, categoryId: category.id } }
                                                : pending;
                                        }),
                                },
                            },
                            // only if the user didn't switch business while this was loading
                            ...(activeId() === businessId ? { categories: mergeCategories(linked.all) } : {}),
                        }));
                        return true;
                    } catch (e) {
                        // keep showing the cached data
                        set({ syncError: apiErrorMessage(e) });
                        return false;
                    } finally {
                        set({ syncing: false });
                    }
                },

                syncKhata: async () => {
                    if (get().outboxSyncing) return;
                    const businessId = activeId();
                    set({ outboxSyncing: true });
                    try {
                        if (!useAuthStore.getState().token) {
                            toast.error(syncT("signIn"));
                            return;
                        }

                        if (!(await get().sync())) {
                            toast.error(get().syncError ?? syncT("failed", { count: get().data[businessId]?.pendingEntries?.length ?? 0 }));
                            return;
                        }
                        const queue = [...(get().data[businessId]?.pendingEntries ?? [])];
                        if (queue.length === 0) {
                            const localOnlyCount = (get().data[businessId]?.entries ?? []).filter((entry) => entry.kind !== "debt").length;
                            if (localOnlyCount > 0) toast(syncT("localOnly", { count: localOnlyCount }));
                            else toast.success(syncT("noPending"));
                            return;
                        }

                        let synced = 0;
                        let firstError: string | null = null;
                        for (const pending of queue) {
                            if (pending.serverId || activeId() !== businessId) continue;
                            try {
                                let category = (get().remote[businessId]?.categories ?? []).find(
                                    (candidate) =>
                                        /^\d+$/.test(candidate.id) &&
                                        categoryKey(candidate) === categoryKeyOf(pending.entry.kind, pending.categoryName),
                                );
                                if (!category) {
                                    const createdCategory = await expensesApi.createCategory({
                                        name: pending.categoryName,
                                        type: apiTypeOf(pending.entry.kind),
                                        color: categoryHex(pending.categoryColor),
                                    });
                                    category = toCategory(createdCategory) ?? undefined;
                                    if (!category) throw new Error("The server returned an invalid category.");
                                    const resolvedCategory = category;
                                    set((s) => {
                                        const current = s.remote[businessId] ?? EMPTY_REMOTE;
                                        const categories = [
                                            ...current.categories.filter(
                                                (candidate) => categoryKey(candidate) !== categoryKey(resolvedCategory),
                                            ),
                                            resolvedCategory,
                                        ];
                                        return {
                                            remote: { ...s.remote, [businessId]: { ...current, categories } },
                                            ...(activeId() === businessId ? { categories: mergeCategories(categories) } : {}),
                                        };
                                    });
                                }
                                if (!category) throw new Error("The Khata category is unavailable.");
                                const categoryForEntry = category;

                                const { entry } = pending;
                                const form = {
                                    subject: entry.subject,
                                    category: pending.categoryName,
                                    amount: entry.amount,
                                    entry_date: entry.date.slice(0, 10),
                                    description: entry.description ?? null,
                                    client_request_id: pending.clientRequestId,
                                };
                                const created =
                                    entry.kind === "expense"
                                        ? await expensesApi.createExpense({
                                              ...form,
                                              ...(entry.cardId ? { account_id: Number(entry.cardId) } : {}),
                                          })
                                        : await expensesApi.createIncome({
                                              ...form,
                                              ...(entry.cardId ? { account_id: Number(entry.cardId) } : {}),
                                          });

                                set((s) => {
                                    const current = s.data[businessId] ?? EMPTY_LOCAL;
                                    return {
                                        data: {
                                            ...s.data,
                                            [businessId]: {
                                                ...current,
                                                entryPartyLinks: entry.partyId
                                                    ? { ...current.entryPartyLinks, [`${SERVER_ENTRY_PREFIX}${created.id}`]: entry.partyId }
                                                    : current.entryPartyLinks,
                                                pendingEntries: (current.pendingEntries ?? []).map((item) =>
                                                    item.clientRequestId === pending.clientRequestId
                                                        ? {
                                                              ...item,
                                                              serverId: String(created.id),
                                                              entry: { ...item.entry, categoryId: categoryForEntry.id },
                                                          }
                                                        : item,
                                                ),
                                            },
                                        },
                                    };
                                });
                                synced++;
                            } catch (error) {
                                firstError ??= apiErrorMessage(error);
                                console.warn("Khata entry sync failed", error);
                            }
                        }

                        await get().sync();
                        const remaining = get().data[businessId]?.pendingEntries?.length ?? 0;
                        if (remaining === 0 && synced > 0) toast.success(syncT("completed", { count: synced }));
                        else if (remaining === 0) toast.success(syncT("noPending"));
                        else if (synced > 0) toast(syncT("partial", { synced, remaining }));
                        else toast.error(syncT("failed", { count: remaining }), firstError ? { description: firstError } : undefined);
                    } finally {
                        set({ outboxSyncing: false });
                    }
                },

                loadDemoData: () => {
                    const id = activeId();
                    set((s) => ({
                        demoData: { ...s.demoData, [id]: createDemoData() },
                        dataMode: { ...s.dataMode, [id]: "demo" },
                    }));
                    toast.success(t("demoLoaded"));
                },

                resetToBlank: () => {
                    set((s) => {
                        const id = activeId();
                        const demoData = { ...s.demoData };
                        delete demoData[id];
                        return {
                            dataMode: { ...s.dataMode, [id]: "blank" },
                            demoData,
                        };
                    });
                    toast.success(t("cleared"));
                },

                adoptBusinessData: (fromId, toId) =>
                    set((s) => {
                        const from = s.data[fromId];
                        if (!from || fromId === toId || s.data[toId]) return s;
                        const { [fromId]: _moved, ...rest } = s.data;
                        return { data: { ...rest, [toId]: from } };
                    }),

                restoreLocalData: (backup) => {
                    const businessId = activeId();
                    const state = get();
                    const cur = state.data[businessId] ?? EMPTY_LOCAL;
                    const server = state.remote[businessId] ?? EMPTY_REMOTE;
                    const availableCategories = [...server.categories, ...cur.categories, ...state.categories];
                    const categoryIds = new Map<string, string>();
                    const categories: ICategory[] = [];
                    for (const category of backup.categories) {
                        const existing =
                            availableCategories.find((item) => item.id === category.id) ??
                            availableCategories.find((item) => categoryKey(item) === categoryKey(category)) ??
                            categories.find((item) => categoryKey(item) === categoryKey(category));
                        categoryIds.set(category.id, existing?.id ?? category.id);
                        if (!existing) categories.push({ ...category, localOnly: true });
                    }

                    const availableCards = [...server.cards, ...cur.cards];
                    const cardIds = new Map<string, string>();
                    const cards: ICard[] = [];
                    for (const card of backup.cards) {
                        const existing = availableCards.find((item) => item.id === card.id) ?? cards.find((item) => item.id === card.id);
                        cardIds.set(card.id, existing?.id ?? card.id);
                        if (!existing) cards.push({ ...card, localOnly: true });
                    }

                    const entries = backup.entries.map((entry) => ({
                        ...entry,
                        categoryId: categoryIds.get(entry.categoryId) ?? entry.categoryId,
                        ...(entry.cardId ? { cardId: cardIds.get(entry.cardId) ?? entry.cardId } : {}),
                        partyId: entry.partyId ?? backup.entryPartyLinks[entry.id],
                    }));
                    const queuedEntryIds = new Set(backup.pendingEntries.map((pending) => pending.entryId));
                    const haveEntryIds = new Set([
                        ...server.entries.map((entry) => entry.id),
                        ...cur.entries.map((entry) => entry.id),
                        ...(cur.pendingEntries ?? []).map((pending) => pending.entry.id),
                    ]);
                    const havePartyIds = new Set(cur.parties.map((party) => party.id));
                    const havePendingIds = new Set((cur.pendingEntries ?? []).map((pending) => pending.clientRequestId));
                    const haveCategoryIds = new Set([...(cur.categories ?? []).map((category) => category.id), ...server.categories.map((category) => category.id)]);
                    const haveCardIds = new Set([...(cur.cards ?? []).map((card) => card.id), ...server.cards.map((card) => card.id)]);
                    const restoredPending: PendingKhataEntry[] = backup.pendingEntries.flatMap((pending) => {
                        const entry = entries.find((candidate) => candidate.id === pending.entryId);
                        if (!entry || havePendingIds.has(pending.clientRequestId) || haveEntryIds.has(pending.entryId)) return [];
                        if (entry.kind !== "income" && entry.kind !== "expense") return [];
                        const pendingEntry: PendingMoneyEntry = { ...entry, kind: entry.kind };
                        return [{
                            clientRequestId: pending.clientRequestId,
                            entry: pendingEntry,
                            categoryName: pending.categoryName,
                            categoryColor: pending.categoryColor,
                            ...(pending.serverId ? { serverId: pending.serverId } : {}),
                        }];
                    });
                    const restoredEntries = entries.filter((entry) => {
                        if (queuedEntryIds.has(entry.id) || haveEntryIds.has(entry.id)) return false;
                        haveEntryIds.add(entry.id);
                        return true;
                    });
                    const parties = backup.parties.filter((party) => {
                        if (havePartyIds.has(party.id)) return false;
                        havePartyIds.add(party.id);
                        return true;
                    });
                    // a party already on this phone keeps its own values; the backup only fills a missing role/address
                    const fromBackup = new Map(backup.parties.map((party) => [party.id, party]));
                    let filledParties = 0;
                    const currentParties = cur.parties.map((party) => {
                        const saved = fromBackup.get(party.id);
                        const role = party.role ?? saved?.role;
                        const address = party.address ?? saved?.address;
                        if (role === party.role && address === party.address) return party;
                        filledParties++;
                        return { ...party, role, address };
                    });
                    const restoredCategories = categories.filter((category) => {
                        if (haveCategoryIds.has(category.id)) return false;
                        haveCategoryIds.add(category.id);
                        return true;
                    });
                    const restoredCards = cards.filter((card) => {
                        if (haveCardIds.has(card.id)) return false;
                        haveCardIds.add(card.id);
                        return true;
                    });
                    const links = Object.fromEntries(
                        Object.entries(backup.entryPartyLinks).filter(([id]) => !(id in (cur.entryPartyLinks ?? {}))),
                    );

                    if (
                        restoredEntries.length ||
                        restoredPending.length ||
                        parties.length ||
                        filledParties ||
                        restoredCategories.length ||
                        restoredCards.length ||
                        Object.keys(links).length
                    ) {
                        set((s) => ({
                            data: {
                                ...s.data,
                                [businessId]: {
                                    ...cur,
                                    entries: [...restoredEntries, ...cur.entries],
                                    parties: [...parties, ...currentParties],
                                    categories: [...restoredCategories, ...cur.categories],
                                    cards: [...restoredCards, ...cur.cards],
                                    pendingEntries: [...restoredPending, ...(cur.pendingEntries ?? [])],
                                    entryPartyLinks: { ...cur.entryPartyLinks, ...links },
                                },
                            },
                            ...(activeId() === businessId ? { categories: mergeCategories([...categories, ...s.categories]) } : {}),
                        }));
                    }
                    return {
                        entries: restoredEntries.length + restoredPending.length,
                        parties: parties.length,
                        categories: restoredCategories.length,
                        cards: restoredCards.length,
                    };
                },

                addEntry: async (entry, options) => {
                    const settle = (created: IExpenseEntry) => {
                        if (options?.settle && applySettlement(created, options)) toast.success(t("settlementSaved"));
                    };
                    if (isDemoMode()) {
                        const created: IExpenseEntry = { ...entry, id: newId(), createdAt: new Date().toISOString() };
                        updateDemo((data) => ({ entries: [created, ...data.entries] }));
                        if (created.cardId) adjustDemoCards({ [created.cardId]: cardDelta(created) });
                        toast.success(t("saved", { name: entry.subject }));
                        settle(created);
                        return true;
                    }
                    if (entry.kind === "debt") {
                        // Udhaar never touches cards
                        const created: IExpenseEntry = { ...entry, cardId: undefined, id: newId(), createdAt: new Date().toISOString() };
                        updateLocal((data) => ({ entries: [created, ...data.entries] }));
                        toast.success(t("saved", { name: entry.subject }));
                        return true;
                    }
                    const moneyKind = entry.kind === "income" ? "income" : entry.kind === "expense" ? "expense" : null;
                    if (!moneyKind) {
                        toast.error(t("categoryMissing"));
                        return false;
                    }
                    const category = activeCategories().find((candidate) => candidate.id === entry.categoryId);
                    if (!category || category.kind !== moneyKind) {
                        toast.error(t("categoryMissing"));
                        return false;
                    }
                    if (entry.cardId && !remote().cards.some((card) => card.id === entry.cardId)) {
                        toast.error(syncT("cardUnavailable"));
                        return false;
                    }
                    const clientRequestId = newId();
                    const queued: PendingKhataEntry = {
                        clientRequestId,
                        entry: {
                            ...entry,
                            kind: moneyKind,
                            id: `local-${clientRequestId}`,
                            createdAt: new Date().toISOString(),
                        },
                        categoryName: category.label,
                        categoryColor: category.color,
                    };
                    updateLocal((current) => ({ pendingEntries: [queued, ...(current.pendingEntries ?? [])] }));
                    toast.success(t("savedOnDevice", { name: entry.subject }));
                    // linked by the local id; sync() moves the link to the server id once uploaded
                    settle(queued.entry);
                    return true;
                },

                updateEntry: (id, patch, options) => {
                    if (!isDemoMode() && id.startsWith(SERVER_ENTRY_PREFIX)) {
                        toast.error(t("notEditable"));
                        return false;
                    }
                    if (!isDemoMode()) {
                        const pending = local().pendingEntries?.find((item) => item.entry.id === id);
                        if (pending) {
                            if (get().outboxSyncing) {
                                toast.error(syncT("wait"));
                                return false;
                            }
                            if (pending.serverId) {
                                toast.error(t("notEditable"));
                                return false;
                            }
                            const updated: PendingMoneyEntry = { ...pending.entry, ...patch, kind: pending.entry.kind };
                            if (updated.cardId && !remote().cards.some((card) => card.id === updated.cardId)) {
                                toast.error(syncT("cardUnavailable"));
                                return false;
                            }
                            const category = activeCategories().find((candidate) => candidate.id === updated.categoryId);
                            updateLocal((current) => ({
                                pendingEntries: (current.pendingEntries ?? []).map((item) =>
                                    item.clientRequestId === pending.clientRequestId
                                        ? {
                                              ...item,
                                              entry: updated,
                                              ...(category ? { categoryName: category.label, categoryColor: category.color } : {}),
                                          }
                                        : item,
                                ),
                            }));
                            toast.success(t("updated", { name: updated.subject }));
                            applySettlement(updated, options);
                            return true;
                        }
                    }
                    const old = book().entries.find((e) => e.id === id);
                    if (!old) return false;
                    const updated = { ...old, ...patch };
                    // undo the old card effect, apply the new one (Udhaar never touches cards)
                    const deltas: Record<string, number> = {};
                    if (old.cardId && old.kind !== "debt") deltas[old.cardId] = (deltas[old.cardId] ?? 0) - cardDelta(old);
                    if (updated.cardId && updated.kind !== "debt") deltas[updated.cardId] = (deltas[updated.cardId] ?? 0) + cardDelta(updated);
                    updateBook((b) => ({ entries: b.entries.map((e) => (e.id === id ? updated : e)) }));
                    adjustDemoCards(deltas);
                    toast.success(t("updated", { name: updated.subject }));
                    if (updated.kind !== "debt") applySettlement(updated, options);
                    return true;
                },

                deleteEntry: (id) => {
                    if (!isDemoMode() && id.startsWith(SERVER_ENTRY_PREFIX)) {
                        toast.error(t("notDeletable"));
                        return false;
                    }
                    if (!isDemoMode()) {
                        const pending = local().pendingEntries?.find((item) => item.entry.id === id);
                        if (pending) {
                            if (get().outboxSyncing) {
                                toast.error(syncT("wait"));
                                return false;
                            }
                            if (pending.serverId) {
                                toast.error(t("notDeletable"));
                                return false;
                            }
                            updateLocal((current) => ({
                                pendingEntries: (current.pendingEntries ?? []).filter(
                                    (item) => item.clientRequestId !== pending.clientRequestId,
                                ),
                            }));
                            applySettlement(pending.entry, { settle: false }); // a derived settlement goes with its entry
                            toast.success(t("deleted", { name: pending.entry.subject }));
                            return true;
                        }
                    }
                    const target = book().entries.find((e) => e.id === id);
                    if (!target) return false;
                    updateBook((b) => ({ entries: b.entries.filter((e) => e.id !== id) }));
                    if (target.kind !== "debt") applySettlement(target, { settle: false }); // a derived settlement goes with its entry
                    if (target.cardId && target.kind !== "debt") adjustDemoCards({ [target.cardId]: -cardDelta(target) });
                    toast.success(t("deleted", { name: target.subject }));
                    return true;
                },

                addParty: (p) => {
                    const party: IParty = { ...cleanParty(p), id: newId(), slug: makeSlug(p.name), createdAt: new Date().toISOString() };
                    updateBook((b) => ({ parties: [party, ...b.parties] }));
                    toast.success(t("partyAdded", { name: party.name }));
                    return party;
                },

                addParties: (list) => {
                    const now = new Date().toISOString();
                    const created: IParty[] = list.map((p) => ({ ...cleanParty(p), id: newId(), slug: makeSlug(p.name), createdAt: now }));
                    updateBook((b) => ({ parties: [...created, ...b.parties] }));
                    toast.success(t("partiesAdded", { count: created.length }));
                    return created.length;
                },

                updateParty: (id, patch) =>
                    updateBook((b) => ({ parties: b.parties.map((p) => (p.id === id ? cleanParty({ ...p, ...patch }) : p)) })),

                deleteParty: (id, withEntries = false) => {
                    const live = !isDemoMode();
                    const linked = book().entries.filter((e) => e.partyId === id);
                    const linkedPending = live ? (local().pendingEntries ?? []).filter((p) => p.entry.partyId === id) : [];
                    const remoteEntryIds = new Set(remote().entries.map((entry) => entry.id));
                    const linkedServerEntryIds = live
                        ? Object.entries(local().entryPartyLinks ?? {})
                              .filter(([entryId, partyId]) => remoteEntryIds.has(entryId) && partyId === id)
                              .map(([entryId]) => entryId)
                        : [];
                    const linkedCount = linked.length + linkedPending.length + linkedServerEntryIds.length;
                    const deletedDebtCount = linked.filter((e) => e.kind === "debt").length;
                    if (linkedPending.length > 0 && get().outboxSyncing) {
                        toast.error(syncT("wait"));
                        return false;
                    }
                    if (linkedCount && !withEntries) {
                        toast.error(t("partyHasEntries"));
                        return false;
                    }

                    // Udhaar entries only make sense with their party, so they go with it.
                    // Income/expense entries are money records: unlink them, never delete them.
                    updateBook((b) => ({
                        entries: b.entries
                            .filter((e) => !(e.partyId === id && e.kind === "debt"))
                            .map((e) => (e.partyId === id ? { ...e, partyId: undefined } : e)),
                        parties: b.parties.filter((p) => p.id !== id),
                    }));
                    if (live) {
                        const serverLinks = new Set([
                            ...linkedServerEntryIds,
                            ...linkedPending.filter((p) => p.serverId).map((p) => `${SERVER_ENTRY_PREFIX}${p.serverId}`),
                        ]);
                        updateLocal((d) => ({
                            pendingEntries: (d.pendingEntries ?? []).map((p) =>
                                p.entry.partyId === id ? { ...p, entry: { ...p.entry, partyId: undefined } } : p,
                            ),
                            entryPartyLinks: Object.fromEntries(
                                Object.entries(d.entryPartyLinks ?? {}).filter(([entryId]) => !serverLinks.has(entryId)),
                            ),
                        }));
                    }
                    toast.success(deletedDebtCount ? t("partyDeletedWithEntries", { count: deletedDebtCount }) : t("partyDeleted"));
                    return true;
                },

                addCategory: async (label, color, kind) => {
                    const clean = label.trim();
                    if (kind === "debt") {
                        toast.error(t("debtCategoryLocked"));
                        return false;
                    }
                    if (activeCategories().some((c) => c.kind === kind && c.label.toLowerCase() === clean.toLowerCase())) {
                        toast.error(t("categoryExists", { name: clean }));
                        return false;
                    }
                    return ops().addCategory(clean, color, kind);
                },

                deleteCategory: async (id) => {
                    const target = activeCategories().find((c) => c.id === id);
                    if (!target) return false;
                    if (target.kind === "debt") {
                        toast.error(t("debtCategoryLocked"));
                        return false;
                    }
                    if (target.label === "Other") {
                        toast.error(t("otherCategoryLocked"));
                        return false;
                    }
                    return ops().deleteCategory(target);
                },

                addCard: async (card) => {
                    if (activeCards().length >= MAX_CARDS) {
                        toast.error(t("maxCards", { count: MAX_CARDS }));
                        return false;
                    }
                    return ops().addCard(card);
                },

                updateCard: async (id, patch) => {
                    const card = activeCards().find((c) => c.id === id);
                    if (!card) return false;
                    return ops().updateCard(card, patch);
                },

                deleteCard: async (id) => {
                    const card = activeCards().find((c) => c.id === id);
                    if (!card) return false;
                    return ops().deleteCard(card);
                },

                transferBetweenCards: async (fromId, toId, amount) => {
                    const cards = activeCards();
                    const from = cards.find((c) => c.id === fromId);
                    const to = cards.find((c) => c.id === toId);
                    if (!from || !to || fromId === toId || amount <= 0) {
                        toast.error(t("differentCards"));
                        return false;
                    }
                    if (from.balance < amount) {
                        toast.error(t("notEnoughBalance", { name: from.label }));
                        return false;
                    }
                    return ops().transfer(from, to, amount);
                },
            };
        },
        {
            name: "filernow-khata",
            version: 8,
            storage: createJSONStorage(() => AsyncStorage),
            partialize: (s): Persisted => ({
                categories: s.categories,
                data: s.data,
                remote: s.remote,
                cardMeta: s.cardMeta,
                demoData: s.demoData,
                dataMode: s.dataMode,
            }),
            migrate: (persisted, version): Persisted => {
                let state = persisted as Record<string, unknown>;
                // v1 kept one global list; v2 moved it into the default business
                if (version < 2) {
                    const old = state as { entries?: IExpenseEntry[]; parties?: IParty[] };
                    state = { data: { [DEFAULT_BUSINESS_ID]: { entries: old.entries ?? [], parties: old.parties ?? [] } } };
                }
                // v3: income/expense, cards and their categories moved to the server. Keep only what
                // is still phone-only (Udhaar entries + parties); the demo/local copies are dropped.
                if (version < 3) {
                    const data = (state.data ?? {}) as Record<string, { entries?: IExpenseEntry[]; parties?: IParty[] }>;
                    state = {
                        data: Object.fromEntries(
                            Object.entries(data).map(([id, d]) => [
                                id,
                                {
                                    entries: (d.entries ?? []).filter((e) => e.kind === "debt").map((e) => ({ ...e, cardId: undefined })),
                                    parties: d.parties ?? [],
                                },
                            ]),
                        ),
                    };
                }
                // v8: parties gained optional role and address. Old parties simply have none; this also
                // drops any non-string values a hand-edited store might hold.
                if (version < 8) {
                    const withPartyText = <T extends { parties?: IParty[] }>(book: T): T =>
                        book.parties ? { ...book, parties: book.parties.map(cleanParty) } : book;
                    const mapBooks = <T extends { parties?: IParty[] }>(books: unknown) =>
                        Object.fromEntries(Object.entries((books ?? {}) as Record<string, T>).map(([id, b]) => [id, withPartyText(b)]));
                    state = { ...state, data: mapBooks(state.data), demoData: mapBooks(state.demoData) };
                }
                const savedData = (state.data ?? {}) as Record<string, LocalData>;
                return {
                    categories: mergeCategories((state.categories as ICategory[]) ?? []),
                    data: Object.fromEntries(
                        Object.entries(savedData).map(([id, business]) => [
                            id,
                            {
                                ...EMPTY_LOCAL,
                                ...business,
                                categories: business.categories ?? [],
                                cards: business.cards ?? [],
                                pendingEntries: business.pendingEntries ?? [],
                            },
                        ]),
                    ),
                    remote: (state.remote as Persisted["remote"]) ?? {},
                    cardMeta: (state.cardMeta as Persisted["cardMeta"]) ?? {},
                    demoData: (state.demoData as Persisted["demoData"]) ?? {},
                    dataMode: (state.dataMode as Persisted["dataMode"]) ?? {},
                };
            },
        },
    ),
);

// Delete business / sign out and erase: drop every record this store keeps for the business.
registerBusinessPurger((id) => {
    useKhataStore.setState((s) => {
        const without = <T>(map: Record<string, T>) => {
            const next = { ...map };
            delete next[id];
            return next;
        };
        return { data: without(s.data), remote: without(s.remote), demoData: without(s.demoData), dataMode: without(s.dataMode) };
    });
});

// Signed out: drop the cached server data from this phone. An expired session keeps it, so the
// last synced entries stay visible offline until the user signs in again.
useAuthStore.subscribe((s, prev) => {
    if (prev.phone && !s.phone) {
        useKhataStore.setState({ remote: {}, cardMeta: {}, categories: [...defaultCategories], syncError: null });
    }
});

// Switching business changes the token's scope: show that business's cached data, then refresh it.
useBusinessStore.subscribe((s, prev) => {
    if (s.activeId === prev.activeId) return;
    const cached = useKhataStore.getState().remote[s.activeId];
    useKhataStore.setState({ categories: mergeCategories(cached?.categories ?? []) });
    useKhataStore.getState().sync();
});
// nativeApp\src\features\business-khata\store\business-khata-store.ts

import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { createDemoBusinessKhata } from "@/features/business-khata/data/demo-business-khata";
import { useKhataStore } from "@/features/khata/store/khata-store";
import { type BusinessKhataData, EMPTY_BUSINESS_KHATA } from "@/features/khata/types/business";
import { registerBusinessPurger } from "@/lib/business-data";

export type BusinessKhataRestoreCount = { stockItems: number; stockMoves: number; bills: number; cashEntries: number };

type BusinessKhataState = {
    /** Live (phone only) Business Khata per business id. No server sync until the FastAPI phase (S4). */
    data: Record<string, BusinessKhataData>;
    /** Practice copy per business id while the Khata `dataMode` is "demo". Never in backups. */
    demoData: Record<string, BusinessKhataData>;
    /** Backup restore: adds records whose id is missing, never overwrites (same rule as the Khata restore). */
    restoreBusinessKhata: (businessId: string, backup: BusinessKhataData) => BusinessKhataRestoreCount;
};

type Persisted = Pick<BusinessKhataState, "data" | "demoData">;

/** Items of `extra` whose id is not in `current`. */
const missing = <T extends { id: string }>(current: T[], extra: T[]) => {
    const ids = new Set(current.map((x) => x.id));
    return extra.filter((x) => !ids.has(x.id));
};

const without = <T>(map: Record<string, T>, id: string) => {
    const next = { ...map };
    delete next[id];
    return next;
};

export const useBusinessKhataStore = create<BusinessKhataState>()(
    persist(
        (set, get) => ({
            data: {},
            demoData: {},

            restoreBusinessKhata: (businessId, backup) => {
                const cur = get().data[businessId] ?? EMPTY_BUSINESS_KHATA;
                const added = {
                    stockItems: missing(cur.stockItems, backup.stockItems),
                    stockMoves: missing(cur.stockMoves, backup.stockMoves),
                    bills: missing(cur.bills, backup.bills),
                    cashEntries: missing(cur.cashEntries, backup.cashEntries),
                    cashCategories: missing(cur.cashCategories, backup.cashCategories),
                };
                set((s) => ({
                    data: {
                        ...s.data,
                        [businessId]: {
                            stockItems: [...cur.stockItems, ...added.stockItems],
                            stockMoves: [...cur.stockMoves, ...added.stockMoves],
                            bills: [...cur.bills, ...added.bills],
                            cashEntries: [...cur.cashEntries, ...added.cashEntries],
                            cashCategories: [...cur.cashCategories, ...added.cashCategories],
                            // single values fill only what is still unset on this phone
                            openingCash: cur.openingCash || backup.openingCash,
                            settings: cur.settings.businessName ? cur.settings : backup.settings,
                        },
                    },
                }));
                return {
                    stockItems: added.stockItems.length,
                    stockMoves: added.stockMoves.length,
                    bills: added.bills.length,
                    cashEntries: added.cashEntries.length,
                };
            },
        }),
        {
            name: "filernow-business-khata",
            version: 1,
            storage: createJSONStorage(() => AsyncStorage),
            partialize: (s): Persisted => ({ data: s.data, demoData: s.demoData }),
            // v1 is the first shape. Each later bump adds one `if (version < N)` step here.
            migrate: (persisted): Persisted => {
                const state = (persisted ?? {}) as Partial<Persisted>;
                return { data: state.data ?? {}, demoData: state.demoData ?? {} };
            },
        },
    ),
);

/**
 * Demo mode belongs to the Khata store (S5). This keeps the practice copies in step with it: a business
 * in Demo gets a seeded copy, a business back in Live loses it. Runs on every mode change and once both
 * stores have loaded from the phone (a business already in Demo before this store existed gets seeded).
 */
function followKhataDemoMode() {
    if (!useKhataStore.persist.hasHydrated() || !useBusinessKhataStore.persist.hasHydrated()) return;
    const modes = useKhataStore.getState().dataMode;
    const current = useBusinessKhataStore.getState().demoData;
    const next = { ...current };
    let changed = false;
    for (const [id, mode] of Object.entries(modes)) {
        if (mode === "demo" && !next[id]) {
            next[id] = createDemoBusinessKhata();
            changed = true;
        }
    }
    for (const id of Object.keys(next)) {
        if (modes[id] !== "demo") {
            delete next[id];
            changed = true;
        }
    }
    if (changed) useBusinessKhataStore.setState({ demoData: next });
}

useKhataStore.subscribe((s, prev) => {
    if (s.dataMode !== prev.dataMode) followKhataDemoMode();
});
useKhataStore.persist.onFinishHydration(followKhataDemoMode);
useBusinessKhataStore.persist.onFinishHydration(followKhataDemoMode);

// Delete business / sign out and erase (pre-4B1 B): remove everything kept for the business.
registerBusinessPurger((id) => {
    useBusinessKhataStore.setState((s) => ({ data: without(s.data, id), demoData: without(s.demoData, id) }));
});

// nativeApp\src\features\business-khata\hooks\use-business-khata-data.ts

import { useBusinessStore } from "@/features/business/store/business-store";
import { useBusinessKhataStore } from "@/features/business-khata/store/business-khata-store";
import type { DataMode } from "@/features/khata/store/khata-store";
import { useKhataStore } from "@/features/khata/store/khata-store";
import { type BusinessKhataData, EMPTY_BUSINESS_KHATA } from "@/features/khata/types/business";

export type BusinessKhataView = BusinessKhataData & { dataMode: DataMode };

/**
 * The only way screens read Business Khata (S2, mirrors useBusinessData): the active business's
 * live data, or its demo copy while Demo mode is on. Never read the store's slices in a screen.
 */
export function useBusinessKhataData(): BusinessKhataView {
    const businessId = useBusinessStore((s) => s.activeId);
    const dataMode = useKhataStore((s) => s.dataMode[businessId] ?? "blank");
    const live = useBusinessKhataStore((s) => s.data[businessId] ?? EMPTY_BUSINESS_KHATA);
    const demo = useBusinessKhataStore((s) => s.demoData[businessId] ?? EMPTY_BUSINESS_KHATA);
    return { ...(dataMode === "demo" ? demo : live), dataMode };
}

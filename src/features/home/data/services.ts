// nativeApp\src\features\home\data\services.ts

import type { Href } from "expo-router";

import type { ServiceIconName } from "@/constants/service-icons";
import type { Resources } from "@/i18n/resources";

export type ServiceLabelKey = keyof Resources["home"]["services"];

/** A grid tile with an illustrated icon. No href → the tile shows a "coming soon" toast. */
export type ServiceItem = {
    id: string;
    /** Key under home:services. */
    labelKey: ServiceLabelKey;
    icon: ServiceIconName;
    href?: Href;
};

export const KHATA_SERVICES: ServiceItem[] = [
    { id: "party", labelKey: "party", icon: "expenses", href: "/khata/party" },
    { id: "cash", labelKey: "cash", icon: "budget" },
    { id: "stock", labelKey: "stock", icon: "reports" },
    { id: "bills", labelKey: "bills", icon: "receipts" },
    { id: "staff", labelKey: "staff", icon: "savings" },
    { id: "expense", labelKey: "expense", icon: "categories" },
];

export const ADVANCE_SERVICES: ServiceItem[] = [
    { id: "ai-assistant", labelKey: "aiAssistant", icon: "aiChat" },
    { id: "scan-receipt", labelKey: "scanReceipt", icon: "scanReceipt" },
    { id: "recurring", labelKey: "recurring", icon: "recurring" },
    { id: "multi-currency", labelKey: "multiCurrency", icon: "multiCurrency" },
    { id: "export-pdf", labelKey: "exportPdf", icon: "exportPdf" },
    { id: "team-sharing", labelKey: "teamSharing", icon: "teamSharing" },
];


// nativeApp\src\features\party\components\party-view-tabs.tsx

import { useTranslation } from "react-i18next";

import { SegmentedTabs } from "@/components/ui/segmented-tabs";

export type PartyView = "ledger" | "activity";
const VIEWS: PartyView[] = ["ledger", "activity"];

/** Ledger (Udhaar, defines the balance) and Activity (everything linked, read only). */
export function PartyViewTabs({ value, onChange }: { value: PartyView; onChange: (v: PartyView) => void }) {
    const { t } = useTranslation("party", { keyPrefix: "views" });
    return <SegmentedTabs options={VIEWS.map((view) => ({ value: view, label: t(view) }))} value={value} onChange={onChange} />;
}

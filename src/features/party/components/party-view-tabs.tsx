// nativeApp\src\features\party\components\party-view-tabs.tsx

import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { cn } from "@/lib/cn";

export type PartyView = "ledger" | "activity";
const VIEWS: PartyView[] = ["ledger", "activity"];

/** Ledger (Udhaar, defines the balance) and Activity (everything linked, read only). */
export function PartyViewTabs({ value, onChange }: { value: PartyView; onChange: (v: PartyView) => void }) {
    const { t } = useTranslation("party", { keyPrefix: "views" });
    return (
        <View className="mx-4 mt-3 flex-row gap-1 rounded-brand-12 border border-border-clr bg-white p-1">
            {VIEWS.map((view) => {
                const active = view === value;
                return (
                    <Pressable
                        key={view}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active }}
                        onPress={() => onChange(view)}
                        className={cn("min-h-10 flex-1 items-center justify-center rounded-brand-8", active ? "bg-primary" : "active:bg-page-bg")}>
                        <Text className={cn("font-jakarta-semibold text-xs", active ? "text-white" : "text-text-secondary")}>{t(view)}</Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

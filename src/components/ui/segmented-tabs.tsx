// nativeApp\src\components\ui\segmented-tabs.tsx

import { Pressable, Text, View } from "react-native";

import { cn } from "@/lib/cn";

type Option<T extends string> = { value: T; label: string };
type Props<T extends string> = { options: Option<T>[]; value: T; onChange: (value: T) => void };

/** Equal width tabs in one rounded box (Party Ledger and Activity, Business Stock, Bills and Cash). */
export function SegmentedTabs<T extends string>({ options, value, onChange }: Props<T>) {
    return (
        <View className="mx-4 mt-3 flex-row gap-1 rounded-brand-12 border border-border-clr bg-white p-1">
            {options.map((option) => {
                const active = option.value === value;
                return (
                    <Pressable
                        key={option.value}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active }}
                        onPress={() => onChange(option.value)}
                        className={cn("min-h-10 flex-1 items-center justify-center rounded-brand-8", active ? "bg-primary" : "active:bg-page-bg")}>
                        <Text className={cn("font-jakarta-semibold text-xs", active ? "text-white" : "text-text-secondary")}>{option.label}</Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

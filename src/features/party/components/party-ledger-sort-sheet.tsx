// nativeApp\src\features\party\components\party-ledger-sort-sheet.tsx

import { ArrowDownWideNarrow, ArrowUpNarrowWide, Check } from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { cn } from "@/lib/cn";

export type PartyLedgerSortOrder = "newest" | "oldest";

const OPTIONS: { value: PartyLedgerSortOrder; icon: LucideIcon }[] = [
    { value: "newest", icon: ArrowDownWideNarrow },
    { value: "oldest", icon: ArrowUpNarrowWide },
];

type Props = {
    visible: boolean;
    value: PartyLedgerSortOrder;
    onChange: (value: PartyLedgerSortOrder) => void;
    onClose: () => void;
};

export function PartyLedgerSortSheet({ visible, value, onChange, onClose }: Props) {
    const { t } = useTranslation("party", { keyPrefix: "detail.sort" });

    return (
        <BottomSheet visible={visible} onClose={onClose} title={t("title")} subtitle={t("subtitle")}>
            <View className="mb-4 flex-row items-center gap-3 rounded-brand-12 border border-primary/15 bg-primary-tint p-3">
                <View className="h-10 w-10 items-center justify-center rounded-brand-12 bg-white">
                    <ArrowDownWideNarrow size={18} className="text-primary" />
                </View>
                <View className="flex-1">
                    <Text className="font-jakarta-semibold text-[11px] text-text-secondary">{t("currentOrder")}</Text>
                    <Text numberOfLines={1} className="mt-0.5 font-jakarta-bold text-sm text-text-dark">
                        {t(value)}
                    </Text>
                </View>
            </View>

            <Text className="mb-2 font-jakarta-bold text-xs text-text-dark">{t("optionsTitle")}</Text>
            <View className="gap-2">
                {OPTIONS.map(({ value: option, icon: Icon }) => {
                    const selected = option === value;
                    return (
                        <Pressable
                            key={option}
                            accessibilityRole="radio"
                            accessibilityState={{ checked: selected }}
                            onPress={() => {
                                onChange(option);
                                onClose();
                            }}
                            className={cn(
                                "min-h-14 flex-row items-center gap-3 rounded-brand-12 border px-3 active:opacity-80",
                                selected ? "border-primary/25 bg-primary-tint" : "border-border-clr bg-white",
                            )}>
                            <View className={cn("h-9 w-9 items-center justify-center rounded-brand-8", selected ? "bg-white" : "bg-page-bg")}>
                                <Icon size={17} className={selected ? "text-primary" : "text-text-secondary"} />
                            </View>
                            <Text className={cn("flex-1 font-jakarta-semibold text-sm", selected ? "text-primary" : "text-text-dark")}>
                                {t(option)}
                            </Text>
                            {selected ? (
                                <View className="h-6 w-6 items-center justify-center rounded-full bg-primary">
                                    <Check size={14} color="white" strokeWidth={3} />
                                </View>
                            ) : <View className="h-5 w-5 rounded-full border border-border-strong" />}
                        </Pressable>
                    );
                })}
            </View>
        </BottomSheet>
    );
}

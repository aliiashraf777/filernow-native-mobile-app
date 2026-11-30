import { ArrowDownAZ, ArrowDownWideNarrow, ArrowUpNarrowWide, CalendarDays, Check, ListFilter } from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import type { TransactionSortKey } from "@/features/khata/lib/transaction-sort";
import { cn } from "@/lib/cn";

const SORT_OPTIONS: { value: TransactionSortKey; icon: LucideIcon }[] = [
    { value: "date_desc", icon: CalendarDays },
    { value: "date_asc", icon: CalendarDays },
    { value: "amount_desc", icon: ArrowDownWideNarrow },
    { value: "amount_asc", icon: ArrowUpNarrowWide },
    { value: "subject_asc", icon: ArrowDownAZ },
];

type Props = {
    visible: boolean;
    value: TransactionSortKey;
    onChange: (value: TransactionSortKey) => void;
    onClose: () => void;
};

export function TransactionSortSheet({ visible, value, onChange, onClose }: Props) {
    const { t } = useTranslation("khata");

    return (
        <BottomSheet
            visible={visible}
            onClose={onClose}
            title={t("daily.sort.title")}
            subtitle={t("daily.sort.subtitle")}>
            <View className="mb-4 flex-row items-center gap-3 rounded-brand-12 border border-primary/15 bg-primary-tint p-3">
                <View className="h-10 w-10 items-center justify-center rounded-brand-12 bg-white">
                    <ListFilter size={18} className="text-primary" />
                </View>
                <View className="flex-1">
                    <Text className="font-jakarta-semibold text-[11px] text-text-secondary">{t("daily.sort.currentOrder")}</Text>
                    <Text numberOfLines={1} className="mt-0.5 font-jakarta-bold text-sm text-text-dark">
                        {t(`daily.sort.${value}`)}
                    </Text>
                </View>
                <View className="rounded-full bg-white px-2.5 py-1">
                    <Text className="font-jakarta-semibold text-[10px] text-primary">{t("daily.sort.active")}</Text>
                </View>
            </View>

            <View className="mb-2 flex-row items-center gap-2">
                <Text className="font-jakarta-bold text-xs text-text-dark">{t("daily.sort.optionsTitle")}</Text>
                <View className="rounded-full bg-page-bg px-2 py-0.5">
                    <Text className="font-jakarta-semibold text-[10px] text-text-secondary">{SORT_OPTIONS.length}</Text>
                </View>
            </View>

            <View className="gap-2">
                {SORT_OPTIONS.map(({ value: option, icon: Icon }) => {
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
                                "min-h-[64px] flex-row items-center gap-3 rounded-brand-12 border px-3 py-2.5 active:opacity-80",
                                selected ? "border-primary/30 bg-primary-tint" : "border-border-clr bg-white",
                            )}>
                            <View className={cn("h-10 w-10 items-center justify-center rounded-brand-12", selected ? "bg-white" : "bg-page-bg")}>
                                <Icon size={18} className={selected ? "text-primary" : "text-text-secondary"} />
                            </View>
                            <View className="flex-1">
                                <Text className={cn("font-jakarta-semibold text-sm", selected ? "text-primary" : "text-text-dark")}>
                                    {t(`daily.sort.${option}`)}
                                </Text>
                                <Text className="mt-0.5 font-jakarta text-[11px] leading-4 text-text-secondary-muted">
                                    {t(`daily.sort.descriptions.${option}`)}
                                </Text>
                            </View>
                            {selected ? (
                                <View className="h-6 w-6 items-center justify-center rounded-full bg-primary">
                                    <Check size={14} color="white" strokeWidth={3} />
                                </View>
                            ) : null}
                        </Pressable>
                    );
                })}
            </View>
        </BottomSheet>
    );
}

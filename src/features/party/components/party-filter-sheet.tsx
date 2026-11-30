// nativeApp\src\features\party\components\party-filter-sheet.tsx

import {
    ArrowDownAZ,
    ArrowDownLeft,
    ArrowDownWideNarrow,
    ArrowUpRight,
    BadgeCheck,
    CalendarDays,
    Check,
    ListFilter,
    RotateCcw,
    Users,
} from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { cn } from "@/lib/cn";

export type BalanceFilter = "all" | "get" | "give" | "settled";
export type SortBy = "recent" | "name" | "balance";

// labels: party:filter.<value>
const BALANCE_FILTERS: { value: BalanceFilter; icon: LucideIcon }[] = [
    { value: "all", icon: Users },
    { value: "get", icon: ArrowDownLeft },
    { value: "give", icon: ArrowUpRight },
    { value: "settled", icon: BadgeCheck },
];
const SORTS: { value: SortBy; icon: LucideIcon }[] = [
    { value: "recent", icon: CalendarDays },
    { value: "name", icon: ArrowDownAZ },
    { value: "balance", icon: ArrowDownWideNarrow },
];

function Option({
    label,
    icon: Icon,
    selected,
    onPress,
}: {
    label: string;
    icon: LucideIcon;
    selected: boolean;
    onPress: () => void;
}) {
    return (
        <Pressable
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={onPress}
            className={cn(
                "min-h-14 flex-row items-center gap-3 rounded-brand-12 border px-3 active:opacity-80",
                selected ? "border-primary/25 bg-primary-tint" : "border-border-clr bg-white",
            )}>
            <View className={cn("h-9 w-9 items-center justify-center rounded-brand-8", selected ? "bg-white" : "bg-page-bg")}>
                <Icon size={17} className={selected ? "text-primary" : "text-text-secondary"} />
            </View>
            <Text className={cn("flex-1 font-jakarta-semibold text-sm", selected ? "text-primary" : "text-text-dark")}>{label}</Text>
            {selected ? (
                <View className="h-6 w-6 items-center justify-center rounded-full bg-primary">
                    <Check size={14} color="white" strokeWidth={3} />
                </View>
            ) : <View className="h-5 w-5 rounded-full border border-border-strong" />}
        </Pressable>
    );
}

type Props = {
    visible: boolean;
    balanceFilter: BalanceFilter;
    sortBy: SortBy;
    onBalanceChange: (v: BalanceFilter) => void;
    onSortChange: (v: SortBy) => void;
    onReset: () => void;
    onClose: () => void;
};

export function PartyFilterSheet({ visible, balanceFilter, sortBy, onBalanceChange, onSortChange, onReset, onClose }: Props) {
    const { t } = useTranslation("party", { keyPrefix: "filter" });
    const active = balanceFilter !== "all" || sortBy !== "recent";
    return (
        <BottomSheet visible={visible} onClose={onClose} title={t("title")} subtitle={t("subtitle")}>
            <View className="mb-4 flex-row items-center gap-3 rounded-brand-12 border border-primary/15 bg-primary-tint p-3">
                <View className="h-10 w-10 items-center justify-center rounded-brand-12 bg-white">
                    <ListFilter size={18} className="text-primary" />
                </View>
                <View className="flex-1">
                    <Text className="font-jakarta-semibold text-[11px] text-text-secondary">{t("byBalance")}</Text>
                    <Text numberOfLines={1} className="mt-0.5 font-jakarta-bold text-sm text-text-dark">
                        {t(balanceFilter)}
                    </Text>
                </View>
                <View className="h-8 w-px bg-primary/15" />
                <View className="max-w-[42%]">
                    <Text className="font-jakarta-semibold text-[11px] text-text-secondary">{t("sort")}</Text>
                    <Text numberOfLines={1} className="mt-0.5 font-jakarta-bold text-sm text-text-dark">
                        {t(sortBy)}
                    </Text>
                </View>
            </View>

            <Text className="mb-2 font-jakarta-bold text-xs text-text-dark">{t("byBalance")}</Text>
            <View className="gap-2">
                {BALANCE_FILTERS.map(({ value, icon }) => (
                    <Option key={value} icon={icon} label={t(value)} selected={balanceFilter === value} onPress={() => onBalanceChange(value)} />
                ))}
            </View>

            <Text className="mb-2 mt-4 font-jakarta-bold text-xs text-text-dark">{t("sort")}</Text>
            <View className="gap-2">
                {SORTS.map(({ value, icon }) => (
                    <Option key={value} icon={icon} label={t(value)} selected={sortBy === value} onPress={() => onSortChange(value)} />
                ))}
            </View>

            {active ? (
                <View className="mt-4">
                    <Pressable
                        accessibilityRole="button"
                        onPress={onReset}
                        className="min-h-12 flex-row items-center justify-center gap-2 rounded-brand-12 border border-border-clr bg-white active:bg-page-bg">
                        <RotateCcw size={15} className="text-primary" />
                        <Text className="font-jakarta-bold text-sm text-primary">{t("reset")}</Text>
                    </Pressable>
                </View>
            ) : null}
        </BottomSheet>
    );
}
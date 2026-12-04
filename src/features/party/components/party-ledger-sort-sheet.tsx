// nativeApp\src\features\party\components\party-ledger-sort-sheet.tsx

import { ArrowDownWideNarrow, ArrowUpNarrowWide } from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { ChoiceRow } from "@/components/ui/choice-row";
import { Icon } from "@/components/ui/icon";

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
                    <Icon icon={ArrowDownWideNarrow} size={18} color="primary" />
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
                {OPTIONS.map(({ value: option, icon: Glyph }) => {
                    const selected = option === value;
                    return (
                        <ChoiceRow
                            key={option}
                            icon={Glyph}
                            label={t(option)}
                            selected={selected}
                            onPress={() => {
                                onChange(option);
                                onClose();
                            }}
                        />
                    );
                })}
            </View>
        </BottomSheet>
    );
}

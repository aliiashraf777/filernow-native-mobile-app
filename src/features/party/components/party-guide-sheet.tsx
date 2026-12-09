// nativeApp\src\features\party\components\party-guide-sheet.tsx

import { BookOpen, HandCoins, ListTree, Tag, Trash2, UsersRound } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Icon } from "@/components/ui/icon";

const STEPS = [
    { key: "step1", icon: UsersRound },
    { key: "step2", icon: Tag },
    { key: "step3", icon: ListTree },
    { key: "step4", icon: HandCoins },
    { key: "step5", icon: Trash2 },
    { key: "step6", icon: BookOpen },
] as const;

/** Plain-language "how Party works" (TECH-DEBT 13, Party part). */
export function PartyGuideSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
    const { t } = useTranslation("party", { keyPrefix: "guide" });
    return (
        <BottomSheet visible={visible} onClose={onClose} heightRatio={0.85} title={t("title")} subtitle={t("subtitle")}>
            <Text className="mb-3 font-jakarta text-sm leading-5 text-text-secondary">{t("intro")}</Text>
            {STEPS.map(({ key, icon }, index) => (
                <View key={key} className="mb-3 flex-row gap-3 rounded-brand-12 border border-border-clr bg-white p-3">
                    <View className="h-9 w-9 items-center justify-center rounded-brand-12 bg-primary-tint">
                        <Icon icon={icon} size={18} color="primary" strokeWidth={2} />
                    </View>
                    <View className="flex-1">
                        <View className="flex-row items-center gap-2">
                            <Text className="font-jakarta-bold text-xs text-text-dark">{t(`${key}Title`)}</Text>
                            <Text className="font-jakarta text-[10px] text-text-secondary-muter">
                                {index + 1}/{STEPS.length}
                            </Text>
                        </View>
                        <Text className="mt-1 font-jakarta text-xs leading-4 text-text-secondary">{t(key)}</Text>
                    </View>
                </View>
            ))}
            <View className="rounded-brand-12 bg-warning-bg px-3 py-2.5">
                <Text className="font-jakarta-medium text-[11px] leading-4 text-text-secondary">{t("note")}</Text>
            </View>
        </BottomSheet>
    );
}

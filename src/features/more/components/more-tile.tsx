// nativeApp\src\features\more\components\more-tile.tsx

import { Image } from "expo-image";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { type EmIconName, emIcons } from "@/constants/expense-manager-icons";

type Props = { icon: EmIconName; label: string; soon?: boolean; onPress: () => void };

/** A filled shortcut block (Expense Card / Recycle Bin / Calculator): the filled box look, the brand icon on a white tile. */
export function MoreTile({ icon, label, soon = false, onPress }: Props) {
    const { t } = useTranslation("more");
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={label}
            className="min-h-[112px] flex-1 items-center justify-center gap-2 rounded-brand-16 border border-border-clr bg-page-bg px-2 py-3 active:opacity-80">
            <View className="h-12 w-12 items-center justify-center rounded-brand-12 bg-white">
                <Image source={emIcons[icon]} contentFit="contain" style={{ width: 30, height: 30 }} />
            </View>
            <Text numberOfLines={2} className="text-center font-jakarta-semibold text-xs leading-4 text-text-dark">
                {label}
            </Text>
            {soon ? (
                <View className="rounded-full bg-tertiary-tint px-2 py-0.5">
                    <Text className="font-jakarta-semibold text-[10px] text-tertiary-dark">{t("soon")}</Text>
                </View>
            ) : null}
        </Pressable>
    );
}

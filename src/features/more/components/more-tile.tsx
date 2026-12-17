// nativeApp\src\features\more\components\more-tile.tsx

import { Image } from "expo-image";
import { Pressable, Text } from "react-native";

import { type EmIconName, emIcons } from "@/constants/expense-manager-icons";

type Props = { icon: EmIconName; label: string; onPress: () => void };

/** White bordered shortcut block (Expense Card / Recycle Bin / Calculator). */
export function MoreTile({ icon, label, onPress }: Props) {
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={label}
            className="flex-1 items-center justify-center gap-2 rounded-brand-16 border border-border-clr bg-white px-2 active:bg-page-bg"
            style={{ height: 100 }}>
            <Image source={emIcons[icon]} contentFit="contain" style={{ width: 42, height: 42 }} />
            <Text
                numberOfLines={2}
                className="text-center font-jakarta-medium tracking-wide text-text-dark"
                style={{ fontSize: 13, lineHeight: 16 }}>
                {label}
            </Text>
        </Pressable>
    );
}

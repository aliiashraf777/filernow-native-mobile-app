// nativeApp\src\features\khata\components\sort-button.tsx

import { SymbolView } from "expo-symbols";
import { Pressable, View } from "react-native";

import { cn } from "@/lib/cn";
import { colors } from "@/theme/tokens";

type Props = {
    active: boolean;
    onPress: () => void;
    label: string;
    size?: "small" | "large";
    androidIcon?: "swap_vert" | "sort";
};

export function SortButton({ active, onPress, label, size = "small", androidIcon = "swap_vert" }: Props) {
    const large = size === "large";

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={onPress}
            className={cn(
                large ? "h-12 w-12" : "h-9 w-9",
                "items-center justify-center rounded-brand-8 border border-border-clr bg-white active:bg-page-bg",
            )}>
            <SymbolView
                name={{ ios: "arrow.up.arrow.down", android: androidIcon, web: androidIcon }}
                size={large ? 18 : 17}
                tintColor={colors["text-secondary"]}
            />
            {active ? (
                <View
                    className={cn(
                        large ? "right-2 top-2" : "right-1.5 top-1.5",
                        "absolute h-2 w-2 rounded-full bg-primary",
                    )}
                />
            ) : null}
        </Pressable>
    );
}

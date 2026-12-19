// nativeApp\src\components\ui\stack-header.tsx

import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { TopBar } from "@/components/header/top-bar";
import { colors } from "@/theme/tokens";

type Props = {
    route: { name: string };
    back?: unknown;
    options: {
        title?: string;
        headerRight?: (props: { tintColor?: string; canGoBack: boolean }) => ReactNode;
    };
};

/**
 * Header for stacks nested inside a tab. It continues the tab header as one white block (the tab header drops its
 * edge for these tabs, `TabDef.stackHeader`), so it adds no status bar inset and draws the block's only edge.
 */
export function StackHeader({ route, back, options }: Props) {
    const router = useRouter();
    const { t } = useTranslation("common");
    const showBack = route.name !== "index" && (Boolean(back) || router.canGoBack());

    return (
        <TopBar safeTop={false}>
            <View className="h-14 flex-row items-center px-2">
                {showBack ? (
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t("actions.back")}
                        onPress={() => router.back()}
                        hitSlop={8}
                        className="h-11 w-11 items-center justify-center">
                        <SymbolView
                            name={{ ios: "chevron.left", android: "arrow_back", web: "arrow_back" }}
                            size={22}
                            tintColor={colors["text-dark"]}
                        />
                    </Pressable>
                ) : (
                    <View className="w-2" />
                )}
                <Text accessibilityRole="header" numberOfLines={1} className="flex-1 font-jakarta-bold text-heading-h5 text-text-dark">
                    {options.title ?? route.name}
                </Text>
                <View className="min-w-[44px] flex-row items-center justify-end pe-2">
                    {options.headerRight?.({ tintColor: colors["text-dark"], canGoBack: showBack })}
                </View>
            </View>
        </TopBar>
    );
}

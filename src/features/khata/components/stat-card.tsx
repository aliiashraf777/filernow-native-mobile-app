// nativeApp\src\features\khata\components\stat-card.tsx

import { SymbolView } from "expo-symbols";
import { Pressable, Text, View } from "react-native";

import type { IExpenseStatItem, StatChipVariant } from "@/features/khata/types/types";
import { cn } from "@/lib/cn";
import { colors } from "@/theme/tokens";

// Each stat keeps its own soft accent tint while sharing the same layout.
const CHIP: Record<StatChipVariant, { fill: string; tint: string; edge: string }> = {
    green: { fill: colors["success-bg"], tint: colors["chip-green"], edge: `${colors["chip-green"]}40` },
    blue: { fill: colors["info-bg"], tint: colors["chip-blue"], edge: `${colors["chip-blue"]}40` },
    purple: { fill: colors["chip-purple-soft"], tint: colors["chip-purple"], edge: `${colors["chip-purple"]}40` },
    red: { fill: colors["danger-bg"], tint: colors["chip-red"], edge: `${colors["chip-red"]}40` },
};

/** none = no add action, pencil = icon at the top-right, button = full-width "+ Add ..." button. */
export type StatCtaVariant = "none" | "pencil" | "button";

type Props = {
    item: IExpenseStatItem;
    active?: boolean;
    onPress: () => void;
    /** Text of the "button" variant; also the accessibility label of the pencil. */
    ctaLabel?: string;
    onCtaPress?: () => void;
    ctaVariant?: StatCtaVariant;
};

export function StatCard({ item, active, onPress, ctaLabel, onCtaPress, ctaVariant = "none" }: Props) {
    const chip = CHIP[item.chip];
    // 0% = no change (or no data to compare): neutral, never green/red
    const flat = item.trendPercent === 0;
    const tone = flat ? colors["text-secondary-muted"] : item.isPositive ? colors.success : colors.danger;
    // an add action only exists when the caller gave us a handler
    const variant: StatCtaVariant = onCtaPress ? ctaVariant : "none";

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: !!active }}
            onPress={onPress}
            style={{
                backgroundColor: chip.fill,
                borderColor: active ? colors.primary : chip.edge,
                borderWidth: active ? 1.5 : 1,
            }}
            className="min-h-[140px] grow basis-[47%] gap-2 rounded-brand-16 p-3 shadow-sm shadow-black/5 active:scale-[0.98]">
            <View className="flex-row items-center justify-between">
                <View className={cn("h-9 w-9 items-center justify-center rounded-brand-12", active ? "bg-white" : "bg-page-bg")}>
                    <SymbolView name={item.icon} size={17} tintColor={chip.tint} />
                </View>
                {variant === "pencil" ? (
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={ctaLabel}
                        onPress={onCtaPress}
                        hitSlop={6}
                        className="h-9 w-9 items-center justify-center rounded-brand-12 border border-border-clr bg-white active:bg-page-bg">
                        <SymbolView name={{ ios: "pencil", android: "edit", web: "edit" }} size={15} tintColor={colors.primary} />
                    </Pressable>
                ) : null}
            </View>

            <View className="flex-1 justify-center">
                <Text numberOfLines={1} className="font-jakarta-semibold text-xs text-text-secondary">
                    {item.title}
                </Text>
                <Text numberOfLines={1} adjustsFontSizeToFit className="mt-1 font-jakarta-extrabold text-lg text-text-dark">
                    {item.value}
                </Text>
            </View>

            <View className="flex-row items-center gap-2">
                <View className={cn("min-h-6 flex-row items-center gap-1 rounded-full px-2", flat ? "bg-page-bg" : item.isPositive ? "bg-success-bg" : "bg-danger-bg")}>
                    <SymbolView
                        name={
                            flat
                                ? { ios: "minus", android: "remove", web: "remove" }
                                : item.trendDirection === "up"
                                    ? { ios: "arrow.up", android: "arrow_upward", web: "arrow_upward" }
                                    : { ios: "arrow.down", android: "arrow_downward", web: "arrow_downward" }
                        }
                        size={11}
                        tintColor={tone}
                    />
                    <Text
                        className={cn(
                            "font-jakarta-semibold text-[11px]",
                            flat ? "text-text-secondary-muted" : item.isPositive ? "text-success" : "text-danger",
                        )}>
                        {item.trendPercent}%
                    </Text>
                </View>
                <Text numberOfLines={1} className="min-w-0 flex-1 font-jakarta text-[10px] text-text-secondary-muted">
                    {item.trendLabel}
                </Text>
            </View>

            {variant === "button" && ctaLabel ? (
                <Pressable
                    accessibilityRole="button"
                    onPress={onCtaPress}
                    className="min-h-9 items-center justify-center rounded-brand-8 border border-border-clr bg-white active:opacity-80">
                    <Text className="font-jakarta-semibold text-xs text-primary">+ {ctaLabel}</Text>
                </Pressable>
            ) : null}
        </Pressable>
    );
}
// nativeApp\src\components\ui\choice-row.tsx

import { Check, type LucideIcon } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { cn } from "@/lib/cn";
import { colors } from "@/theme/tokens";

type Props = {
    label: string;
    description?: string;
    icon?: LucideIcon;
    selected: boolean;
    onPress: () => void;
    compact?: boolean;
    /** py-3 instead of py-2, for lists whose rows carry a two line hint (Sign out: Keep or Erase). */
    roomy?: boolean;
};

/** One selectable row in a single-choice list (sort order, filters, pickers). */
export function ChoiceRow({ label, description, icon: Icon, selected, onPress, compact = false, roomy = false }: Props) {
    return (
        <Pressable
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={onPress}
            className={cn(
                compact
                    ? "min-h-12 flex-row items-center justify-between rounded-brand-12 border px-3"
                    : "min-h-14 flex-row items-center gap-3 rounded-brand-12 border px-3 active:opacity-80",
                roomy ? "py-3" : "py-2",
                selected ? "border-primary/25 bg-primary-tint" : "border-border-clr bg-white",
            )}>
            {Icon ? (
                <View className={cn("h-9 w-9 items-center justify-center rounded-brand-8", selected ? "bg-white" : "bg-page-bg")}>
                    <Icon size={17} color={selected ? colors.primary : colors["text-secondary"]} />
                </View>
            ) : null}
            {compact && !description ? (
                <Text className={cn("font-jakarta-semibold text-sm", selected ? "text-primary" : "text-text-dark")}>{label}</Text>
            ) : (
                <View className="flex-1">
                    <Text className={cn("font-jakarta-semibold text-sm", selected ? "text-primary" : "text-text-dark")}>{label}</Text>
                    {description ? (
                        <Text className="mt-0.5 font-jakarta text-[11px] leading-4 text-text-secondary-muted">{description}</Text>
                    ) : null}
                </View>
            )}
            {selected ? (
                <View className="h-6 w-6 items-center justify-center rounded-full bg-primary">
                    <Check size={14} color="white" strokeWidth={3} />
                </View>
            ) : (
                <View className="h-5 w-5 rounded-full border border-border-strong" />
            )}
        </Pressable>
    );
}

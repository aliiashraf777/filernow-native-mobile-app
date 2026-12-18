// nativeApp\src\features\more\components\more-row.tsx

import { Image } from "expo-image";
import { ChevronRight } from "lucide-react-native";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { type EmIconName, emIcons } from "@/constants/expense-manager-icons";
import { flipInRTL } from "@/i18n/direction";
import { cn } from "@/lib/cn";

type Props = {
    /** The brand icon (the icon set in `emIcons`, made in the icons thread). */
    icon: EmIconName;
    label: string;
    /** `danger` paints the label red and drops the chevron (Log out). */
    tone?: "default" | "danger";
    /** Current value shown before the chevron, e.g. "On" or the language name. */
    value?: string;
    /** Shows the small gold "Soon" chip for rows that aren't ready yet. */
    soon?: boolean;
    onPress?: () => void;
    /** Replaces the value and chevron, e.g. a toggle switch. */
    right?: ReactNode;
    /** Greyed out but still tappable, so onPress can explain why. */
    dimmed?: boolean;
};

/** One line on the More screen: the brand icon in a red tinted tile, the label, then a value, a chip or a control. */
export function MoreRow({ icon, label, tone = "default", value, soon = false, onPress, right, dimmed = false }: Props) {
    const { t } = useTranslation("more");
    return (
        <Pressable
            onPress={onPress}
            disabled={!onPress}
            accessibilityRole={onPress ? "button" : undefined}
            accessibilityLabel={label}
            accessibilityState={dimmed ? { disabled: true } : undefined}
            className={cn("min-h-14 flex-row items-center gap-3 px-3 py-2.5 active:bg-page-bg", dimmed && "opacity-50")}>
            <View className="h-10 w-10 items-center justify-center rounded-brand-12 border border-border-clr bg-primary-tint">
                <Image source={emIcons[icon]} contentFit="contain" style={{ width: 24, height: 24 }} />
            </View>
            <Text numberOfLines={1} className={cn("flex-1 font-jakarta-semibold text-sm", tone === "danger" ? "text-danger" : "text-text-dark")}>
                {label}
            </Text>
            {soon ? (
                <View className="rounded-full bg-tertiary-tint px-2 py-0.5">
                    <Text className="font-jakarta-semibold text-[10px] text-tertiary-dark">{t("soon")}</Text>
                </View>
            ) : null}
            {right ?? (
                <>
                    {value ? <Text className="font-jakarta-medium text-xs text-text-secondary-muted">{value}</Text> : null}
                    {tone === "danger" ? null : (
                        <View style={flipInRTL}>
                            <Icon icon={ChevronRight} size={18} color="text-secondary-muter" />
                        </View>
                    )}
                </>
            )}
        </Pressable>
    );
}

// nativeApp\src\components\ui\section-block.tsx

import type { LucideIcon } from "lucide-react-native";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";
import { colors } from "@/theme/tokens";

type Props = {
    title: string;
    description?: string;
    icon?: LucideIcon;
    iconColor?: keyof typeof colors;
    /** Trailing element in the header row, e.g. a count or a close button. */
    action?: ReactNode;
    /**
     * `sheet` (default): a grey block on a white sheet, white icon tile.
     * `screen`: a white block on the grey page background, grey icon tile.
     */
    tone?: "sheet" | "screen";
    className?: string;
    children?: ReactNode;
};

/**
 * One feature as one block: an icon tile, a bold title and a muted description, then the block's content.
 * The style the Manage categories "Create a category" block set; the sign out sheet and the More screen use it too.
 */
export function SectionBlock({ title, description, icon, iconColor = "primary", action, tone = "sheet", className, children }: Props) {
    const screen = tone === "screen";
    return (
        <View className={cn("rounded-brand-12 border border-border-clr p-3", screen ? "bg-white" : "bg-page-bg", className)}>
            <View className={cn("flex-row items-center gap-2", children ? "mb-3" : null)}>
                {icon ? (
                    <View className={cn("h-8 w-8 items-center justify-center rounded-brand-8", screen ? "bg-page-bg" : "bg-white")}>
                        <Icon icon={icon} size={16} color={iconColor} strokeWidth={2.5} />
                    </View>
                ) : null}
                <View className="flex-1">
                    <Text accessibilityRole="header" className="font-jakarta-bold text-xs text-text-dark">
                        {title}
                    </Text>
                    {description ? (
                        <Text className="mt-0.5 font-jakarta text-[11px] leading-4 text-text-secondary-muted">{description}</Text>
                    ) : null}
                </View>
                {action}
            </View>
            {children}
        </View>
    );
}

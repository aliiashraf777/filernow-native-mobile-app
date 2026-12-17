// nativeApp\src\features\khata\components\deliver-options.tsx

import { ChevronRight, Download, FolderOpen, Share2 } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import type { DeliverMode } from "@/features/khata/lib/export-file";
import { cn } from "@/lib/cn";

/** Save to device, Share, or Save to a different folder. Shared by every export and by backup. */
export function DeliverOptions({ disabled = false, onPick }: { disabled?: boolean; onPick: (mode: DeliverMode) => void }) {
    const { t } = useTranslation("khata", { keyPrefix: "export" });
    const actions = [
        { mode: "save", label: t("save"), hint: t("saveHint"), icon: Download },
        { mode: "share", label: t("share"), hint: t("shareHint"), icon: Share2 },
        { mode: "save-new", label: t("changeFolder"), hint: t("changeFolderHint"), icon: FolderOpen },
    ] as const;

    return (
        <View className="gap-2">
            {actions.map(({ mode, label, hint, icon: Glyph }) => (
                <Pressable
                    key={mode}
                    accessibilityRole="button"
                    disabled={disabled}
                    onPress={() => onPick(mode)}
                    className={cn(
                        "min-h-[60px] flex-row items-center gap-3 rounded-brand-12 border border-border-clr bg-white px-3 py-3 active:bg-page-bg",
                        disabled && "opacity-45",
                    )}>
                    <View className="h-9 w-9 items-center justify-center rounded-brand-12 bg-primary-tint">
                        <Icon icon={Glyph} size={17} color="primary" />
                    </View>
                    <View className="flex-1">
                        <Text className="font-jakarta-semibold text-xs text-text-dark">{label}</Text>
                        <Text className="mt-0.5 font-jakarta text-[10px] leading-4 text-text-secondary-muted">{hint}</Text>
                    </View>
                    <Icon icon={ChevronRight} size={16} color="text-secondary-muter" />
                </Pressable>
            ))}
        </View>
    );
}

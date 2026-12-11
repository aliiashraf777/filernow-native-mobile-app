// nativeApp\src\components\ui\guide-steps.tsx

import type { LucideIcon } from "lucide-react-native";
import { Text, View } from "react-native";

import { Icon } from "@/components/ui/icon";

export type GuideStep = { key: string; icon: LucideIcon; title: string; body: string };

/** Numbered "how it works" cards used by the guide sheets (Party, offline unlock, later Daily and Business). */
export function GuideSteps({ steps, note }: { steps: GuideStep[]; note?: string }) {
    return (
        <View>
            {steps.map(({ key, icon, title, body }, index) => (
                <View key={key} className="mb-3 flex-row gap-3 rounded-brand-12 border border-border-clr bg-white p-3">
                    <View className="h-9 w-9 items-center justify-center rounded-brand-12 bg-primary-tint">
                        <Icon icon={icon} size={18} color="primary" strokeWidth={2} />
                    </View>
                    <View className="flex-1">
                        <View className="flex-row items-center gap-2">
                            <Text className="font-jakarta-bold text-xs text-text-dark">{title}</Text>
                            <Text className="font-jakarta text-[10px] text-text-secondary-muter">
                                {index + 1}/{steps.length}
                            </Text>
                        </View>
                        <Text className="mt-1 font-jakarta text-xs leading-4 text-text-secondary">{body}</Text>
                    </View>
                </View>
            ))}
            {note ? (
                <View className="rounded-brand-12 bg-warning-bg px-3 py-2.5">
                    <Text className="font-jakarta-medium text-[11px] leading-4 text-text-secondary">{note}</Text>
                </View>
            ) : null}
        </View>
    );
}

// nativeApp\src\components\ui\guide-steps.tsx

import { ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { flipInRTL } from "@/i18n/direction";
import { cn } from "@/lib/cn";

export type GuideStep = { key: string; icon: LucideIcon; title: string; body: string };

type Props = { steps: GuideStep[]; note?: string; onDone?: () => void };

/**
 * "How it works" steps, one at a time (TECH-DEBT 27): a step card, dots you can tap, Back and Next.
 * The last step shows the note and a "Got it" button that calls onDone (the sheets pass their onClose).
 * Starts on step 1 each time the sheet opens, because BottomSheet unmounts its body when it closes.
 */
export function GuideSteps({ steps, note, onDone }: Props) {
    const { t } = useTranslation("common", { keyPrefix: "guide" });
    const [index, setIndex] = useState(0);
    const step = steps[index];
    if (!step) return null;
    const first = index === 0;
    const last = index === steps.length - 1;

    return (
        <View>
            <View className="rounded-brand-12 border border-border-clr bg-white p-4" accessibilityLiveRegion="polite">
                <View className="mb-3 flex-row items-center justify-between">
                    <View className="h-11 w-11 items-center justify-center rounded-brand-12 bg-primary-tint">
                        <Icon icon={step.icon} size={22} color="primary" strokeWidth={2} />
                    </View>
                    <Text className="font-jakarta-semibold text-[11px] text-text-secondary-muted">
                        {t("step", { current: index + 1, total: steps.length })}
                    </Text>
                </View>
                <Text className="font-jakarta-bold text-base text-text-dark">{step.title}</Text>
                <Text className="mt-1.5 font-jakarta text-sm leading-5 text-text-secondary">{step.body}</Text>
            </View>

            <View className="my-3 flex-row items-center justify-center gap-1">
                {steps.map((item, i) => (
                    <Pressable
                        key={item.key}
                        accessibilityRole="button"
                        accessibilityLabel={t("goTo", { n: i + 1 })}
                        accessibilityState={{ selected: i === index }}
                        hitSlop={6}
                        onPress={() => setIndex(i)}
                        className="p-1">
                        <View className={cn("h-2 rounded-full", i === index ? "w-5 bg-primary" : "w-2 bg-border-clr")} />
                    </Pressable>
                ))}
            </View>

            {last && note ? (
                <View className="mb-3 rounded-brand-12 bg-warning-bg px-3 py-2.5">
                    <Text className="font-jakarta-medium text-[11px] leading-4 text-text-secondary">{note}</Text>
                </View>
            ) : null}

            <View className="flex-row gap-3">
                <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ disabled: first }}
                    disabled={first}
                    onPress={() => setIndex(index - 1)}
                    className={cn(
                        "min-h-12 flex-1 flex-row items-center justify-center gap-1 rounded-brand-8 border border-border-clr bg-white active:bg-page-bg",
                        first && "opacity-40",
                    )}>
                    <View style={flipInRTL}>
                        <Icon icon={ChevronLeft} size={16} color="text-secondary" strokeWidth={2.2} />
                    </View>
                    <Text className="font-jakarta-semibold text-sm text-text-secondary">{t("back")}</Text>
                </Pressable>
                <Pressable
                    accessibilityRole="button"
                    onPress={() => (last ? onDone?.() : setIndex(index + 1))}
                    className="min-h-12 flex-1 flex-row items-center justify-center gap-1 rounded-brand-8 bg-primary active:opacity-80">
                    <Text className="font-jakarta-bold text-sm text-white">{last ? t("done") : t("next")}</Text>
                    {last ? null : (
                        <View style={flipInRTL}>
                            <Icon icon={ChevronRight} size={16} color="surface" strokeWidth={2.2} />
                        </View>
                    )}
                </Pressable>
            </View>
        </View>
    );
}

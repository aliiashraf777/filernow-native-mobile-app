// nativeApp\src\components\ui\page-dots.tsx

import { Pressable, View } from "react-native";

import { cn } from "@/lib/cn";

type Props = {
    count: number;
    /** The current page, from 0. */
    index: number;
    onSelect: (index: number) => void;
    /** Screen reader label for each dot, e.g. "Go to step 3". */
    labelOf: (index: number) => string;
};

/** Page dots: the current one is a wide primary pill. Each dot is a 36 px tap target. Used by GuideSteps and the Cards carousel. */
export function PageDots({ count, index, onSelect, labelOf }: Props) {
    return (
        <View className="flex-row items-center justify-center">
            {Array.from({ length: count }, (_, i) => (
                <Pressable
                    key={i}
                    accessibilityRole="button"
                    accessibilityLabel={labelOf(i)}
                    accessibilityState={{ selected: i === index }}
                    onPress={() => onSelect(i)}
                    className="h-9 min-w-9 items-center justify-center">
                    <View className={cn("h-2 rounded-full", i === index ? "w-5 bg-primary" : "w-2 bg-border-clr")} />
                </Pressable>
            ))}
        </View>
    );
}

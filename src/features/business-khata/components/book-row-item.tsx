// nativeApp\src\features\business-khata\components\book-row-item.tsx

import { Text, View } from "react-native";

import type { BookRow } from "@/features/business-khata/lib/book-rows";
import { cn } from "@/lib/cn";

const TONE = { in: "text-success", out: "text-danger", neutral: "text-text-dark" } as const;

/** One line inside a Business book list card (same frame as Daily's TransactionRow in a section). */
export function BookRowItem({ row }: { row: BookRow }) {
    return (
        <View className="mx-4 flex-row items-center gap-3 border-x border-b border-border-clr bg-white px-4 py-3">
            <View className="min-w-0 flex-1">
                <Text numberOfLines={1} className="font-jakarta-semibold text-sm text-text-dark">
                    {row.title}
                </Text>
                {row.subtitle ? (
                    <Text numberOfLines={1} className="mt-0.5 font-jakarta text-xs text-text-secondary">
                        {row.subtitle}
                    </Text>
                ) : null}
            </View>
            <Text numberOfLines={1} className={cn("font-jakarta-bold text-sm", TONE[row.tone])}>
                {row.value}
            </Text>
        </View>
    );
}

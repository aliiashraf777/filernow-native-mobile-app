// nativeApp\src\features\khata\components\transaction-row.tsx

import { SymbolView } from "expo-symbols";
import { UserRound } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { cashFlow, pkr } from "@/features/khata/lib/debt";
import type { EntryKind, IExpenseEntry } from "@/features/khata/types/types";
import { cn } from "@/lib/cn";
import { entryDateTime } from "@/lib/date-format";
import { colors } from "@/theme/tokens";

const KIND: Record<EntryKind, { badge: string; text: string }> = {
    expense: { badge: "bg-danger-bg", text: "text-danger" },
    income: { badge: "bg-success-bg", text: "text-success" },
    debt: { badge: "bg-warning-bg", text: "text-warning" },
};

type Props = {
    entry: IExpenseEntry;
    categoryLabel: string;
    onDelete?: (entry: IExpenseEntry) => void;
    /** Omit for entries that are edited elsewhere (udhaar entries are edited in the Party screen). */
    onEdit?: (entry: IExpenseEntry) => void;
    /** Render as a row inside the screens' shared transaction section. */
    inSection?: boolean;
    /** Linked party, shown as a chip. */
    partyName?: string;
    /** Part of this payment saved as an Udhaar settlement (settledByDaily); the rest is income/expense. */
    settled?: number;
};

export function TransactionRow({ entry, categoryLabel, onDelete, onEdit, inSection = false, partyName, settled }: Props) {
    const { t } = useTranslation("khata");
    const kind = KIND[entry.kind];
    // +1 money in, -1 money out, 0 no cash moved (forgiven udhaar): no sign
    const flow = cashFlow(entry);

    return (
        <View className={cn("flex-row items-center gap-3 border-b border-border-clr bg-white px-4 py-3", inSection && "mx-4 border-x")}>
            <View className="min-w-0 flex-1">
                <Text numberOfLines={1} className="font-jakarta-semibold text-sm text-text-dark">
                    {entry.subject}
                </Text>
                <View className="mt-1 flex-row items-center gap-2">
                    <View className={cn("rounded-full px-2 py-0.5", kind.badge)}>
                        <Text className={cn("font-jakarta-semibold text-[11px]", kind.text)}>{t(`kind.${entry.kind}`)}</Text>
                    </View>
                    {partyName ? (
                        <View
                            accessibilityLabel={t("row.party", { name: partyName })}
                            className="max-w-[45%] shrink flex-row items-center gap-1 rounded-full bg-primary-tint px-2 py-0.5">
                            <Icon icon={UserRound} size={11} color="primary" strokeWidth={2.2} />
                            <Text numberOfLines={1} className="shrink font-jakarta-semibold text-[11px] text-primary">
                                {partyName}
                            </Text>
                        </View>
                    ) : null}
                    <Text numberOfLines={1} className="flex-1 font-jakarta text-xs text-text-secondary-muted">
                        {categoryLabel} · {entryDateTime(entry)}
                    </Text>
                </View>
            </View>
            <View className="items-end">
                <Text className={cn("font-jakarta-bold text-sm", flow > 0 ? "text-success" : flow < 0 && entry.kind === "debt" ? "text-danger" : "text-text-secondary")}>
                    {flow > 0 ? "+" : flow < 0 ? "-" : ""}
                    {pkr(entry.amount)}
                </Text>
                {settled ? (
                    <Text className="mt-0.5 font-jakarta text-[10px] text-warning">{t("row.settled", { amount: pkr(settled) })}</Text>
                ) : null}
            </View>
            {onEdit ? (
                <Pressable accessibilityRole="button" accessibilityLabel={t("row.edit")} onPress={() => onEdit(entry)} hitSlop={10}>
                    <SymbolView name={{ ios: "pencil", android: "edit", web: "edit" }} size={17} tintColor={colors["text-secondary"]} />
                </Pressable>
            ) : null}
            {onDelete ? (
                <Pressable accessibilityRole="button" accessibilityLabel={t("row.delete")} onPress={() => onDelete(entry)} hitSlop={10}>
                    <SymbolView name={{ ios: "trash", android: "delete", web: "delete" }} size={17} tintColor={colors["text-secondary-muted"]} />
                </Pressable>
            ) : null}
        </View>
    );
}
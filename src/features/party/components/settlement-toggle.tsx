// nativeApp\src\features\party\components\settlement-toggle.tsx

import { HandCoins } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { ToggleSwitch } from "@/components/ui/toggle-switch";
import { DEBT_TYPE_META } from "@/features/khata/types/types";
import { debtLabel, pkr, settlementDebtType } from "@/features/khata/lib/debt";
import { cn } from "@/lib/cn";

type Props = {
    /** Money in from the party (income) or out to the party (expense). */
    kind: "income" | "expense";
    partyName: string;
    /** The party's current Udhaar balance: + they owe you, - you owe them. */
    balance: number;
    value: boolean;
    onChange: (next: boolean) => void;
};

/**
 * "This pays their udhaar" (P5). One save, two linked records: the payment and the matching
 * Udhaar settlement in the party's Ledger. Shown only once a party is chosen; off by default.
 * Shared by Daily now, Cashbook and bill payments in 4B.
 */
export function SettlementToggle({ kind, partyName, balance, value, onChange }: Props) {
    const { t } = useTranslation("party", { keyPrefix: "settlement" });
    const typeLabel = debtLabel(DEBT_TYPE_META[settlementDebtType(kind)].categoryId);
    // the direction that this payment would actually reduce
    const owed = kind === "income" ? Math.max(balance, 0) : Math.max(-balance, 0);
    const status =
        balance > 0
            ? t("theyOwe", { name: partyName, amount: pkr(balance) })
            : balance < 0
                ? t("youOwe", { name: partyName, amount: pkr(-balance) })
                : t("clear", { name: partyName });

    return (
        <View className={cn("mb-4 rounded-brand-12 border p-3", value ? "border-primary/25 bg-primary-tint" : "border-border-clr bg-white")}>
            <View className="flex-row items-center gap-3">
                <View className="h-9 w-9 items-center justify-center rounded-brand-12 bg-page-bg">
                    <Icon icon={HandCoins} size={18} color={value ? "primary" : "text-secondary"} />
                </View>
                <View className="flex-1">
                    <Text className="font-jakarta-semibold text-sm text-text-dark">{t(kind === "income" ? "labelIncome" : "labelExpense")}</Text>
                    <Text className="mt-0.5 font-jakarta text-[11px] leading-4 text-text-secondary-muted">{status}</Text>
                </View>
                <ToggleSwitch value={value} onValueChange={onChange} accessibilityLabel={t(kind === "income" ? "labelIncome" : "labelExpense")} />
            </View>
            <Text className="mt-2 font-jakarta text-[11px] leading-4 text-text-secondary">
                {value ? t("onHint", { type: typeLabel }) : t("offHint")}
            </Text>
            {value && owed === 0 ? (
                <Text className="mt-1 font-jakarta-medium text-[11px] leading-4 text-warning">{t("nothingOwed")}</Text>
            ) : null}
        </View>
    );
}

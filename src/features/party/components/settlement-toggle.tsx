// nativeApp\src\features\party\components\settlement-toggle.tsx

import { HandCoins } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";

import { Field, Input } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { ToggleSwitch } from "@/components/ui/toggle-switch";
import { DEBT_TYPE_META } from "@/features/khata/types/types";
import { CURRENCY, debtLabel, pkr, settlementCap, settlementDebtType } from "@/features/khata/lib/debt";
import { cn } from "@/lib/cn";

type Props = {
    /** Money in from the party (income) or out to the party (expense). */
    kind: "income" | "expense";
    partyName: string;
    /** The party's Udhaar balance before this entry: + they owe you, - you owe them. */
    balance: number;
    /** The whole payment typed in the entry form. */
    amount: number;
    value: boolean;
    onChange: (next: boolean) => void;
    /** The settled part as typed; empty means "as much as is owed". */
    settleAmount: string;
    onSettleAmountChange: (next: string) => void;
};

/**
 * "This pays their udhaar" (P5). One save, two linked records: the payment and an Udhaar settlement
 * for the part that was owed. The rest stays income/expense, so the balance never flips.
 * Shown only once a party is chosen; off by default; disabled when nothing is owed in this direction.
 * Shared by Daily now, Cashbook and bill payments in 4B.
 */
export function SettlementToggle({ kind, partyName, balance, amount, value, onChange, settleAmount, onSettleAmountChange }: Props) {
    const { t } = useTranslation("party", { keyPrefix: "settlement" });
    const typeLabel = debtLabel(DEBT_TYPE_META[settlementDebtType(kind)].categoryId);
    // the same rule the store applies on save
    const owed = settlementCap(kind, balance, Number.POSITIVE_INFINITY);
    const cap = settlementCap(kind, balance, amount > 0 ? amount : 0);
    const settled = settleAmount === "" ? cap : Math.min(cap, Number(settleAmount) || 0);
    const rest = Math.max(0, amount - settled);
    const label = t(kind === "income" ? "labelIncome" : "labelExpense");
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
                    <Text className="font-jakarta-semibold text-sm text-text-dark">{label}</Text>
                    <Text className="mt-0.5 font-jakarta text-[11px] leading-4 text-text-secondary-muted">{status}</Text>
                </View>
                <ToggleSwitch value={value && owed > 0} onValueChange={onChange} accessibilityLabel={label} disabled={owed === 0} />
            </View>
            {owed === 0 ? (
                <Text className="mt-2 font-jakarta text-[11px] leading-4 text-text-secondary">{t("nothingOwed")}</Text>
            ) : value ? (
                <>
                    <Field label={t("amountLabel")} hint={t("amountHint", { max: pkr(owed) })} className="mb-0 mt-3">
                        <Input
                            prefix={CURRENCY}
                            placeholder={String(cap)}
                            keyboardType="decimal-pad"
                            value={settleAmount}
                            onChangeText={(next) => onSettleAmountChange(next.replace(/[^0-9.]/g, ""))}
                        />
                    </Field>
                    <Text className="mt-2 font-jakarta text-[11px] leading-4 text-text-secondary">
                        {t(kind === "income" ? "splitIncome" : "splitExpense", { type: typeLabel, settled: pkr(settled), rest: pkr(rest) })}
                    </Text>
                </>
            ) : (
                <Text className="mt-2 font-jakarta text-[11px] leading-4 text-text-secondary">{t("offHint")}</Text>
            )}
        </View>
    );
}

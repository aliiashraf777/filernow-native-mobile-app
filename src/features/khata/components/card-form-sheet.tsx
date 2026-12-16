// nativeApp\src\features\khata\components\card-form-sheet.tsx

import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Field, FormButton, Input } from "@/components/ui/form";
import { GradientFill } from "@/components/ui/gradient-fill";
import { AtmCard, GRADIENTS } from "@/features/khata/components/atm-card";
import { CURRENCY } from "@/features/khata/lib/debt";
import type { ICard } from "@/features/khata/types/types";
import { cn } from "@/lib/cn";

const GRADIENT_OPTIONS: ICard["gradient"][] = ["primary", "secondary", "dark"];

type Props = {
    visible: boolean;
    card?: ICard | null; // pass a card = EDIT mode
    onClose: () => void;
    /** Resolves true when saved; the sheet only closes then. */
    onSubmit: (data: Omit<ICard, "id">) => Promise<boolean>;
};

export function CardFormSheet({ visible, card, onClose, onSubmit }: Props) {
    const { t } = useTranslation("khata", { keyPrefix: "daily.cards.form" });
    const [label, setLabel] = useState("");
    const [balance, setBalance] = useState("");
    const [last4, setLast4] = useState("");
    const [month, setMonth] = useState("");
    const [year, setYear] = useState("");
    const [gradient, setGradient] = useState<ICard["gradient"]>("primary");
    const [saving, setSaving] = useState(false);
    // the server can't rename a card or change its number; balance/expiry/colour can change
    const locked = !!card;

    const openKey = visible ? (card?.id ?? "new") : null;
    const [prevOpenKey, setPrevOpenKey] = useState(openKey);
    if (openKey !== prevOpenKey) {
        setPrevOpenKey(openKey);
        if (openKey !== null) {
            setLabel(card?.label ?? "");
            setBalance(card ? String(card.balance) : "");
            setLast4(card?.last4 ?? "");
            setMonth(card?.expiryMonth != null ? String(card.expiryMonth) : "");
            setYear(card?.expiryYear != null ? String(card.expiryYear) : "");
            setGradient(card?.gradient ?? "primary");
        }
    }

    const balanceNum = balance === "" ? 0 : Number(balance);
    const m = Number(month);
    const y = Number(year);
    // expiry is optional (the server doesn't need it), but if given it must be complete and valid
    const noExpiry = month === "" && year === "";
    const expiryOk = noExpiry || (m >= 1 && m <= 12 && year !== "" && y >= 0 && y <= 99);
    const valid = label.trim().length > 0 && /^\d{4}$/.test(last4) && expiryOk && balanceNum >= 0;

    const submit = async () => {
        if (!valid || saving) return;
        setSaving(true);
        const ok = await onSubmit({
            label: label.trim(),
            balance: balanceNum,
            last4,
            expiryMonth: noExpiry ? undefined : m,
            expiryYear: noExpiry ? undefined : y,
            gradient,
        });
        setSaving(false);
        if (ok) onClose();
    };

    return (
        <BottomSheet
            visible={visible}
            onClose={onClose}
            heightRatio={0.85}
            title={card ? t("editTitle") : t("addTitle")}
            subtitle={t("subtitle")}
            footer={<FormButton label={card ? t("update") : t("save")} disabled={!valid || saving} onPress={submit} />}>
            <View className="mb-4 rounded-brand-12 bg-page-bg p-3">
                <AtmCard
                    card={{
                        gradient,
                        label,
                        balance: balance === "" ? undefined : balanceNum,
                        last4,
                        expiryMonth: month === "" ? undefined : m,
                        expiryYear: year === "" ? undefined : y,
                    }}
                />
            </View>

            <Field label={t("name")} required hint={locked ? t("nameLocked") : t("nameHint")}>
                <Input placeholder="Meezan Bank" value={label} onChangeText={setLabel} maxLength={24} autoCorrect={false} editable={!locked} />
            </Field>

            <View className="flex-row gap-3">
                <View className="flex-1">
                    <Field label={t("balance")} hint={t("balanceHint")}>
                        <Input prefix={CURRENCY} placeholder="0" keyboardType="decimal-pad" value={balance} onChangeText={(text) => setBalance(text.replace(/[^0-9.]/g, ""))} />
                    </Field>
                </View>
                <View className="flex-1">
                    <Field label={t("last4")} required hint={t("last4Hint")}>
                        <Input placeholder="1289" keyboardType="number-pad" maxLength={4} value={last4} onChangeText={(text) => setLast4(text.replace(/\D/g, ""))} editable={!locked} />
                    </Field>
                </View>
            </View>

            <View className="flex-row gap-3">
                <View className="flex-1">
                    <Field label={t("month")}>
                        <Input placeholder="08" keyboardType="number-pad" maxLength={2} value={month} onChangeText={(text) => setMonth(text.replace(/\D/g, ""))} />
                    </Field>
                </View>
                <View className="flex-1">
                    <Field label={t("year")}>
                        <Input placeholder="28" keyboardType="number-pad" maxLength={2} value={year} onChangeText={(text) => setYear(text.replace(/\D/g, ""))} />
                    </Field>
                </View>
            </View>

            <Field label={t("color")}>
                <View className="flex-row gap-2">
                    {GRADIENT_OPTIONS.map((key) => (
                        <Pressable
                            key={key}
                            accessibilityRole="radio"
                            accessibilityState={{ checked: gradient === key }}
                            onPress={() => setGradient(key)}
                            className={cn(
                                "h-11 flex-1 items-center justify-center overflow-hidden rounded-brand-8 border-2",
                                gradient === key ? "border-text-dark" : "border-transparent",
                            )}>
                            <GradientFill colors={GRADIENTS[key]} />
                            <Text className="font-jakarta-semibold text-xs text-white">{t(`gradient.${key}`)}</Text>
                        </Pressable>
                    ))}
                </View>
            </Field>
        </BottomSheet>
    );
}
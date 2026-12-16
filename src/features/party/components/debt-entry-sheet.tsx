// nativeApp\src\features\party\components\debt-entry-sheet.tsx

import { ChevronDown, HandCoins, UserRound } from "lucide-react-native";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, TextInput, View } from "react-native";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { DateTimeFields } from "@/components/ui/date-time-fields";
import { Field, FormButton, Input } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { OptionSheet } from "@/components/ui/option-sheet";
import { CURRENCY, debtLabel, debtSign } from "@/features/khata/lib/debt";
import {
    DEBT_TYPE_META,
    type IExpenseEntry,
    type IParty,
} from "@/features/khata/types/types";
import { cn } from "@/lib/cn";
import { entryTime, localDate, localTime } from "@/lib/date-format";
import { useSheetSwap } from "@/lib/sheet-swap";
import { colors } from "@/theme/tokens";

export type DebtEntryPayload = Omit<IExpenseEntry, "id">;
type Errors = { amount?: string; type?: string };

type Props = {
    visible: boolean;
    party: IParty;
    /** 1 = You Gave, -1 = You Got. Ignored while editing (taken from the entry). */
    sign: 1 | -1;
    editing?: IExpenseEntry | null;
    defaultCategoryId?: string;
    onClose: () => void;
    onSaved: (entry: DebtEntryPayload) => void;
};

export function DebtEntrySheet({ visible, party, sign, editing, defaultCategoryId, onClose, onSaved }: Props) {
    const { t } = useTranslation("party");
    const activeSign = editing ? debtSign(editing) || sign : sign;
    const options = useMemo(() => Object.values(DEBT_TYPE_META).filter((m) => m.sign === activeSign), [activeSign]);

    const [categoryId, setCategoryId] = useState("");
    const [amount, setAmount] = useState("");
    const [date, setDate] = useState(localDate());
    const [time, setTime] = useState(localTime());
    const [note, setNote] = useState("");
    const [errors, setErrors] = useState<Errors>({});
    const [typePickerOpen, setTypePickerOpen] = useState(false);
    const swap = useSheetSwap();

    const selectedType = options.find((option) => option.categoryId === categoryId);
    const typeOptions = options.map((option) => ({ value: option.categoryId, label: debtLabel(option.categoryId) }));

    const openTypePicker = () => swap.open(() => setTypePickerOpen(true));

    const closeTypePicker = () => {
        setTypePickerOpen(false);
        swap.back();
    };

    const openKey = visible ? (editing?.id ?? "new") : null;
    const [prevOpenKey, setPrevOpenKey] = useState(openKey);
    if (openKey !== prevOpenKey) {
        setPrevOpenKey(openKey);
        if (openKey !== null) {
            setErrors({});
            if (editing) {
                setCategoryId(editing.categoryId);
                setAmount(String(editing.amount));
                setDate(editing.date.slice(0, 10));
                setTime(entryTime(editing) || localTime());
                setNote(editing.description ?? "");
            } else {
                setCategoryId(defaultCategoryId ?? options[0]?.categoryId ?? "");
                setAmount("");
                setDate(localDate());
                setTime(localTime());
                setNote("");
            }
        }
    }

    const submit = () => {
        const value = Number(amount);
        const next: Errors = {};
        if (!(value > 0)) next.amount = t("entry.amountError");
        if (!categoryId) next.type = t("entry.typeError");
        setErrors(next);
        if (Object.keys(next).length) return;
        onSaved({
            kind: "debt",
            subject: party.name,
            partyId: party.id,
            categoryId,
            amount: value,
            date,
            time,
            description: note.trim() || undefined,
        });
        onClose();
    };

    const gave = activeSign > 0;
    const directionStyle = gave ? "text-danger" : "text-success";
    const partyType = t(`types.${party.type}`);

    return (
        <>
            <BottomSheet
                visible={visible && !swap.paused}
                onClose={onClose}
                heightRatio={0.85}
                title={t(gave ? "entry.gaveTitle" : "entry.gotTitle", { name: party.name })}
                subtitle={editing ? t("entry.editSubtitle") : t("entry.subtitle")}
                headerLeading={
                    <View className="h-10 w-10 items-center justify-center rounded-brand-12 bg-page-bg">
                        <Icon icon={HandCoins} size={19} color={gave ? "danger" : "success"} strokeWidth={2.2} />
                    </View>
                }
                footer={
                    <FormButton
                        label={editing ? t("entry.saveChanges") : t("entry.save")}
                        onPress={submit}
                        className={gave ? "bg-danger" : "bg-success"}
                    />
                }>
                <Field label={t("title")}>
                    <View className="min-h-12 flex-row items-center gap-2 rounded-brand-12 border border-border-clr bg-white px-3">
                        <Icon icon={UserRound} size={17} color="text-secondary-muted" />
                        <View className="flex-1">
                            <Text numberOfLines={1} className="font-jakarta-medium text-sm text-text-dark">{party.name}</Text>
                            <Text className="font-jakarta text-[11px] text-text-secondary-muted">{partyType}</Text>
                        </View>
                        <View className={cn("rounded-full px-2 py-1", gave ? "bg-danger-bg" : "bg-success-bg")}>
                            <Text className={cn("font-jakarta-semibold text-[10px]", directionStyle)}>{t(gave ? "ledger.gave" : "ledger.got")}</Text>
                        </View>
                    </View>
                </Field>

                <View className="mb-4 mt-4 flex-row gap-3">
                    <View className="flex-1">
                        <Field label={t("entry.type")} required error={errors.type} className="mb-0">
                            <Pressable
                                accessibilityRole="button"
                                onPress={openTypePicker}
                                className="min-h-12 flex-row items-center justify-between gap-1 rounded-brand-12 border border-border-clr bg-white px-3 active:bg-page-bg">
                                <Text numberOfLines={1} className={cn("flex-1 font-jakarta text-sm", selectedType ? "text-text-dark" : "text-text-secondary-muted")}>
                                    {selectedType ? debtLabel(selectedType.categoryId) : t("entry.choose")}
                                </Text>
                                <Icon icon={ChevronDown} size={16} color="text-secondary-muted" />
                            </Pressable>
                        </Field>
                    </View>
                    <View className="flex-1">
                        <Field label={t("entry.amount")} required error={errors.amount} className="mb-0">
                            <Input
                                prefix={CURRENCY}
                                placeholder={t("entry.amountPlaceholder")}
                                keyboardType="decimal-pad"
                                value={amount}
                                onChangeText={(value) => {
                                    setAmount(value.replace(/[^0-9.]/g, ""));
                                    setErrors((current) => ({ ...current, amount: undefined }));
                                }}
                            />
                        </Field>
                    </View>
                </View>

                <DateTimeFields
                    dateLabel={t("entry.date")}
                    dateValue={date}
                    onDateChange={setDate}
                    datePlaceholder={t("entry.choose")}
                    timeLabel={t("entry.time")}
                    timeValue={time}
                    onTimeChange={setTime}
                    timePlaceholder={t("entry.choose")}
                />

                <Field label={t("entry.note")} hint={t("entry.noteHint")}>
                    <TextInput
                        value={note}
                        onChangeText={setNote}
                        multiline
                        textAlignVertical="top"
                        placeholder={t("entry.notePlaceholder")}
                        placeholderTextColor={colors["text-secondary-muter"]}
                        className="min-h-[76px] rounded-brand-12 border border-border-clr bg-white p-3 font-jakarta text-sm text-text-dark"
                    />
                </Field>
            </BottomSheet>
            <OptionSheet
                visible={typePickerOpen}
                title={t("entry.type")}
                options={typeOptions}
                value={categoryId}
                onChange={(value) => {
                    setCategoryId(value);
                    setErrors((current) => ({ ...current, type: undefined }));
                }}
                onClose={closeTypePicker}
            />
        </>
    );
}
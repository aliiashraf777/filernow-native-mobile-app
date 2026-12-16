// nativeApp\src\features\khata\components\detailed-entry-sheet.tsx

import { ArrowDownLeft, ArrowUpRight, ChevronDown, UserRound, UserRoundPlus } from "lucide-react-native";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, TextInput, View } from "react-native";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { DateTimeFields } from "@/components/ui/date-time-fields";
import { Field, FormButton, Input } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { OptionSheet } from "@/components/ui/option-sheet";
import { useBusinessData } from "@/features/khata/hooks/use-business-data";
import { CURRENCY, balanceBefore, isSettlementOf, pkr } from "@/features/khata/lib/debt";
import { useKhataStore } from "@/features/khata/store/khata-store";
import { type IExpenseEntry } from "@/features/khata/types/types";
import { PartyFormSheet } from "@/features/party/components/party-form-sheet";
import { ContactsImportFlow } from "@/features/party/components/contacts-import-flow";
import { PartyPickerSheet } from "@/features/party/components/party-picker-sheet";
import { SettlementToggle } from "@/features/party/components/settlement-toggle";
import { afterSheetClose, useSheetSwap } from "@/lib/sheet-swap";
import { cn } from "@/lib/cn";
import { entryTime, localDate, localTime } from "@/lib/date-format";
import { colors } from "@/theme/tokens";

type Kind = "income" | "expense";
type Props = { visible: boolean; kind: Kind; editing?: IExpenseEntry | null; onClose: () => void };
type Errors = { subject?: string; amount?: string; category?: string };
type Picker = "party" | "category" | "card";

export function DetailedEntrySheet({ visible, kind, editing, onClose }: Props) {
    const { t } = useTranslation(["khata", "common"]);
    const addEntry = useKhataStore((s) => s.addEntry);
    const updateEntry = useKhataStore((s) => s.updateEntry);
    const addParty = useKhataStore((s) => s.addParty);
    const { cards, categories, parties, entries, dataMode } = useBusinessData();
    const categoryOptions = useMemo(() => categories.filter((c) => c.kind === kind), [categories, kind]);

    const [subject, setSubject] = useState("");
    const [saving, setSaving] = useState(false);
    const [categoryId, setCategoryId] = useState("");
    const [amount, setAmount] = useState("");
    const [date, setDate] = useState(localDate());
    const [time, setTime] = useState(localTime());
    const [cardId, setCardId] = useState("");
    const [partyId, setPartyId] = useState("");
    const [note, setNote] = useState("");
    const [settle, setSettle] = useState(false);
    const [settleAmount, setSettleAmount] = useState("");
    const [errors, setErrors] = useState<Errors>({});
    const [picker, setPicker] = useState<Picker | null>(null);
    const [partyFormOpen, setPartyFormOpen] = useState(false);
    const [contactsOpen, setContactsOpen] = useState(false);
    const swap = useSheetSwap();

    const income = kind === "income";
    const KindIcon = income ? ArrowDownLeft : ArrowUpRight;
    const selectedParty = parties.find((party) => party.id === partyId);
    // the party's Udhaar balance without this entry's own settlement, so editing shows the "before" state
    const partyBalance = partyId ? balanceBefore(entries, partyId, editing?.id) : 0;
    const selectedCategory = categoryOptions.find((category) => category.id === categoryId);
    const selectedCard = cards.find((card) => card.id === cardId);
    const cardOptions = [
        { value: "", label: t("daily.entry.cash") },
        ...cards
            .filter((card) => dataMode === "demo" || !card.localOnly)
            .map((card) => ({ value: card.id, label: `${card.label} · ${pkr(card.balance)}` })),
    ];

    const openPicker = (next: Picker) => swap.open(() => setPicker(next));

    const closePicker = () => {
        setPicker(null);
        swap.back();
    };

    const openPartyForm = () => swap.open(() => setPartyFormOpen(true));

    const closePartyForm = () => {
        setPartyFormOpen(false);
        swap.back();
    };

    const openKey = visible ? `${editing?.id ?? "new"}:${kind}` : null;
    const [prevOpenKey, setPrevOpenKey] = useState(openKey);
    if (openKey !== prevOpenKey) {
        setPrevOpenKey(openKey);
        if (openKey !== null) {
            setErrors({});
            const first = categoryOptions[0]?.id ?? "";
            if (editing) {
                setSubject(editing.subject);
                setCategoryId(categoryOptions.some((c) => c.id === editing.categoryId) ? editing.categoryId : first);
                setAmount(String(editing.amount));
                setDate(editing.date.slice(0, 10));
                setTime(entryTime(editing) || localTime());
                setCardId(editing.cardId ?? "");
                setPartyId(editing.partyId ?? "");
                setNote(editing.description ?? "");
                const linked = entries.find((e) => e.kind === "debt" && isSettlementOf(e, editing.id));
                setSettle(!!linked);
                setSettleAmount(linked ? String(linked.amount) : "");
            } else {
                setSubject("");
                setCategoryId(first);
                setAmount("");
                setDate(localDate());
                setTime(localTime());
                setCardId("");
                setPartyId("");
                setNote("");
                setSettle(false);
                setSettleAmount("");
            }
        }
    }

    const submit = async () => {
        if (saving) return;
        const value = Number(amount);
        const next: Errors = {};
        if (subject.trim().length < 2) next.subject = t("daily.entry.errors.subject");
        if (!(value > 0)) next.amount = t("daily.entry.errors.amount");
        if (!categoryId) next.category = t("daily.entry.errors.category");
        setErrors(next);
        if (Object.keys(next).length) return;

        const payload = {
            kind,
            subject: subject.trim(),
            categoryId,
            amount: value,
            date,
            time,
            description: note.trim() || undefined,
            cardId: cardId || undefined,
            partyId: partyId || undefined,
        };
        setSaving(true);
        // empty = settle as much as is owed; the store caps it either way (settlementCap)
        const options = { settle: settle && !!partyId, settleAmount: settleAmount === "" ? undefined : Number(settleAmount) || 0 };
        const ok = editing ? updateEntry(editing.id, payload, options) : await addEntry(payload, options);
        setSaving(false);
        if (ok) onClose();
    };

    return (
        <>
            <BottomSheet
                visible={visible && !swap.paused}
                onClose={onClose}
                heightRatio={0.85}
                title={t(editing ? "daily.entry.editTitle" : "daily.entry.title", { kind: t(`kind.${kind}`) })}
                subtitle={t(`daily.entry.${kind}Subtitle`)}
                headerLeading={
                    <View className="h-10 w-10 items-center justify-center rounded-brand-12 bg-page-bg">
                        <Icon icon={KindIcon} size={19} color={income ? "success" : "danger"} strokeWidth={2.2} />
                    </View>
                }
                footer={
                    <FormButton
                        label={t(saving ? "daily.entry.saving" : editing ? "daily.entry.saveChanges" : "daily.entry.save")}
                        onPress={submit}
                        disabled={saving}
                        className={income ? "bg-success" : "bg-danger"}
                    />
                }>
                <Field label={t("daily.entry.party")} hint={t("daily.entry.partyHint")}>
                    <View className="flex-row gap-2">
                        <Pressable
                            accessibilityRole="button"
                            onPress={() => openPicker("party")}
                            className="min-h-12 flex-1 flex-row items-center gap-2 rounded-brand-12 border border-border-clr bg-white px-3 active:bg-page-bg">
                            <Icon icon={UserRound} size={17} color="text-secondary-muted" />
                            <Text numberOfLines={1} className={cn("flex-1 font-jakarta text-sm", selectedParty ? "text-text-dark" : "text-text-secondary-muted")}>
                                {selectedParty?.name ?? t("daily.entry.noParty")}
                            </Text>
                            <Icon icon={ChevronDown} size={16} color="text-secondary-muted" />
                        </Pressable>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={t("daily.entry.addParty")}
                            onPress={openPartyForm}
                            className="h-12 w-12 items-center justify-center rounded-brand-12 border border-primary bg-white active:bg-page-bg">
                            <Icon icon={UserRoundPlus} size={18} color="primary" />
                        </Pressable>
                    </View>
                </Field>

                {selectedParty ? (
                    <SettlementToggle
                        kind={kind}
                        partyName={selectedParty.name}
                        balance={partyBalance}
                        amount={Number(amount) || 0}
                        value={settle}
                        onChange={setSettle}
                        settleAmount={settleAmount}
                        onSettleAmountChange={setSettleAmount}
                    />
                ) : null}

                <Field
                    label={t(`daily.entry.${kind}Subject`)}
                    required
                    hint={t("daily.entry.subjectHint")}
                    error={errors.subject}>
                    <Input
                        placeholder={t(`daily.entry.${kind}Placeholder`)}
                        value={subject}
                        onChangeText={(value) => {
                            setSubject(value);
                            setErrors((current) => ({ ...current, subject: undefined }));
                        }}
                        autoCorrect={false}
                    />
                </Field>

                <View className="mb-4 flex-row gap-3">
                    <View className="flex-1">
                        <Field label={t("daily.entry.category")} required error={errors.category} className="mb-0">
                            <Pressable
                                accessibilityRole="button"
                                onPress={() => openPicker("category")}
                                className="min-h-12 flex-row items-center justify-between gap-1 rounded-brand-12 border border-border-clr bg-white px-3 active:bg-page-bg">
                                <Text numberOfLines={1} className={cn("flex-1 font-jakarta text-sm", selectedCategory ? "text-text-dark" : "text-text-secondary-muted")}>
                                    {selectedCategory?.label ?? t("daily.entry.choose")}
                                </Text>
                                <Icon icon={ChevronDown} size={16} color="text-secondary-muted" />
                            </Pressable>
                        </Field>
                    </View>
                    <View className="flex-1">
                        <Field label={t("daily.entry.amount")} required error={errors.amount} className="mb-0">
                            <Input
                                prefix={CURRENCY}
                                placeholder={t("daily.entry.amountPlaceholder")}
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

                <Field
                    label={t(`daily.entry.${kind}CardLabel`)}
                    hint={t("daily.entry.balanceHint")}>
                    <Pressable
                        accessibilityRole="button"
                        onPress={() => openPicker("card")}
                        className="min-h-12 flex-row items-center justify-between rounded-brand-12 border border-border-clr bg-white px-3 active:bg-page-bg">
                        <Text numberOfLines={1} className={cn("flex-1 font-jakarta text-sm", selectedCard || !cardId ? "text-text-dark" : "text-text-secondary-muted")}>
                            {selectedCard ? `${selectedCard.label} · ${pkr(selectedCard.balance)}` : !cardId ? t("daily.entry.cash") : t("daily.entry.choose")}
                        </Text>
                        <Icon icon={ChevronDown} size={16} color="text-secondary-muted" />
                    </Pressable>
                </Field>

                <DateTimeFields
                    dateLabel={t("daily.entry.date")}
                    dateValue={date}
                    onDateChange={setDate}
                    datePlaceholder={t("daily.entry.choose")}
                    timeLabel={t("daily.entry.time")}
                    timeValue={time}
                    onTimeChange={setTime}
                    timePlaceholder={t("daily.entry.choose")}
                />

                <Field label={t("daily.entry.note")} hint={t("daily.entry.noteHint")}>
                    <TextInput
                        value={note}
                        onChangeText={setNote}
                        multiline
                        textAlignVertical="top"
                        placeholder={t("daily.entry.notePlaceholder")}
                        placeholderTextColor={colors["text-secondary-muter"]}
                        className="min-h-[76px] rounded-brand-12 border border-border-clr bg-white p-3 font-jakarta text-sm text-text-dark"
                    />
                </Field>
            </BottomSheet>
            <PartyPickerSheet
                visible={picker === "party"}
                title={t("daily.entry.chooseParty")}
                allowNone
                selectedId={partyId || undefined}
                onSelect={(party) => {
                    setPartyId(party?.id ?? "");
                    closePicker();
                }}
                onAddParty={() => {
                    setPicker(null);
                    afterSheetClose(() => setPartyFormOpen(true));
                }}
                onImportContacts={() => {
                    setPicker(null);
                    afterSheetClose(() => setContactsOpen(true));
                }}
                onClose={closePicker}
            />
            <ContactsImportFlow
                visible={contactsOpen}
                defaultType={kind === "income" ? "customer" : "supplier"}
                onClose={(added) => {
                    setContactsOpen(false);
                    // new parties: back to the picker to choose one; cancelled: back to the entry form
                    if (added > 0) afterSheetClose(() => setPicker("party"));
                    else swap.back();
                }}
            />
            <OptionSheet
                visible={picker === "category"}
                title={t("daily.entry.chooseCategory")}
                options={categoryOptions.map((category) => ({ value: category.id, label: category.label }))}
                value={categoryId}
                onChange={(value) => {
                    setCategoryId(value);
                    setErrors((current) => ({ ...current, category: undefined }));
                }}
                onClose={closePicker}
            />
            <OptionSheet
                visible={picker === "card"}
                title={t("daily.entry.chooseCard")}
                options={cardOptions}
                value={cardId}
                onChange={(value) => {
                    setCardId(value);
                    setErrors((current) => ({ ...current, card: undefined }));
                }}
                onClose={closePicker}
            />
            <PartyFormSheet
                visible={partyFormOpen}
                onClose={closePartyForm}
                onSaved={(value) => {
                    const party = addParty(value);
                    setPartyId(party.id);
                }}
            />
        </>
    );
}

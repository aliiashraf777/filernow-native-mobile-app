// nativeApp\src\features\party\screens\party-detail-screen.tsx

import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Pressable, Text, View } from "react-native";

import { ConfirmModal } from "@/components/ui/confirm-modal";
import { Input } from "@/components/ui/form";
import { PlaceholderScreen } from "@/components/ui/placeholder-screen";
import { DataModeBar } from "@/features/khata/components/data-mode-bar";
import { buildLedger, debtLabel, partyTypeLabel } from "@/features/khata/lib/debt";
import { useKhataStore } from "@/features/khata/store/khata-store";
import { DEBT_TYPE_META, type IExpenseEntry } from "@/features/khata/types/types";
import { DebtEntrySheet } from "@/features/party/components/debt-entry-sheet";
import { LedgerHeader, LedgerRowItem } from "@/features/party/components/ledger";
import { PartyLedgerSortSheet, type PartyLedgerSortOrder } from "@/features/party/components/party-ledger-sort-sheet";
import { PartyBalanceCard } from "@/features/party/components/party-balance-card";
import { PartyFormSheet } from "@/features/party/components/party-form-sheet";
import { ReminderDateSheet } from "@/features/party/components/reminder-date-sheet";
import { contactBlockReason, openSms, openWhatsApp, reminderText, waDigits } from "@/features/party/lib/party-contact";
import { PARTY_BASE, partyHref } from "@/features/party/lib/party";
import { formatDateTime } from "@/lib/date-format";
import { toast } from "@/lib/toast";
import { colors } from "@/theme/tokens";
import { useBusinessData } from "@/features/khata/hooks/use-business-data";

type IconName = SymbolViewProps["name"];
type DeleteTarget = { kind: "party" } | { kind: "entry"; entry: IExpenseEntry };

function ActionButton({ icon, label, sub, disabled, onPress }: { icon: IconName; label: string; sub?: string; disabled?: boolean; onPress: () => void }) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !!disabled }}
            onPress={onPress}
            className="min-h-14 grow basis-[47%] flex-col items-center justify-center gap-1 rounded-brand-12 border border-border-clr bg-white px-2.5 py-2 active:opacity-80"
            style={{ opacity: disabled ? 0.45 : 1 }}>
            <SymbolView name={icon} size={18} tintColor={colors.warning} />
            <Text numberOfLines={1} adjustsFontSizeToFit className="font-jakarta-medium text-xs text-text-dark">{label}</Text>
            {sub ? <Text numberOfLines={1} className="font-jakarta-semibold text-[10px] text-primary">{sub}</Text> : null}
        </Pressable>
    );
}

export default function PartyDetailScreen() {
    const { t } = useTranslation(["party", "common"]);
    const { slug } = useLocalSearchParams<{ slug: string }>();
    const router = useRouter();
    // const party = useKhataStore((s) => s.parties.find((p) => p.slug === slug || p.id === slug));
    // const entries = useKhataStore((s) => s.entries);
    const { parties, entries } = useBusinessData();
    const party = parties.find((p) => p.slug === slug || p.id === slug);
    const partyEntryCounts = useMemo(() => {
        const linked = entries.filter((entry) => entry.partyId === party?.id);
        return {
            debtCount: linked.filter((entry) => entry.kind === "debt").length,
            unlinkCount: linked.filter((entry) => entry.kind !== "debt" && entry.remote).length,
        };
    }, [entries, party?.id]);
    const addEntry = useKhataStore((s) => s.addEntry);
    const updateEntry = useKhataStore((s) => s.updateEntry);
    const deleteEntry = useKhataStore((s) => s.deleteEntry);
    const updateParty = useKhataStore((s) => s.updateParty);
    const deleteParty = useKhataStore((s) => s.deleteParty);

    const [txn, setTxn] = useState<1 | -1 | null>(null); // 1 = You Gave, -1 = You Got
    const [editing, setEditing] = useState<IExpenseEntry | null>(null);
    const [partyFormOpen, setPartyFormOpen] = useState(false);
    const [reminderOpen, setReminderOpen] = useState(false);
    const [q, setQ] = useState("");
    const [sortOpen, setSortOpen] = useState(false);
    const [sortOrder, setSortOrder] = useState<PartyLedgerSortOrder>("newest");
    const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

    const rows = useMemo(() => buildLedger(entries, party?.id ?? ""), [entries, party?.id]);
    const balance = rows.length ? rows[rows.length - 1].balance : 0;
    const { gave, got } = useMemo(
        () => ({
            gave: rows.filter((r) => r.sign > 0).reduce((s, r) => s + r.entry.amount, 0),
            got: rows.filter((r) => r.sign < 0).reduce((s, r) => s + r.entry.amount, 0),
        }),
        [rows],
    );
    const shown = useMemo(() => {
        const k = q.trim().toLowerCase();
        const list = k ? rows.filter((r) => `${debtLabel(r.entry.categoryId)} ${r.entry.description ?? ""}`.toLowerCase().includes(k)) : rows;
        const sorted = [...list];
        if (sortOrder === "newest") sorted.reverse();
        return sorted;
    }, [rows, q, sortOrder]);

    if (!party) return <PlaceholderScreen title={t("notFound")} headerTitle={t("title")} />;

    const blocked = contactBlockReason(party, balance);
    const contact = async (kind: "wa" | "sms") => {
        if (blocked) return toast(blocked);
        const text = reminderText(party, balance);
        try {
            if (kind === "wa") await openWhatsApp(waDigits(party.phone)!, text);
            else await openSms(party.phone!, text);
        } catch {
            toast.error(t("detail.couldNotOpenApp"));
        }
    };

    const confirmDeleteParty = () => setDeleteTarget({ kind: "party" });

    const confirmDeleteEntry = (entry: IExpenseEntry) => setDeleteTarget({ kind: "entry", entry });

    const defaultCategoryId =
        txn === 1
            ? DEBT_TYPE_META[balance < 0 ? "liya_wapis_diya" : "diya"].categoryId
            : txn === -1
                ? DEBT_TYPE_META[balance > 0 ? "diya_wapis_liya" : "liya"].categoryId
                : undefined;

    const closeEntrySheet = () => {
        setTxn(null);
        setEditing(null);
    };

    return (
        <View className="flex-1 bg-page-bg">
            <Stack.Screen
                options={{
                    title: party.name,
                    headerRight: () => (
                        <View className="flex-row items-center gap-5">
                            <Pressable accessibilityRole="button" accessibilityLabel={t("detail.editA11y")} onPress={() => setPartyFormOpen(true)} hitSlop={10}>
                                <SymbolView name={{ ios: "pencil", android: "edit", web: "edit" }} size={20} tintColor={colors["text-secondary"]} />
                            </Pressable>
                            <Pressable accessibilityRole="button" accessibilityLabel={t("detail.deleteA11y")} onPress={confirmDeleteParty} hitSlop={10}>
                                <SymbolView name={{ ios: "trash", android: "delete", web: "delete" }} size={20} tintColor={colors["text-secondary-muted"]} />
                            </Pressable>
                        </View>
                    ),
                }}
            />

            <FlatList
                data={shown}
                keyExtractor={(r) => r.entry.id}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingBottom: 96 }}
                ListHeaderComponent={
                    <>
                        <DataModeBar />
                        <View className="gap-3 px-4 pt-4">
                            <Text className="font-jakarta text-xs text-text-secondary-muted">
                                {partyTypeLabel(party.type)} · {party.phone ?? t("noNumber")}
                            </Text>
                            <PartyBalanceCard balance={balance} gave={gave} got={got} count={rows.length} />
                        </View>

                        {/* Quick Actions */}
                        <View className="mx-4 mt-3 rounded-brand-16 border border-border-clr bg-white p-2.5">
                            <View className="mb-2 flex-row items-center gap-2">
                                <View className="h-7 w-7 items-center justify-center rounded-brand-8 bg-warning-bg">
                                    <SymbolView name={{ ios: "square.grid.2x2.fill", android: "grid_view", web: "grid_view" }} size={14} tintColor={colors.warning} />
                                </View>
                                <Text className="font-jakarta-bold text-xs text-text-dark">{t("detail.actionsTitle")}</Text>
                            </View>
                            <View className="flex-row flex-wrap gap-2">
                                <ActionButton
                                    icon={{ ios: "doc.text", android: "description", web: "description" }}
                                    label={t("detail.report")}
                                    onPress={() => router.push(partyHref(party, "/report"))}
                                />
                                <ActionButton
                                    icon={{ ios: "calendar.badge.plus", android: "event", web: "event" }}
                                    label={t("detail.setReminder")}
                                    sub={party.reminderDate ? formatDateTime(party.reminderDate) : undefined}
                                    onPress={() => setReminderOpen(true)}
                                />
                                <ActionButton
                                    icon={{ ios: "message.fill", android: "chat", web: "chat" }}
                                    label={t("detail.whatsapp")}
                                    disabled={!!blocked}
                                    onPress={() => contact("wa")}
                                />
                                <ActionButton
                                    icon={{ ios: "text.bubble.fill", android: "sms", web: "sms" }}
                                    label={t("detail.sms")}
                                    disabled={!!blocked}
                                    onPress={() => contact("sms")}
                                />
                            </View>
                        </View>

                        {/* Search & Entries list */}
                        <View className="mx-4 mt-3 overflow-hidden rounded-t-brand-16 border-x border-t border-border-clr bg-white">
                            <View className="p-2">
                                <View className="flex-row items-center gap-2">
                                    <View className="flex-1">
                                        <Input
                                            icon={{ ios: "magnifyingglass", android: "search", web: "search" }}
                                            placeholder={t("detail.searchEntries")}
                                            value={q}
                                            onChangeText={setQ}
                                            autoCorrect={false}
                                        />
                                    </View>
                                    <Pressable
                                        accessibilityRole="button"
                                        accessibilityLabel={t("detail.sortA11y")}
                                        onPress={() => setSortOpen(true)}
                                        className="h-12 w-12 items-center justify-center rounded-brand-8 border border-border-clr bg-white active:bg-page-bg">
                                        <SymbolView
                                            name={{ ios: "arrow.up.arrow.down", android: "sort", web: "sort" }}
                                            size={18}
                                            tintColor={colors["text-secondary"]}
                                        />
                                        {sortOrder === "oldest" ? <View className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary" /> : null}
                                    </Pressable>
                                </View>
                            </View>
                            <LedgerHeader count={shown.length} />
                        </View>
                    </>
                }
                ListEmptyComponent={
                    <View className="mx-4 rounded-b-brand-16 border-x border-b border-border-clr bg-white px-3 py-4">
                        <Text className="text-center font-jakarta text-sm leading-5 text-text-secondary-muted">{t("detail.empty")}</Text>
                    </View>
                }
                renderItem={({ item, index }) => (
                    <LedgerRowItem
                        row={item}
                        isLast={index === shown.length - 1}
                        onEdit={setEditing}
                        onDelete={confirmDeleteEntry}
                    />
                )}
            />

            <View className="absolute inset-x-0 bottom-0 flex-row gap-3 border-t border-border-clr bg-white p-3">
                <Pressable
                    accessibilityRole="button"
                    onPress={() => setTxn(1)}
                    className="min-h-12 flex-1 items-center justify-center rounded-full bg-danger active:opacity-80">
                    <Text className="font-jakarta-bold text-xs uppercase text-white">{t("detail.gaveButton")}</Text>
                </Pressable>
                <Pressable
                    accessibilityRole="button"
                    onPress={() => setTxn(-1)}
                    className="min-h-12 flex-1 items-center justify-center rounded-full bg-success active:opacity-80">
                    <Text className="font-jakarta-bold text-xs uppercase text-white">{t("detail.gotButton")}</Text>
                </Pressable>
            </View>

            <DebtEntrySheet
                visible={txn !== null || editing !== null}
                party={party}
                sign={txn ?? 1}
                editing={editing}
                defaultCategoryId={defaultCategoryId}
                onClose={closeEntrySheet}
                onSaved={(v) => (editing ? updateEntry(editing.id, v) : addEntry(v))}
            />
            <PartyFormSheet
                visible={partyFormOpen}
                party={party}
                onClose={() => setPartyFormOpen(false)}
                onSaved={(v) => {
                    updateParty(party.id, v);
                    toast.success(t("list.updated"));
                }}
            />
            <ReminderDateSheet
                visible={reminderOpen}
                name={party.name}
                current={party.reminderDate}
                onClose={() => setReminderOpen(false)}
                onSave={(d) => {
                    updateParty(party.id, { reminderDate: d });
                    toast.success(t("detail.reminderSet", { date: formatDateTime(d) }));
                }}
                onClear={() => {
                    updateParty(party.id, { reminderDate: undefined });
                    toast.success(t("detail.reminderCleared"));
                }}
            />
            <PartyLedgerSortSheet
                visible={sortOpen}
                value={sortOrder}
                onChange={setSortOrder}
                onClose={() => setSortOpen(false)}
            />
            <ConfirmModal
                visible={deleteTarget !== null}
                title={deleteTarget?.kind === "entry" ? t("detail.deleteEntryTitle") : t("list.deleteTitle")}
                message={
                    deleteTarget?.kind === "entry"
                        ? `${debtLabel(deleteTarget.entry.categoryId)} · Rs ${deleteTarget.entry.amount.toLocaleString("en-PK")}`
                        : [
                            partyEntryCounts.debtCount > 0
                                ? t("list.deleteWithDebtEntries", { name: party.name, count: partyEntryCounts.debtCount })
                                : t("list.deleteMessage", { name: party.name }),
                            ...(partyEntryCounts.unlinkCount > 0
                                ? [t("list.unlinkEntries", { count: partyEntryCounts.unlinkCount })]
                                : []),
                        ].join("\n")
                }
                cancelLabel={t("common:actions.no")}
                confirmLabel={t("list.yesDelete")}
                destructive
                onCancel={() => setDeleteTarget(null)}
                onConfirm={() => {
                    if (deleteTarget?.kind === "entry") deleteEntry(deleteTarget.entry.id);
                    else if (deleteTarget?.kind === "party" && deleteParty(party.id, true)) router.replace(PARTY_BASE as never);
                }}
            />
        </View>
    );
}
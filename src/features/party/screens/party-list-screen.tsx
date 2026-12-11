// nativeApp\src\features\party\screens\party-list-screen.tsx

import { Stack, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Pressable, ScrollView, Text, View } from "react-native";

import { ConfirmModal } from "@/components/ui/confirm-modal";
import { Input } from "@/components/ui/form";
import { debtBalances } from "@/features/khata/lib/debt";
import { useKhataStore } from "@/features/khata/store/khata-store";
import {
    type IExpenseEntry,
    type IParty,
    type NewParty,
    PARTY_TYPES,
    type PartyType,
} from "@/features/khata/types/types";
import { BalanceOverview } from "@/features/party/components/balance-overview";
import { DataModeBar } from "@/features/khata/components/data-mode-bar";
import { ExportFlow } from "@/features/khata/components/export-flow-sheet";
import { KhataBackupPanel } from "@/features/khata/components/khata-backup-panel";
import { BulkPartySheet } from "@/features/party/components/bulk-party-sheet";
import { ContactsImportFlow } from "@/features/party/components/contacts-import-flow";
import { PartyGuideSheet } from "@/features/party/components/party-guide-sheet";
import { PartyActionsSheet } from "@/features/party/components/party-actions-sheet";
import { type BalanceFilter, PartyFilterSheet, type SortBy } from "@/features/party/components/party-filter-sheet";
import { PartyFormSheet } from "@/features/party/components/party-form-sheet";
import { PartyRow } from "@/features/party/components/party-row";
import { NO_COUNTS, partyEntryCounts, partyHref, partyRoleLabel } from "@/features/party/lib/party";
import { partyListExporters } from "@/features/party/lib/party-list-export";
import { useActiveBusiness } from "@/features/business/store/business-store";
import { entryDateTime, entrySortKey, localDate } from "@/lib/date-format";
import { cn } from "@/lib/cn";
import { toast } from "@/lib/toast";
import { colors } from "@/theme/tokens";
import { useBusinessData } from "@/features/khata/hooks/use-business-data";

type Row = { party: IParty; balance: number; last?: IExpenseEntry; debtCount: number; unlinkCount: number };
type Tab = "all" | PartyType;

// labels: party:typesPlural.<key>
const TABS: Tab[] = ["all", ...PARTY_TYPES];

export default function PartyListScreen() {
    const { t } = useTranslation(["party", "common"]);
    const router = useRouter();
    const business = useActiveBusiness();
    // const parties = useKhataStore((s) => s.parties);
    // const entries = useKhataStore((s) => s.entries);
    const { parties, entries } = useBusinessData();
    const addParty = useKhataStore((s) => s.addParty);
    const addParties = useKhataStore((s) => s.addParties);
    const updateParty = useKhataStore((s) => s.updateParty);
    const deleteParty = useKhataStore((s) => s.deleteParty);

    const [tab, setTab] = useState<Tab>("all");
    const [q, setQ] = useState("");
    const [hidden, setHidden] = useState(false);
    const [balanceFilter, setBalanceFilter] = useState<BalanceFilter>("all");
    const [sortBy, setSortBy] = useState<SortBy>("recent");
    const [editing, setEditing] = useState<IParty | null>(null);
    const [actionParty, setActionParty] = useState<Row | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Row | null>(null);
    const [formOpen, setFormOpen] = useState(false);
    const [bulkOpen, setBulkOpen] = useState(false);
    const [filterOpen, setFilterOpen] = useState(false);
    const [exportOpen, setExportOpen] = useState(false);
    const [contactsOpen, setContactsOpen] = useState(false);
    const [guideOpen, setGuideOpen] = useState(false);

    // balance + latest entry per party
    const rows = useMemo<Row[]>(() => {
        const balances = debtBalances(entries);
        const last = new Map<string, IExpenseEntry>();
        const counts = partyEntryCounts(entries);
        for (const e of entries) {
            if (!e.partyId) continue;
            const cur = last.get(e.partyId);
            if (!cur || entrySortKey(e) > entrySortKey(cur)) last.set(e.partyId, e);
        }
        return parties.map((party) => ({
            party,
            balance: balances.get(party.id) ?? 0,
            last: last.get(party.id),
            ...(counts.get(party.id) ?? NO_COUNTS),
        }));
    }, [parties, entries]);

    const inTab = useMemo(() => rows.filter((r) => tab === "all" || r.party.type === tab), [rows, tab]);

    const { get, give, getCount, giveCount } = useMemo(() => {
        let get = 0, give = 0, getCount = 0, giveCount = 0;
        inTab.forEach((r) => {
            if (r.balance > 0) { get += r.balance; getCount++; }
            else if (r.balance < 0) { give -= r.balance; giveCount++; }
        });
        return { get, give, getCount, giveCount };
    }, [inTab]);

    const shown = useMemo(() => {
        const k = q.trim().toLowerCase();
        const list = inTab.filter(
            (r) =>
                (!k || `${r.party.name} ${partyRoleLabel(r.party.role)}`.toLowerCase().includes(k) || (r.party.phone ?? "").includes(k)) &&
                (balanceFilter === "all" ||
                    (balanceFilter === "get" && r.balance > 0) ||
                    (balanceFilter === "give" && r.balance < 0) ||
                    (balanceFilter === "settled" && r.balance === 0)),
        );
        const key = (r: Row) => (r.last ? entrySortKey(r.last) : r.party.createdAt);
        return [...list].sort((a, b) =>
            sortBy === "name"
                ? a.party.name.localeCompare(b.party.name)
                : sortBy === "balance"
                    ? Math.abs(b.balance) - Math.abs(a.balance)
                    : key(b).localeCompare(key(a)),
        );
    }, [inTab, q, balanceFilter, sortBy]);

    const filterActive = balanceFilter !== "all" || sortBy !== "recent";

    const closeForm = () => {
        setFormOpen(false);
        setEditing(null);
    };

    const handleSaved = (v: NewParty) => {
        if (editing) {
            updateParty(editing.id, v);
            toast.success(t("list.updated"));
        } else {
            addParty(v);
        }
    };

    const openMenu = (r: Row) => setActionParty(r);

    const editParty = () => {
        if (!actionParty) return;
        setEditing(actionParty.party);
        setActionParty(null);
        setFormOpen(true);
    };

    const requestDelete = () => {
        if (!actionParty) return;
        setDeleteTarget(actionParty);
        setActionParty(null);
    };

    return (
        <View className="flex-1 bg-page-bg">
            <Stack.Screen
                options={{
                    title: t("title"),
                    headerRight: () => (
                        <View className="flex-row items-center gap-4">
                            <Pressable accessibilityRole="button" accessibilityLabel={t("list.exportA11y")} onPress={() => setExportOpen(true)} hitSlop={12}>
                                <SymbolView name={{ ios: "square.and.arrow.up", android: "ios_share", web: "ios_share" }} size={21} tintColor={colors["text-secondary"]} />
                            </Pressable>
                            <Pressable accessibilityRole="button" accessibilityLabel={t("list.contactsA11y")} onPress={() => setContactsOpen(true)} hitSlop={12}>
                                <SymbolView name={{ ios: "person.crop.circle.badge.plus", android: "contacts", web: "contacts" }} size={21} tintColor={colors["text-secondary"]} />
                            </Pressable>
                            <Pressable accessibilityRole="button" accessibilityLabel={t("list.bulkAddA11y")} onPress={() => setBulkOpen(true)} hitSlop={12}>
                                <SymbolView
                                    name={{ ios: "person.3.fill", android: "groups", web: "groups" }}
                                    size={22}
                                    tintColor={colors.primary}
                                />
                            </Pressable>
                        </View>
                    ),
                }}
            />

            <DataModeBar />
            <View className="mx-4 mt-3 rounded-brand-16 border border-border-clr bg-white p-2.5">
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ gap: 8 }}>
                    {TABS.map((key) => (
                        <Pressable
                            key={key}
                            accessibilityRole="tab"
                            accessibilityState={{ selected: tab === key }}
                            onPress={() => setTab(key)}
                            className={cn(
                                "min-h-9 justify-center rounded-full border px-3",
                                tab === key ? "border-primary bg-primary" : "border-border-clr bg-white",
                            )}>
                            <Text className={cn("font-jakarta-semibold text-xs", tab === key ? "text-white" : "text-text-secondary")}>
                                {t(`typesPlural.${key}`)}
                            </Text>
                        </Pressable>
                    ))}
                </ScrollView>

                <View className="mt-2 flex-row items-center gap-2">
                    <View className="flex-1">
                        <Input
                            icon={{ ios: "magnifyingglass", android: "search", web: "search" }}
                            placeholder={t("list.search", { count: shown.length })}
                            value={q}
                            onChangeText={setQ}
                            autoCorrect={false}
                        />
                    </View>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t("list.filtersA11y")}
                        onPress={() => setFilterOpen(true)}
                        className="h-12 w-12 items-center justify-center rounded-brand-8 border border-border-clr bg-white active:bg-page-bg">
                        <SymbolView
                            name={{ ios: "slider.horizontal.3", android: "tune", web: "tune" }}
                            size={18}
                            tintColor={colors["text-secondary"]}
                        />
                        {filterActive ? <View className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary" /> : null}
                    </Pressable>
                </View>
            </View>

            <FlatList
                data={shown}
                keyExtractor={(r) => r.party.id}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingBottom: 96 }}
                ListHeaderComponent={
                    <View>
                        <KhataBackupPanel compact />
                        <BalanceOverview
                            get={get}
                            give={give}
                            getCount={getCount}
                            giveCount={giveCount}
                            hidden={hidden}
                            onToggleHidden={() => setHidden((h) => !h)}
                        />
                        <View className="mx-4 mt-3 flex-row items-center justify-between rounded-t-brand-16 border-x border-t border-b border-border-clr bg-white px-3 py-2.5">
                            <View className="flex-row items-center gap-2">
                                <View className="h-8 w-8 items-center justify-center rounded-brand-8 bg-primary-tint">
                                    <SymbolView name={{ ios: "person.2.fill", android: "groups", web: "groups" }} size={15} tintColor={colors.primary} />
                                </View>
                                <Text className="font-jakarta-bold text-sm text-text-dark">{t("list.sectionTitle")}</Text>
                            </View>
                            <Pressable
                                accessibilityRole="button"
                                onPress={() => setGuideOpen(true)}
                                hitSlop={8}
                                className="ms-auto me-2 min-h-8 flex-row items-center gap-1 rounded-full bg-primary-tint px-3 active:opacity-70">
                                <SymbolView name={{ ios: "questionmark.circle", android: "help", web: "help" }} size={14} tintColor={colors.primary} />
                                <Text className="font-jakarta-semibold text-[11px] text-primary">{t("guide.open")}</Text>
                            </Pressable>
                            <View className="min-w-7 items-center rounded-full bg-page-bg px-2 py-1">
                                <Text className="font-jakarta-semibold text-[10px] text-text-secondary">{shown.length}</Text>
                            </View>
                        </View>
                    </View>
                }
                ListEmptyComponent={
                    <View className="mx-4 rounded-b-brand-16 border-x border-b border-border-clr bg-white px-4 py-6">
                        <Text className="text-center font-jakarta text-sm leading-5 text-text-secondary-muted">
                            {parties.length === 0 ? t("list.empty") : t("list.noMatch")}
                        </Text>
                    </View>
                }
                renderItem={({ item, index }) => (
                    <PartyRow
                        party={item.party}
                        balance={item.balance}
                        lastLabel={item.last ? entryDateTime(item.last) : t("list.noEntries")}
                        hidden={hidden}
                        isLast={index === shown.length - 1}
                        onPress={() => router.push(partyHref(item.party))}
                        onMenu={() => openMenu(item)}
                    />
                )}
            />

            <Pressable
                accessibilityRole="button"
                onPress={() => { setEditing(null); setFormOpen(true); }}
                className="absolute bottom-4 right-4 min-h-12 flex-row items-center gap-2 rounded-full bg-primary px-5 shadow-lg shadow-black/20 active:opacity-80">
                <SymbolView name={{ ios: "plus", android: "add", web: "add" }} size={18} tintColor="#FFFFFF" />
                <Text className="font-jakarta-bold text-sm text-white">{t("list.add")}</Text>
            </Pressable>

            <PartyFormSheet
                visible={formOpen}
                party={editing ?? undefined}
                defaultType={tab === "all" ? "customer" : tab}
                onClose={closeForm}
                onSaved={handleSaved}
            />
            <BulkPartySheet
                visible={bulkOpen}
                existing={parties}
                defaultType={tab === "all" ? "customer" : tab}
                onClose={() => setBulkOpen(false)}
                onImport={addParties}
            />
            <ExportFlow
                visible={exportOpen}
                onClose={() => setExportOpen(false)}
                title={t("listExport.title")}
                baseName={`parties-${localDate()}`}
                count={shown.length}
                emptyMessage={t("listExport.empty")}
                exporters={partyListExporters(() => ({
                    title: t("listExport.docTitle", { name: business.name }),
                    rows: shown, // everything that matches the tab, search and filter
                }))}
            />
            <ContactsImportFlow
                visible={contactsOpen}
                defaultType={tab === "all" ? "customer" : tab}
                onClose={() => setContactsOpen(false)}
            />
            <PartyGuideSheet visible={guideOpen} onClose={() => setGuideOpen(false)} />
            <PartyFilterSheet
                visible={filterOpen}
                balanceFilter={balanceFilter}
                sortBy={sortBy}
                onBalanceChange={setBalanceFilter}
                onSortChange={setSortBy}
                onReset={() => { setBalanceFilter("all"); setSortBy("recent"); }}
                onClose={() => setFilterOpen(false)}
            />
            <PartyActionsSheet
                visible={actionParty !== null}
                partyName={actionParty?.party.name ?? ""}
                onEdit={editParty}
                onDelete={requestDelete}
                onClose={() => setActionParty(null)}
            />
            <ConfirmModal
                visible={deleteTarget !== null}
                title={t("list.deleteTitle")}
                message={deleteTarget
                    ? [
                        deleteTarget.debtCount > 0
                            ? t("list.deleteWithDebtEntries", { name: deleteTarget.party.name, count: deleteTarget.debtCount })
                            : t("list.deleteMessage", { name: deleteTarget.party.name }),
                        ...(deleteTarget.unlinkCount > 0
                            ? [t("list.unlinkEntries", { count: deleteTarget.unlinkCount })]
                            : []),
                    ].join("\n")
                    : ""}
                cancelLabel={t("common:actions.no")}
                confirmLabel={t("list.yesDelete")}
                destructive
                onClose={() => setDeleteTarget(null)}
                onConfirm={() => {
                    if (deleteTarget) deleteParty(deleteTarget.party.id, true);
                }}
            />
        </View>
    );
}
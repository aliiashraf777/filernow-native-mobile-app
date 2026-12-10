// nativeApp\src\features\khata\screens\daily-khata-screen.tsx

import { Stack, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";
import { useMemo, useState } from "react";
import { Alert, FlatList, Pressable, Text, View } from "react-native";
import { UsersRound, X } from "lucide-react-native";

import { Icon } from "@/components/ui/icon";
import { useActiveBusiness } from "@/features/business/store/business-store";
import { AddEntrySheet } from "@/features/khata/components/add-entry-sheet";
import { CardsManager } from "@/features/khata/components/cards-manager";
import { CategoryManagerSheet } from "@/features/khata/components/category-manager-sheet";
import { DailyCharts } from "@/features/khata/components/daily-charts";
import { DataModeBar } from "@/features/khata/components/data-mode-bar";
import { DetailedEntrySheet } from "@/features/khata/components/detailed-entry-sheet";
import { ExportFlow } from "@/features/khata/components/export-flow";
import { KhataBackupPanel } from "@/features/khata/components/khata-backup-panel";
import { PaginationBar } from "@/features/khata/components/pagination-bar";
import { SortButton } from "@/features/khata/components/sort-button";
import { StatCard, type StatCtaVariant } from "@/features/khata/components/stat-card";
import { StatsToggleBar } from "@/features/khata/components/stats-toggle-bar";
import { TransactionListHeader } from "@/features/khata/components/transaction-list-header";
import { TransactionRow } from "@/features/khata/components/transaction-row";
import { TransactionSortSheet } from "@/features/khata/components/transaction-sort-sheet";
import { useBusinessData } from "@/features/khata/hooks/use-business-data";
import { PAGE_SIZE, usePagedList } from "@/features/khata/hooks/use-paged-list";
import { TRANSACTION_COMPARATORS, type TransactionSortKey } from "@/features/khata/lib/transaction-sort";
import { useDailyStats } from "@/features/khata/hooks/use-daily-stats";
import { pkr, settledByDaily } from "@/features/khata/lib/debt";
import { type TransactionsExport, transactionExporters } from "@/features/khata/lib/export-transactions-data";
import { useKhataStore } from "@/features/khata/store/khata-store";
import type { FilterTab, IExpenseEntry } from "@/features/khata/types/types";
import { PartyPickerSheet } from "@/features/party/components/party-picker-sheet";
import { cn } from "@/lib/cn";
import { localDate } from "@/lib/date-format";
import { afterSheetClose } from "@/lib/sheet-swap";
import { toast } from "@/lib/toast";
import { colors } from "@/theme/tokens";

/** Add button on the stat cards: "pencil" | "button" | "none". The sticky "+ Add Entry" works either way. */
const STAT_CTA: StatCtaVariant = "pencil";

const TABS: FilterTab[] = ["all", "income", "expense", "debt"];

export default function DailyKhataScreen() {
    const { t } = useTranslation(["khata", "common"]);
    const router = useRouter();
    const business = useActiveBusiness();
    const { entries, parties, cards, categories } = useBusinessData();
    const settled = settledByDaily(entries);
    // const categories = useKhataStore((s) => s.categories);
    const deleteEntry = useKhataStore((s) => s.deleteEntry);
    const stats = useDailyStats();

    const [filter, setFilter] = useState<FilterTab>("all");
    const [q, setQ] = useState("");
    const [sortKey, setSortKey] = useState<TransactionSortKey>("date_desc");
    const [sortOpen, setSortOpen] = useState(false);
    const [exportOpen, setExportOpen] = useState(false);
    const [addOpen, setAddOpen] = useState(false);
    const [entryKind, setEntryKind] = useState<"income" | "expense" | null>(null);
    const [editing, setEditing] = useState<IExpenseEntry | null>(null);
    const [categoriesOpen, setCategoriesOpen] = useState(false);
    const [showStats, setShowStats] = useState(false); // charts are hidden until the user asks
    const [partyFilter, setPartyFilter] = useState<string | null>(null);
    const [partyPickerOpen, setPartyPickerOpen] = useState(false);

    const categoryLabel = useMemo(() => new Map(categories.map((c) => [c.id, c.label])), [categories]);
    const labelOf = (id: string) => categoryLabel.get(id) ?? t("daily.list.uncategorized");

    const partyName = useMemo(() => new Map(parties.map((p) => [p.id, p.name])), [parties]);
    // a filter on a party that was deleted (or belongs to the other mode) falls back to everyone
    const activePartyFilter = partyFilter && partyName.has(partyFilter) ? partyFilter : null;
    const partyEntries = useMemo(
        () => (activePartyFilter ? entries.filter((e) => e.partyId === activePartyFilter) : entries),
        [entries, activePartyFilter],
    );

    const counts = useMemo<Record<FilterTab, number>>(
        () => ({
            all: partyEntries.length,
            income: partyEntries.filter((e) => e.kind === "income").length,
            expense: partyEntries.filter((e) => e.kind === "expense").length,
            debt: partyEntries.filter((e) => e.kind === "debt").length,
        }),
        [partyEntries],
    );

    const shown = useMemo(() => {
        const k = q.trim().toLowerCase();
        return partyEntries
            .filter(
                (e) =>
                    (filter === "all" || e.kind === filter) &&
                    (!k ||
                        `${e.subject} ${categoryLabel.get(e.categoryId) ?? ""} ${e.description ?? ""} ${(e.partyId && partyName.get(e.partyId)) || ""}`
                            .toLowerCase()
                            .includes(k)),
            )
            .sort(TRANSACTION_COMPARATORS[sortKey]);
    }, [partyEntries, filter, q, sortKey, categoryLabel, partyName]);

    const { page: safePage, setPage, pageRows } = usePagedList(shown, PAGE_SIZE, `${filter}|${q}|${sortKey}|${activePartyFilter ?? ""}`);

    const confirmDelete = (entry: IExpenseEntry) =>
        Alert.alert(
            t("deleteEntry.title"),
            [
                `${entry.subject} · ${pkr(entry.amount)}`,
                ...(entries.some((e) => e.source?.type === "daily" && e.source.id === entry.id) ? [t("deleteEntry.withSettlement")] : []),
            ].join("\n"),
            [
            { text: t("common:actions.cancel"), style: "cancel" },
            { text: t("deleteEntry.confirm"), style: "destructive", onPress: () => deleteEntry(entry.id) },
            ],
        );

    // ids match both the stat cards and the "Add Entry" picker: income | expense | debt
    const onCta = (id: string) => {
        if (id === "income") setEntryKind("income");
        else if (id === "expense") setEntryKind("expense");
        else if (id === "debt") {
            toast(t("daily.debtHint"));
            router.push("/khata/party");
        }
    };

    const buildExportInput = (): TransactionsExport => ({
        title: t("daily.export.docTitle", { name: business.name }),
        entries: shown, // everything that matches the filter, not just the current page
        categoryLabel: labelOf,
        partyName: (id) => parties.find((p) => p.id === id)?.name ?? "",
        cardLabel: (id) => cards.find((c) => c.id === id)?.label ?? "Cash",
        settled,
    });

    const sheetKind: "income" | "expense" = editing ? (editing.kind === "income" ? "income" : "expense") : (entryKind ?? "expense");
    const closeEntrySheet = () => {
        setEntryKind(null);
        setEditing(null);
    };

    return (
        <View className="flex-1 bg-page-bg">
            <Stack.Screen
                options={{
                    title: t("sections.daily.title"),
                    headerRight: () => (
                        <View className="flex-row items-center gap-3">
                            <Pressable accessibilityRole="button" accessibilityLabel={t("daily.a11y.export")} onPress={() => setExportOpen(true)} hitSlop={12}>
                                <SymbolView name={{ ios: "square.and.arrow.up", android: "ios_share", web: "ios_share" }} size={21} tintColor={colors["text-secondary"]} />
                            </Pressable>
                            <Pressable accessibilityRole="button" accessibilityLabel={t("daily.a11y.categories")} onPress={() => setCategoriesOpen(true)} hitSlop={12}>
                                <SymbolView name={{ ios: "tag", android: "sell", web: "sell" }} size={22} tintColor={colors.primary} />
                            </Pressable>
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={t("addEntry.label")}
                                onPress={() => setAddOpen(true)}
                                className="h-9 flex-row items-center gap-1 rounded-brand-12 bg-primary px-2.5 active:opacity-80">
                                <SymbolView name={{ ios: "plus", android: "add", web: "add" }} size={19} tintColor={colors.surface} />
                                <Text numberOfLines={1} className="font-jakarta-bold text-[11px] text-white">
                                    {t("addEntry.label")}
                                </Text>
                            </Pressable>
                        </View>
                    ),
                }}
            />

            <FlatList
                data={pageRows}
                keyExtractor={(e) => e.id}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingBottom: 16 }}
                ListHeaderComponent={
                    <View>
                        <DataModeBar />
                        <KhataBackupPanel compact />

                        <View className="flex-row flex-wrap gap-3 px-4 pt-4">
                            {stats.map((item) => (
                                <StatCard
                                    key={item.id}
                                    item={item}
                                    active={item.filter !== "all" && filter === item.filter}
                                    onPress={() => setFilter(item.filter)}
                                    ctaVariant={STAT_CTA}
                                    ctaLabel={item.ctaLabel}
                                    onCtaPress={item.ctaLabel ? () => onCta(item.id) : undefined}
                                />
                            ))}
                        </View>

                        <CardsManager />

                        <StatsToggleBar open={showStats} onToggle={() => setShowStats((v) => !v)} />
                        {showStats ? <DailyCharts /> : null}

                        <TransactionListHeader
                            title={t("daily.list.title")}
                            total={shown.length}
                            filters={TABS.map((tab) => ({
                                value: tab,
                                label: tab === "all" ? t("daily.tabs.all") : t(`kind.${tab}`),
                                count: counts[tab],
                            }))}
                            activeFilter={filter}
                            onFilterChange={setFilter}
                            query={q}
                            onQueryChange={setQ}
                            searchPlaceholder={t("daily.list.search")}
                            action={
                                <View className="flex-row items-center gap-2">
                                    <Pressable
                                        accessibilityRole="button"
                                        accessibilityLabel={t("daily.a11y.partyFilter")}
                                        onPress={() => setPartyPickerOpen(true)}
                                        className={cn(
                                            "h-9 w-9 items-center justify-center rounded-brand-8 border active:bg-page-bg",
                                            activePartyFilter ? "border-primary/25 bg-primary-tint" : "border-border-clr bg-white",
                                        )}>
                                        <Icon icon={UsersRound} size={17} color={activePartyFilter ? "primary" : "text-secondary"} />
                                    </Pressable>
                                    <SortButton active={sortKey !== "date_desc"} onPress={() => setSortOpen(true)} label={t("daily.a11y.sort")} />
                                </View>
                            }
                            footer={
                                activePartyFilter ? (
                                    <Pressable
                                        accessibilityRole="button"
                                        accessibilityLabel={t("daily.list.clearParty")}
                                        onPress={() => setPartyFilter(null)}
                                        className="mt-2 flex-row items-center gap-1.5 self-start rounded-full bg-primary-tint px-3 py-1.5 active:opacity-80">
                                        <Icon icon={UsersRound} size={13} color="primary" />
                                        <Text numberOfLines={1} className="max-w-[220px] font-jakarta-semibold text-xs text-primary">
                                            {t("daily.list.partyFilter", { name: partyName.get(activePartyFilter) })}
                                        </Text>
                                        <Icon icon={X} size={13} color="primary" strokeWidth={2.5} />
                                    </Pressable>
                                ) : null
                            }
                        />
                    </View>
                }
                ListEmptyComponent={
                    <View className="mx-4 rounded-b-brand-16 border-x border-b border-t border-border-clr bg-white px-4 py-8">
                        <Text className="text-center font-jakarta text-sm leading-5 text-text-secondary-muted">
                            {entries.length === 0 ? t("daily.list.empty") : t("daily.list.noMatch")}
                        </Text>
                    </View>
                }
                renderItem={({ item }) => (
                    <TransactionRow
                        entry={item}
                        categoryLabel={labelOf(item.categoryId)}
                        onDelete={item.remote ? undefined : confirmDelete}
                        onEdit={item.kind === "debt" || item.remote ? undefined : setEditing}
                        inSection
                        partyName={item.partyId ? partyName.get(item.partyId) : undefined}
                        settled={settled.get(item.id)}
                    />
                )}
                ListFooterComponent={
                    <View className="mx-4 min-h-3 rounded-b-brand-16 border-x border-b border-border-clr bg-white">
                        {shown.length > 0 ? (
                            <PaginationBar page={safePage} pageSize={PAGE_SIZE} total={shown.length} onChange={setPage} />
                        ) : null}
                    </View>
                }
            />

            <PartyPickerSheet
                visible={partyPickerOpen}
                title={t("daily.list.partyFilterTitle")}
                subtitle={t("daily.list.partyFilterSubtitle")}
                allowNone
                noneLabel={t("daily.list.allParties")}
                selectedId={activePartyFilter ?? undefined}
                onSelect={(party) => {
                    setPartyFilter(party?.id ?? null);
                    setPartyPickerOpen(false);
                }}
                onClose={() => setPartyPickerOpen(false)}
            />

            <TransactionSortSheet visible={sortOpen} value={sortKey} onChange={setSortKey} onClose={() => setSortOpen(false)} />

            <ExportFlow
                visible={exportOpen}
                onClose={() => setExportOpen(false)}
                title={t("daily.export.title")}
                baseName={`daily-khata-${localDate()}`}
                count={shown.length}
                emptyMessage={t("daily.export.noEntries")}
                exporters={transactionExporters(buildExportInput)}
            />

            <AddEntrySheet
                visible={addOpen}
                onSelect={(kind) => {
                    setAddOpen(false);
                    afterSheetClose(() => onCta(kind));
                }}
                onClose={() => setAddOpen(false)}
            />
            <DetailedEntrySheet visible={entryKind !== null || editing !== null} kind={sheetKind} editing={editing} onClose={closeEntrySheet} />
            <CategoryManagerSheet visible={categoriesOpen} onClose={() => setCategoriesOpen(false)} />
        </View>
    );
}
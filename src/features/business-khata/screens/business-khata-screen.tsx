// nativeApp\src\features\business-khata\screens\business-khata-screen.tsx

import { Stack } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { useActiveBusiness } from "@/features/business/store/business-store";
import { BookRowItem } from "@/features/business-khata/components/book-row-item";
import { BusinessKhataGuideSheet } from "@/features/business-khata/components/business-khata-guide-sheet";
import { PhoneOnlyNote } from "@/features/business-khata/components/phone-only-note";
import { useBusinessKhataData } from "@/features/business-khata/hooks/use-business-khata-data";
import { bookExporters } from "@/features/business-khata/lib/book-export";
import { BOOK_TABS, type BookLabels, type BookTab, bookRows, searchRows } from "@/features/business-khata/lib/book-rows";
import { DataModeBar } from "@/features/khata/components/data-mode-bar";
import { ExportFlow } from "@/features/khata/components/export-flow-sheet";
import { KhataBackupPanel } from "@/features/khata/components/khata-backup-panel";
import { PagedList } from "@/features/khata/components/paged-list";
import { TransactionListHeader } from "@/features/khata/components/transaction-list-header";
import { useBusinessData } from "@/features/khata/hooks/use-business-data";
import { formatDateTime, localDate } from "@/lib/date-format";
import { colors } from "@/theme/tokens";

/**
 * Business Khata (4B1-3): Stockbook, Billbook and Cashbook tabs over the same business. Each tab is a paged, searchable
 * list with the backup panel, the phone only note and export. Adding and editing arrive with each book (4B2 to 4B4).
 */
export default function BusinessKhataScreen() {
    const { t } = useTranslation("businessKhata");
    const business = useActiveBusiness();
    const data = useBusinessKhataData();
    const { parties } = useBusinessData();

    const [tab, setTab] = useState<BookTab>("stockbook");
    const [q, setQ] = useState("");
    const [exportOpen, setExportOpen] = useState(false);
    const [guideOpen, setGuideOpen] = useState(false);

    const partyName = new Map(parties.map((p) => [p.id, p.name]));
    const labels: BookLabels = {
        partyName: (id) => (id ? partyName.get(id) : undefined),
        walkIn: t("walkIn"),
        uncategorized: t("uncategorized"),
        kind: { sale: t("kind.sale"), purchase: t("kind.purchase") },
        method: { cash: t("method.cash"), bank: t("method.bank"), jazzcash: t("method.jazzcash"), easypaisa: t("method.easypaisa") },
        formatDate: formatDateTime,
    };
    const rows = bookRows(tab, data, labels);
    const shown = searchRows(rows, q.trim().toLowerCase());

    const changeTab = (next: BookTab) => {
        setTab(next);
        setQ(""); // a search typed for stock rarely means anything for cash
    };

    return (
        <View className="flex-1 bg-page-bg">
            <Stack.Screen
                options={{
                    title: t("title"),
                    headerRight: () => (
                        <View className="flex-row items-center gap-3">
                            <Pressable accessibilityRole="button" accessibilityLabel={t("a11y.guide")} onPress={() => setGuideOpen(true)} hitSlop={12}>
                                <SymbolView name={{ ios: "questionmark.circle", android: "help", web: "help" }} size={21} tintColor={colors.primary} />
                            </Pressable>
                            <Pressable accessibilityRole="button" accessibilityLabel={t("a11y.export")} onPress={() => setExportOpen(true)} hitSlop={12}>
                                <SymbolView name={{ ios: "square.and.arrow.up", android: "ios_share", web: "ios_share" }} size={21} tintColor={colors["text-secondary"]} />
                            </Pressable>
                        </View>
                    ),
                }}
            />

            <PagedList
                rows={shown}
                resetKey={`${tab}|${q}`}
                keyOf={(r) => r.id}
                header={
                    <View>
                        <DataModeBar />
                        <KhataBackupPanel compact />
                        <PhoneOnlyNote />
                        <SegmentedTabs options={BOOK_TABS.map((value) => ({ value, label: t(`tabs.${value}`) }))} value={tab} onChange={changeTab} />
                        <TransactionListHeader
                            title={t(`list.title.${tab}`)}
                            total={shown.length}
                            query={q}
                            onQueryChange={setQ}
                            searchPlaceholder={t(`list.search.${tab}`)}
                        />
                    </View>
                }
                emptyText={rows.length === 0 ? t(`list.empty.${tab}`) : t("list.noMatch")}
                renderRow={(row) => <BookRowItem row={row} />}
            />

            <ExportFlow
                visible={exportOpen}
                onClose={() => setExportOpen(false)}
                title={t(`export.title.${tab}`)}
                baseName={`business-${tab}-${localDate()}`}
                count={shown.length}
                emptyMessage={t("export.empty")}
                exporters={bookExporters(() => ({ title: t("export.docTitle", { book: t(`tabs.${tab}`), name: business.name }), rows: shown }))}
            />
            <BusinessKhataGuideSheet visible={guideOpen} onClose={() => setGuideOpen(false)} />
        </View>
    );
}

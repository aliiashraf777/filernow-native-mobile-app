// nativeApp\src\features\party\screens\party-report-screen.tsx

import { Stack, useLocalSearchParams } from "expo-router";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { Check } from "lucide-react-native";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, FlatList, Pressable, Text, View } from "react-native";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { DateTimeField } from "@/components/ui/date-time-field";
import { Input } from "@/components/ui/form";
import { PlaceholderScreen } from "@/components/ui/placeholder-screen";
import { DataModeBar } from "@/features/khata/components/data-mode-bar";
import { buildLedger, debtLabel } from "@/features/khata/lib/debt";
import { LedgerHeader, LedgerRowItem } from "@/features/party/components/ledger";
import { PartyBalanceCard } from "@/features/party/components/party-balance-card";
import { type ExportInput, exportCsv, exportPdf, exportXlsx } from "@/features/party/lib/party-export";
import { cn } from "@/lib/cn";
import { toast } from "@/lib/toast";
import { colors } from "@/theme/tokens";
import { useBusinessData } from "@/features/khata/hooks/use-business-data";

type Side = "all" | "gave" | "got";
type ExportKind = "pdf" | "xlsx" | "csv";
type IconName = SymbolViewProps["name"];

// labels: party:report.all, party:ledger.gave / got
const SIDES: Side[] = ["all", "gave", "got"];
const EXPORTS: { key: ExportKind; label: string; icon: IconName }[] = [
    { key: "pdf", label: "PDF", icon: { ios: "doc.richtext", android: "picture_as_pdf", web: "picture_as_pdf" } },
    { key: "xlsx", label: "Excel", icon: { ios: "tablecells", android: "table_view", web: "table_view" } },
    { key: "csv", label: "CSV", icon: { ios: "doc.text", android: "description", web: "description" } },
];

export default function PartyReportScreen() {
    const { t } = useTranslation("party");
    const sideLabel = (side: Side) => (side === "all" ? t("report.all") : t(`ledger.${side}`));
    const { slug } = useLocalSearchParams<{ slug: string }>();
    // const party = useKhataStore((s) => s.parties.find((p) => p.slug === slug || p.id === slug));
    // const entries = useKhataStore((s) => s.entries);
    const { parties, entries } = useBusinessData();
    const party = parties.find((p) => p.slug === slug || p.id === slug);

    const [q, setQ] = useState("");
    const [side, setSide] = useState<Side>("all");
    const [sideOpen, setSideOpen] = useState(false);
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [busy, setBusy] = useState<ExportKind | null>(null);

    const all = useMemo(() => buildLedger(entries, party?.id ?? ""), [entries, party?.id]);
    const rows = useMemo(() => {
        const k = q.trim().toLowerCase();
        return all.filter((r) => {
            const d = r.entry.date.slice(0, 10);
            return (
                (side === "all" || (side === "gave" ? r.sign > 0 : r.sign < 0)) &&
                (!from || d >= from) &&
                (!to || d <= to) &&
                (!k || `${debtLabel(r.entry.categoryId)} ${r.entry.description ?? ""}`.toLowerCase().includes(k))
            );
        });
    }, [all, side, from, to, q]);

    if (!party) return <PlaceholderScreen title={t("notFound")} headerTitle={t("report.headerTitle")} />;

    const gave = rows.filter((r) => r.sign > 0).reduce((s, r) => s + r.entry.amount, 0);
    const got = rows.filter((r) => r.sign < 0).reduce((s, r) => s + r.entry.amount, 0);
    const net = all.length ? all[all.length - 1].balance : 0;
    const filtered = Boolean(q || from || to || side !== "all");

    const run = async (kind: ExportKind) => {
        if (!rows.length) return toast(t("report.noEntries"));
        setBusy(kind);
        try {
            const input: ExportInput = { party, rows, net, range: { from, to } };
            const base = `${party.slug}-khata`;
            if (kind === "pdf") await exportPdf(input, `${base}.pdf`);
            else if (kind === "xlsx") await exportXlsx(input, `${base}.xlsx`);
            else await exportCsv(input, `${base}.csv`);
        } catch (e) {
            console.warn("export failed", e);
            toast.error(t("report.exportFailed"));
        } finally {
            setBusy(null);
        }
    };

    return (
        <View className="flex-1 bg-page-bg">
            <Stack.Screen options={{ title: t("report.title", { name: party.name }) }} />

            <FlatList
                data={[...rows].reverse()}
                keyExtractor={(r) => r.entry.id}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingBottom: 24 }}
                ListHeaderComponent={
                    <>
                        <DataModeBar />
                        <View className="gap-3 p-4">
                            <View className="rounded-brand-12 border border-border-clr bg-white p-2.5">
                                <View className="flex-row gap-2">
                                    <View className="min-w-0 flex-1">
                                        <Text className="mb-1.5 font-jakarta-semibold text-xs text-text-dark">{t("report.search")}</Text>
                                        <Input
                                            icon={{ ios: "magnifyingglass", android: "search", web: "search" }}
                                            placeholder={t("report.searchPlaceholder")}
                                            value={q}
                                            onChangeText={setQ}
                                            autoCorrect={false}
                                        />
                                    </View>
                                    <View className="w-[42%]">
                                        <Text className="mb-1.5 font-jakarta-semibold text-xs text-text-dark">{t("report.which")}</Text>
                                        <Pressable
                                            accessibilityRole="button"
                                            accessibilityLabel={t("report.which")}
                                            onPress={() => setSideOpen(true)}
                                            className="h-12 flex-row items-center gap-2 rounded-brand-8 border border-border-clr bg-page-bg px-2.5">
                                            <SymbolView
                                                name={{ ios: "slider.horizontal.3", android: "tune", web: "tune" }}
                                                size={15}
                                                tintColor={colors["text-secondary-muted"]}
                                            />
                                            <Text numberOfLines={1} className="min-w-0 flex-1 font-jakarta text-xs text-text-dark">{sideLabel(side)}</Text>
                                            <SymbolView
                                                name={{ ios: "chevron.down", android: "arrow_drop_down", web: "arrow_drop_down" }}
                                                size={14}
                                                tintColor={colors["text-secondary-muted"]}
                                            />
                                        </Pressable>
                                    </View>
                                </View>

                                <View className="mt-2 flex-row gap-2">
                                    <View className="flex-1">
                                        <Text className="mb-1.5 font-jakarta-semibold text-xs text-text-dark">{t("report.from")}</Text>
                                        <DateTimeField mode="date" value={from} onChange={setFrom} placeholder={t("report.fromPlaceholder")} />
                                    </View>
                                    <View className="flex-1">
                                        <Text className="mb-1.5 font-jakarta-semibold text-xs text-text-dark">{t("report.to")}</Text>
                                        <DateTimeField mode="date" value={to} min={from || undefined} onChange={setTo} placeholder={t("report.toPlaceholder")} />
                                    </View>
                                </View>

                                {filtered ? (
                                    <Pressable
                                        accessibilityRole="button"
                                        onPress={() => {
                                            setQ("");
                                            setSide("all");
                                            setFrom("");
                                            setTo("");
                                        }}
                                        className="mt-1 min-h-8 self-start justify-center">
                                        <Text className="font-jakarta-semibold text-xs text-primary">{t("report.reset")}</Text>
                                    </Pressable>
                                ) : null}
                            </View>

                            <PartyBalanceCard balance={net} gave={gave} got={got} count={rows.length} />

                            <View className="rounded-brand-12 border border-border-clr bg-white p-2.5">
                                <View className="mb-2 flex-row items-center gap-2">
                                    <View className="h-7 w-7 items-center justify-center rounded-brand-8 bg-primary-tint">
                                        <SymbolView name={{ ios: "square.and.arrow.up", android: "share", web: "share" }} size={14} tintColor={colors.primary} />
                                    </View>
                                    <Text className="flex-1 font-jakarta-semibold text-[11px] leading-4 text-text-secondary">{t("report.share")}</Text>
                                </View>
                                <View className="flex-row gap-2">
                                    {EXPORTS.map((x) => (
                                        <Pressable
                                            key={x.key}
                                            accessibilityRole="button"
                                            disabled={busy !== null}
                                            onPress={() => run(x.key)}
                                            className="min-h-10 flex-1 flex-row items-center justify-center gap-1.5 rounded-brand-8 border border-primary/20 bg-primary-tint active:opacity-80"
                                            style={{ opacity: busy && busy !== x.key ? 0.4 : 1 }}>
                                            {busy === x.key ? (
                                                <ActivityIndicator size="small" color={colors.primary} />
                                            ) : (
                                                <SymbolView name={x.icon} size={14} tintColor={colors.primary} />
                                            )}
                                            <Text className="font-jakarta-semibold text-xs text-primary">{x.label}</Text>
                                        </Pressable>
                                    ))}
                                </View>
                            </View>
                        </View>
                        <View className="mx-4 mt-3 overflow-hidden rounded-t-brand-16 border-x border-t border-border-clr bg-white">
                            <LedgerHeader count={rows.length} />
                        </View>
                    </>
                }
                ListEmptyComponent={
                    <View className="mx-4 rounded-b-brand-16 border-x border-b border-border-clr bg-white px-3 py-4">
                        <Text className="text-center font-jakarta text-sm leading-5 text-text-secondary-muted">{t("report.empty")}</Text>
                    </View>
                }
                renderItem={({ item, index }) => <LedgerRowItem row={item} isLast={index === rows.length - 1} />}
            />
            <BottomSheet visible={sideOpen} onClose={() => setSideOpen(false)} title={t("report.which")}>
                <View className="gap-2">
                    {SIDES.map((s) => {
                        const selected = side === s;
                        return (
                            <Pressable
                                key={s}
                                accessibilityRole="radio"
                                accessibilityState={{ checked: selected }}
                                onPress={() => {
                                    setSide(s);
                                    setSideOpen(false);
                                }}
                                className={cn(
                                    "min-h-12 flex-row items-center justify-between rounded-brand-12 border px-3",
                                    selected ? "border-primary/25 bg-primary-tint" : "border-border-clr bg-white",
                                )}>
                                <Text className={cn("font-jakarta-semibold text-sm", selected ? "text-primary" : "text-text-dark")}>
                                    {sideLabel(s)}
                                </Text>
                                {selected ? (
                                    <View className="h-6 w-6 items-center justify-center rounded-full bg-primary">
                                        <Check size={14} color="white" strokeWidth={3} />
                                    </View>
                                ) : <View className="h-5 w-5 rounded-full border border-border-strong" />}
                            </Pressable>
                        );
                    })}
                </View>
            </BottomSheet>
        </View>
    );
}
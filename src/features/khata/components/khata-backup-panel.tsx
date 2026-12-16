// nativeApp\src\features\khata\components\khata-backup-panel.tsx

import { File } from "expo-file-system";
import { ChevronRight, CircleHelp, ShieldCheck } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { suspendLockWhile } from "@/features/app-lock/lib/lock-suspension";
import { useBusinessStore } from "@/features/business/store/business-store";
import { isEmptyBusinessKhata } from "@/features/business-khata/lib/business-khata-backup";
import { useBusinessKhataStore } from "@/features/business-khata/store/business-khata-store";
import { BackupDeliverSheet } from "@/features/khata/components/backup-deliver-sheet";
import { BackupGuideSheet } from "@/features/khata/components/backup-guide-sheet";
import { composeBusinessData } from "@/features/khata/hooks/use-business-data";
import { categoryKeyOf } from "@/features/khata/lib/category-key";
import { type DeliverMode, MIME, deliverFile, savedFolderUri } from "@/features/khata/lib/export-file";
import { buildBackup, parseBackup } from "@/features/khata/lib/khata-backup";
import { EMPTY_DEMO_DATA, EMPTY_LOCAL, EMPTY_REMOTE, useKhataStore } from "@/features/khata/store/khata-store";
import { localDate } from "@/lib/date-format";
import { afterSheetClose } from "@/lib/sheet-swap";
import { toast } from "@/lib/toast";

/**
 * Offers a portable backup of the live Khata snapshot, including server and phone records.
 * `compact` is the one-row version for the Daily, Udhaar and Party screens; the Khata home shows the full card.
 */
export function KhataBackupPanel({ compact = false }: { compact?: boolean }) {
    const { t } = useTranslation("khata", { keyPrefix: "backup" });
    const businessId = useBusinessStore((s) => s.activeId);
    const dataMode = useKhataStore((s) => s.dataMode[businessId] ?? "blank");
    const local = useKhataStore((s) => s.data[businessId] ?? EMPTY_LOCAL);
    const remote = useKhataStore((s) => s.remote[businessId] ?? EMPTY_REMOTE);
    const categories = useKhataStore((s) => s.categories);
    const restoreLocalData = useKhataStore((s) => s.restoreLocalData);
    // live Business Khata only: demo data never goes into a backup (S5)
    const businessKhata = useBusinessKhataStore((s) => s.data[businessId]);
    const restoreBusinessKhata = useBusinessKhataStore((s) => s.restoreBusinessKhata);
    const [guideOpen, setGuideOpen] = useState(false);
    const [deliverOpen, setDeliverOpen] = useState(false);
    const liveData = composeBusinessData("blank", EMPTY_DEMO_DATA, local, remote, categories);

    // step 1: anything to back up? then ask Save to device or Share (step 2)
    const backUp = () => {
        if (
            liveData.entries.length +
                liveData.parties.length +
                liveData.cards.length +
                local.categories.length +
                remote.categories.length ===
                0 &&
            (!businessKhata || isEmptyBusinessKhata(businessKhata))
        ) {
            return toast(t("nothing"));
        }
        setDeliverOpen(true);
    };

    const pickDelivery = (mode: DeliverMode) => {
        setDeliverOpen(false);
        afterSheetClose(() => void writeBackup(mode));
    };

    const writeBackup = async (mode: DeliverMode) => {
        const backupCategories = [...liveData.categories];
        for (const pending of local.pendingEntries ?? []) {
            if (
                backupCategories.some(
                    (category) =>
                        categoryKeyOf(category.kind, category.label) ===
                        categoryKeyOf(pending.entry.kind, pending.categoryName),
                )
            ) {
                continue;
            }
            backupCategories.push({
                id: pending.entry.categoryId,
                label: pending.categoryName,
                kind: pending.entry.kind,
                color: pending.categoryColor,
            });
        }
        try {
            const result = await deliverFile(
                {
                    name: `khata-backup-${localDate()}.json`,
                    mime: MIME.json,
                    data: JSON.stringify(
                        buildBackup({
                            entries: liveData.entries,
                            categories: backupCategories,
                            cards: liveData.cards,
                            parties: liveData.parties,
                            entryPartyLinks: local.entryPartyLinks ?? {},
                            pendingEntries: (local.pendingEntries ?? []).map((pending) => ({
                                clientRequestId: pending.clientRequestId,
                                entryId: pending.entry.id,
                                categoryName: pending.categoryName,
                                categoryColor: pending.categoryColor,
                                serverId: pending.serverId,
                            })),
                            businessKhata,
                        }),
                    ),
                },
                mode,
            );
            if (result === "saved") toast.success(t("saved"));
        } catch (e) {
            console.warn("backup failed", e);
            toast.error(t("failed"));
        }
    };

    const restore = async () => {
        try {
            // opens in the Save to device folder when there is one; the picker backgrounds the app, so pause the PIN auto-lock
            const initialUri = (await savedFolderUri()) ?? undefined;
            const res = await suspendLockWhile(() => File.pickFileAsync({ initialUri, mimeTypes: "*/*" }));
            if (res.canceled) return;
            const parsed = parseBackup(await res.result.text());
            if (!parsed) return toast.error(t("invalid"));
            const added = restoreLocalData(parsed);
            const business = parsed.businessKhata ? restoreBusinessKhata(businessId, parsed.businessKhata) : null;
            const businessAdded = business ? business.stockItems + business.stockMoves + business.bills + business.cashEntries : 0;
            if (added.entries + added.parties + added.categories + added.cards + businessAdded === 0) toast(t("upToDate"));
            else toast.success(t("restored", added));
        } catch (e) {
            console.warn("restore failed", e);
            toast.error(t("invalid"));
        }
    };

    const sheets = (
        <>
            <BackupGuideSheet visible={guideOpen} onClose={() => setGuideOpen(false)} />
            <BackupDeliverSheet visible={deliverOpen} onClose={() => setDeliverOpen(false)} onPick={pickDelivery} />
        </>
    );

    if (compact) {
        return (
            <>
                <View className="mx-4 mt-3 flex-row items-center gap-2 rounded-brand-12 border border-warning/25 bg-warning-bg px-3 py-2">
                    <Icon icon={ShieldCheck} size={15} color="warning" strokeWidth={2} />
                    <Text numberOfLines={1} className="flex-1 font-jakarta-bold text-xs text-text-dark">
                        {t("title")}
                    </Text>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t("howTo")}
                        onPress={() => setGuideOpen(true)}
                        hitSlop={8}
                        className="h-8 w-8 items-center justify-center rounded-full active:bg-white">
                        <Icon icon={CircleHelp} size={16} color="text-secondary" />
                    </Pressable>
                    <Pressable
                        accessibilityRole="button"
                        onPress={backUp}
                        className="min-h-8 justify-center rounded-brand-8 bg-primary px-3 active:opacity-85">
                        <Text className="font-jakarta-semibold text-[11px] text-white">{t("backup")}</Text>
                    </Pressable>
                    <Pressable
                        accessibilityRole="button"
                        onPress={restore}
                        className="min-h-8 justify-center rounded-brand-8 border border-border-strong bg-white px-3 active:bg-page-bg">
                        <Text className="font-jakarta-semibold text-[11px] text-text-secondary">{t("restore")}</Text>
                    </Pressable>
                </View>
                {sheets}
            </>
        );
    }

    return (
        <>
            <View className="mx-4 mt-3 rounded-brand-12 border border-warning/25 bg-warning-bg p-3">
                <View className="flex-row items-center gap-2">
                    <View className="h-7 w-7 items-center justify-center rounded-brand-8 bg-white">
                        <Icon icon={ShieldCheck} size={15} color="warning" strokeWidth={2} />
                    </View>
                    <Text className="flex-1 font-jakarta-bold text-xs text-text-dark">{t("title")}</Text>
                    <Pressable
                        accessibilityRole="link"
                        onPress={() => setGuideOpen(true)}
                        hitSlop={8}
                        className="flex-row items-center active:opacity-70">
                        <Text className="font-jakarta-semibold text-[10px] text-text-secondary">{t("howTo")}</Text>
                        <Icon icon={ChevronRight} size={12} color="text-secondary" strokeWidth={2} />
                    </Pressable>
                </View>
                <Text className="mt-2 font-jakarta text-xs leading-4 text-text-secondary">
                    {t(dataMode === "demo" ? "demoNote" : "note")}
                </Text>
                <View className="mt-3 flex-row gap-2">
                    <Pressable
                        accessibilityRole="button"
                        onPress={backUp}
                        className="min-h-10 flex-1 items-center justify-center rounded-brand-8 bg-primary px-3 active:opacity-85">
                        <Text className="font-jakarta-semibold text-xs text-white">{t("backup")}</Text>
                    </Pressable>
                    <Pressable
                        accessibilityRole="button"
                        onPress={restore}
                        className="min-h-10 flex-1 items-center justify-center rounded-brand-8 border border-border-strong bg-white px-3 active:bg-page-bg">
                        <Text className="font-jakarta-semibold text-xs text-text-secondary">{t("restore")}</Text>
                    </Pressable>
                </View>
            </View>
            {sheets}
        </>
    );
}
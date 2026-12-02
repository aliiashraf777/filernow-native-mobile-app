// nativeApp\src\features\khata\components\khata-sync-bar.tsx

import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { useBusinessStore } from "@/features/business/store/business-store";
import { EMPTY_LOCAL, EMPTY_REMOTE, useKhataStore } from "@/features/khata/store/khata-store";
import { colors } from "@/theme/tokens";

/** Refreshes server data on focus and provides one action for uploading this business's saved entries. */
export function KhataSyncBar() {
    const { t } = useTranslation("khata");
    const sync = useKhataStore((s) => s.sync);
    const syncKhata = useKhataStore((s) => s.syncKhata);
    const syncing = useKhataStore((s) => s.syncing);
    const outboxSyncing = useKhataStore((s) => s.outboxSyncing);
    const error = useKhataStore((s) => s.syncError);
    const businessId = useBusinessStore((s) => s.activeId);
    const dataMode = useKhataStore((s) => s.dataMode[businessId] ?? "blank");
    const syncedAt = useKhataStore((s) => (s.remote[businessId] ?? EMPTY_REMOTE).syncedAt);
    const localData = useKhataStore((s) => s.data[businessId] ?? EMPTY_LOCAL);
    const pendingCount = localData.pendingEntries?.length ?? 0;
    const restoredCount = localData.entries.filter((entry) => entry.kind !== "debt").length;
    const busy = syncing || outboxSyncing;

    useFocusEffect(
        useCallback(() => {
            sync();
        }, [sync]),
    );

    const status =
        dataMode === "demo"
            ? t("sync.demoMode")
            : syncing && !syncedAt
              ? t("sync.loading")
              : pendingCount > 0
                ? t("sync.pending", { count: pendingCount })
                : restoredCount > 0
                  ? t("sync.localOnly", { count: restoredCount })
                : error
                  ? t("sync.offline")
                  : t("sync.upToDate");

    return (
        <View className="mx-4 mt-4 flex-row items-center gap-3 rounded-brand-12 border border-border-clr bg-white px-3 py-2.5">
            <Text className="flex-1 font-jakarta-medium text-xs leading-4 text-text-secondary">{status}</Text>
            <Pressable
                accessibilityRole="button"
                onPress={syncKhata}
                disabled={busy}
                className="min-h-10 flex-row items-center justify-center gap-2 rounded-brand-8 bg-primary px-3 active:opacity-80 disabled:opacity-60">
                {busy ? <ActivityIndicator size="small" color={colors.surface} /> : null}
                <Text className="font-jakarta-semibold text-xs text-white">
                    {busy ? t("sync.syncing") : t("sync.button")}
                </Text>
            </Pressable>
        </View>
    );
}

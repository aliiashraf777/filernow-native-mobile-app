// nativeApp\src\features\khata\components\khata-sync-bar.tsx

import { router, useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { useAuthStore } from "@/features/auth/store/auth-store";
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
    const phone = useAuthStore((s) => s.phone);
    const sessionExpired = useAuthStore((s) => s.sessionExpired);
    // the server session expired: entries stay on the phone, the button signs in again instead of syncing
    const onPress = sessionExpired && phone ? () => router.push({ pathname: "/(auth)/login-pin", params: { phone, reauth: "1" } }) : syncKhata;

    useFocusEffect(
        useCallback(() => {
            sync();
        }, [sync]),
    );

    const status =
        dataMode === "demo"
            ? t("sync.demoMode")
            : sessionExpired
              ? t("sync.sessionExpired")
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
                onPress={onPress}
                disabled={busy}
                className="min-h-10 flex-row items-center justify-center gap-2 rounded-brand-8 bg-primary px-3 active:opacity-80 disabled:opacity-60">
                {busy ? <ActivityIndicator size="small" color={colors.surface} /> : null}
                <Text className="font-jakarta-semibold text-xs text-white">
                    {busy ? t("sync.syncing") : sessionExpired ? t("sync.signInButton") : t("sync.button")}
                </Text>
            </Pressable>
        </View>
    );
}

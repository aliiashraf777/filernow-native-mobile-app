// nativeApp\src\features\auth\components\sign-out-sheet.tsx

import { router } from "expo-router";
import { DatabaseBackup, LogOut, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { Icon } from "@/components/ui/icon";
import { useBiometricStore } from "@/features/biometric/store/biometric-store";
import { useBusinessStore } from "@/features/business/store/business-store";
import { EMPTY_LOCAL, useKhataStore } from "@/features/khata/store/khata-store";
import { purgeBusinessData } from "@/lib/business-data";
import { afterSheetClose } from "@/lib/sheet-swap";
import { clearPinVerifier } from "@/storage/secure-session";

import { useLogout } from "../hooks/use-logout";
import { useAuthStore } from "../store/auth-store";

/**
 * Sign out keeps this account's data on the phone (it stays keyed by the account's business ids, so
 * another account never sees it). "Sign out and erase" removes it after a backup reminder.
 */
export function SignOutSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
    const { t } = useTranslation("auth", { keyPrefix: "logout" });
    const { t: tc } = useTranslation("common");
    const logout = useLogout();
    const phone = useAuthStore((s) => s.phone);
    const businesses = useBusinessStore((s) => s.businesses);
    const data = useKhataStore((s) => s.data);
    const enrolledPhone = useBiometricStore((s) => s.enrolledPhone);
    const disableBiometric = useBiometricStore((s) => s.disable);
    const [confirmErase, setConfirmErase] = useState(false);

    const businessIds = businesses.map((b) => b.id);
    const local = businessIds.map((id) => data[id] ?? EMPTY_LOCAL);
    const counts = {
        entries: local.reduce((n, d) => n + d.entries.length, 0),
        parties: local.reduce((n, d) => n + d.parties.length, 0),
        pending: local.reduce((n, d) => n + (d.pendingEntries?.length ?? 0), 0),
    };

    const then = (fn: () => void) => {
        onClose();
        afterSheetClose(fn);
    };

    const erase = async () => {
        purgeBusinessData(businessIds);
        if (phone) {
            await clearPinVerifier(phone);
            if (enrolledPhone === phone) await disableBiometric();
        }
        logout();
    };

    return (
        <>
            <BottomSheet visible={visible} onClose={onClose} heightRatio={0.6} title={t("title")} subtitle={t("subtitle")}>
                <Text className="mb-4 font-jakarta text-sm leading-5 text-text-secondary">{t("message")}</Text>

                <Pressable
                    accessibilityRole="button"
                    onPress={() => then(logout)}
                    className="mb-3 min-h-12 flex-row items-center justify-center gap-2 rounded-brand-12 bg-primary active:opacity-85">
                    <Icon icon={LogOut} size={18} color="surface" />
                    <Text className="font-jakarta-semibold text-sm text-white">{t("keep")}</Text>
                </Pressable>

                <Pressable
                    accessibilityRole="button"
                    onPress={() => then(() => router.push("/khata"))}
                    className="mb-3 min-h-12 flex-row items-center justify-center gap-2 rounded-brand-12 border border-border-strong bg-white active:bg-page-bg">
                    <Icon icon={DatabaseBackup} size={18} color="text-secondary" />
                    <Text className="font-jakarta-semibold text-sm text-text-secondary">{t("backupFirst")}</Text>
                </Pressable>

                <Pressable
                    accessibilityRole="button"
                    onPress={() => then(() => setConfirmErase(true))}
                    className="min-h-12 flex-row items-center justify-center gap-2 rounded-brand-12 border border-danger/40 bg-danger-bg active:opacity-85">
                    <Icon icon={Trash2} size={18} color="danger" />
                    <Text className="font-jakarta-semibold text-sm text-danger">{t("erase")}</Text>
                </Pressable>
                <View className="h-2" />
            </BottomSheet>

            <ConfirmModal
                visible={confirmErase}
                destructive
                title={t("eraseTitle")}
                message={t("eraseMessage", counts)}
                cancelLabel={tc("actions.cancel")}
                confirmLabel={t("eraseConfirm")}
                onClose={() => setConfirmErase(false)}
                onConfirm={erase}
            />
        </>
    );
}

// nativeApp\src\features\auth\components\sign-out-sheet.tsx

import { LogOut, Smartphone, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { ChoiceRow } from "@/components/ui/choice-row";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { Icon } from "@/components/ui/icon";
import { SheetSectionLabel } from "@/components/ui/sheet-section-label";
import { useBiometricStore } from "@/features/biometric/store/biometric-store";
import { useBusinessStore } from "@/features/business/store/business-store";
import { EMPTY_LOCAL, useKhataStore } from "@/features/khata/store/khata-store";
import { purgeBusinessData } from "@/lib/business-data";
import { cn } from "@/lib/cn";
import { afterSheetClose } from "@/lib/sheet-swap";
import { clearPinVerifier } from "@/storage/secure-session";

import { useLogout } from "../hooks/use-logout";
import { useAuthStore } from "../store/auth-store";
import { BusinessBackupRow } from "./business-backup-row";

type Choice = "keep" | "erase";

/**
 * Sign out in three calm steps: back up each business right here (Save to device or Share), choose
 * keep or erase, then one button. Keep leaves the data on the phone, locked to this account (another
 * account never sees it). Erase removes it after a confirmation with the counts.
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
    const [choice, setChoice] = useState<Choice>("keep");

    // every time the sheet opens it starts on the safe choice (previous-value pattern, no effect)
    const [seenVisible, setSeenVisible] = useState(visible);
    if (visible !== seenVisible) {
        setSeenVisible(visible);
        if (visible) setChoice("keep");
    }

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

    const keep = choice === "keep";

    return (
        <>
            <BottomSheet visible={visible} onClose={onClose} heightRatio={0.85} title={t("title")} subtitle={t("subtitle")}>
                <Text className="mb-4 font-jakarta text-sm leading-5 text-text-secondary">{t("message")}</Text>

                <SheetSectionLabel>{t("backupTitle")}</SheetSectionLabel>
                <Text className="-mt-1 mb-2.5 ml-1 font-jakarta text-[11px] leading-4 text-text-secondary-muted">{t("backupHint")}</Text>
                <View className="mb-5 gap-2">
                    {businesses.map((business) => (
                        <BusinessBackupRow key={business.id} business={business} />
                    ))}
                </View>

                <SheetSectionLabel>{t("choiceTitle")}</SheetSectionLabel>
                <View className="mb-5 gap-2">
                    <ChoiceRow icon={Smartphone} label={t("keep")} description={t("keepHint")} selected={keep} onPress={() => setChoice("keep")} />
                    <ChoiceRow icon={Trash2} label={t("erase")} description={t("eraseHint")} selected={!keep} onPress={() => setChoice("erase")} />
                </View>

                <Pressable
                    accessibilityRole="button"
                    onPress={() => (keep ? then(logout) : then(() => setConfirmErase(true)))}
                    className={cn(
                        "min-h-12 flex-row items-center justify-center gap-2 rounded-brand-12 active:opacity-85",
                        keep ? "bg-primary" : "bg-danger",
                    )}>
                    <Icon icon={keep ? LogOut : Trash2} size={18} color="surface" />
                    <Text className="font-jakarta-semibold text-sm text-white">{keep ? t("signOut") : t("eraseConfirm")}</Text>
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

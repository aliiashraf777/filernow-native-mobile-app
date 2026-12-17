// nativeApp\src\features\auth\components\sign-out-sheet.tsx

import { ListChecks, LogOut, ShieldCheck, Smartphone, Trash2, X } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { ChoiceRow } from "@/components/ui/choice-row";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { Icon } from "@/components/ui/icon";
import { SectionBlock } from "@/components/ui/section-block";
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
 * Sign out as three blocks (header with close, Back up first, When you sign out), then one button.
 * Three calm steps: back up each business right here (Save to device or Share), choose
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
            <BottomSheet visible={visible} onClose={onClose} heightRatio={0.85} hideCloseButton>
                <SectionBlock
                    heading
                    className="mb-3"
                    icon={LogOut}
                    title={t("title")}
                    description={t("subtitle")}
                    action={
                        <Pressable
                            onPress={onClose}
                            accessibilityRole="button"
                            accessibilityLabel={tc("actions.close")}
                            hitSlop={6}
                            className="h-10 w-10 items-center justify-center self-start rounded-brand-12 bg-white active:opacity-70">
                            <Icon icon={X} size={20} color="text-dark" strokeWidth={2.2} />
                        </Pressable>
                    }>
                    <Text className="font-jakarta text-sm leading-5 text-text-secondary">{t("message")}</Text>
                </SectionBlock>

                <SectionBlock className="mb-3" icon={ShieldCheck} iconColor="warning" title={t("backupTitle")} description={t("backupHint")}>
                    <View className="gap-2">
                        {businesses.map((business) => (
                            <BusinessBackupRow key={business.id} business={business} />
                        ))}
                    </View>
                </SectionBlock>

                <SectionBlock className="mb-5" icon={ListChecks} title={t("choiceTitle")}>
                    <View className="gap-2">
                        <ChoiceRow roomy icon={Smartphone} label={t("keep")} description={t("keepHint")} selected={keep} onPress={() => setChoice("keep")} />
                        <ChoiceRow roomy icon={Trash2} label={t("erase")} description={t("eraseHint")} selected={!keep} onPress={() => setChoice("erase")} />
                    </View>
                </SectionBlock>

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

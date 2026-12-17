// nativeApp\src\features\khata\components\backup-guide-sheet.tsx

import { ArrowRight, Download, RefreshCcw, ShieldCheck, Smartphone } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { GuideSteps } from "@/components/ui/guide-steps";
import { Icon } from "@/components/ui/icon";

const STEPS = [
    { key: "step1", icon: Download },
    { key: "step2", icon: Smartphone },
    { key: "step3", icon: ShieldCheck },
    { key: "step4", icon: RefreshCcw },
] as const;

/** Plain-language explanation of Backup & Restore. */
export function BackupGuideSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
    const { t } = useTranslation("khata", { keyPrefix: "backup.guide" });

    return (
        <BottomSheet
            visible={visible}
            onClose={onClose}
            heightRatio={0.75}
            title={t("title")}
            subtitle={t("subtitle")}
        >
            <View className="mb-4 rounded-brand-12 border border-border-clr bg-page-bg p-3">
                <View className="flex-row items-center justify-between">
                    <View className="w-[72px] items-center rounded-brand-12 bg-white py-2">
                        <Icon icon={Smartphone} size={20} color="text-secondary" strokeWidth={2} />
                        <Text className="mt-1 font-jakarta-semibold text-[10px] text-text-secondary">{t("phone")}</Text>
                    </View>
                    <Icon icon={ArrowRight} size={18} color="warning" strokeWidth={2} />
                    <View className="w-[72px] items-center rounded-brand-12 border border-warning/20 bg-warning-bg py-2">
                        <Icon icon={ShieldCheck} size={20} color="warning" strokeWidth={2} />
                        <Text className="mt-1 font-jakarta-semibold text-[10px] text-text-secondary">{t("backupFile")}</Text>
                    </View>
                    <Icon icon={ArrowRight} size={18} color="warning" strokeWidth={2} />
                    <View className="w-[72px] items-center rounded-brand-12 bg-white py-2">
                        <Icon icon={RefreshCcw} size={20} color="success" strokeWidth={2} />
                        <Text className="mt-1 font-jakarta-semibold text-[10px] text-text-secondary">{t("restore")}</Text>
                    </View>
                </View>
            </View>

            <Text className="mb-3 font-jakarta text-sm leading-5 text-text-secondary">{t("intro")}</Text>
            <GuideSteps steps={STEPS.map(({ key, icon }) => ({ key, icon, title: t(`${key}Title`), body: t(key) }))} note={t("note")} onDone={onClose} />
        </BottomSheet>
    );
}
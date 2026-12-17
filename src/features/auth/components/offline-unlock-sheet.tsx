// nativeApp\src\features\auth\components\offline-unlock-sheet.tsx

import { CloudOff, FingerprintPattern, RefreshCw, Wifi } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Text } from "react-native";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { GuideSteps } from "@/components/ui/guide-steps";

const STEPS = [
    { key: "step1", icon: Wifi },
    { key: "step2", icon: FingerprintPattern },
    { key: "step3", icon: CloudOff },
    { key: "step4", icon: RefreshCw },
] as const;

/** "Do I need the internet?" for the PIN screens: first login online, then unlock offline (TECH-DEBT 12). */
export function OfflineUnlockSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
    const { t } = useTranslation("auth", { keyPrefix: "offline" });
    return (
        <BottomSheet visible={visible} onClose={onClose} heightRatio={0.65} title={t("title")} subtitle={t("subtitle")}>
            <Text className="mb-3 font-jakarta text-sm leading-5 text-text-secondary">{t("intro")}</Text>
            <GuideSteps steps={STEPS.map(({ key, icon }) => ({ key, icon, title: t(`${key}Title`), body: t(key) }))} note={t("note")} onDone={onClose} />
        </BottomSheet>
    );
}

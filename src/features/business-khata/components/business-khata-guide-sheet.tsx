// nativeApp\src\features\business-khata\components\business-khata-guide-sheet.tsx

import { FlaskConical, Package, ReceiptText, Smartphone, Wallet } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Text } from "react-native";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { GuideSteps } from "@/components/ui/guide-steps";

const STEPS = [
    { key: "step1", icon: Package },
    { key: "step2", icon: ReceiptText },
    { key: "step3", icon: Wallet },
    { key: "step4", icon: Smartphone },
    { key: "step5", icon: FlaskConical },
] as const;

/** Plain-language "how Business Khata works" (TECH-DEBT 13, Business part). */
export function BusinessKhataGuideSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
    const { t } = useTranslation("businessKhata", { keyPrefix: "guide" });
    return (
        <BottomSheet visible={visible} onClose={onClose} heightRatio={0.65} title={t("title")} subtitle={t("subtitle")}>
            <Text className="mb-3 font-jakarta text-sm leading-5 text-text-secondary">{t("intro")}</Text>
            <GuideSteps steps={STEPS.map(({ key, icon }) => ({ key, icon, title: t(`${key}Title`), body: t(key) }))} note={t("note")} onDone={onClose} />
        </BottomSheet>
    );
}

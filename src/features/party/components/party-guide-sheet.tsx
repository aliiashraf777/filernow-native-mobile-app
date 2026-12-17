// nativeApp\src\features\party\components\party-guide-sheet.tsx

import { BookOpen, HandCoins, ListTree, Tag, Trash2, UsersRound } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Text } from "react-native";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { GuideSteps } from "@/components/ui/guide-steps";

const STEPS = [
    { key: "step1", icon: UsersRound },
    { key: "step2", icon: Tag },
    { key: "step3", icon: ListTree },
    { key: "step4", icon: HandCoins },
    { key: "step5", icon: Trash2 },
    { key: "step6", icon: BookOpen },
] as const;

/** Plain-language "how Party works" (TECH-DEBT 13, Party part). */
export function PartyGuideSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
    const { t } = useTranslation("party", { keyPrefix: "guide" });
    return (
        <BottomSheet visible={visible} onClose={onClose} heightRatio={0.65} title={t("title")} subtitle={t("subtitle")}>
            <Text className="mb-3 font-jakarta text-sm leading-5 text-text-secondary">{t("intro")}</Text>
            <GuideSteps steps={STEPS.map(({ key, icon }) => ({ key, icon, title: t(`${key}Title`), body: t(key) }))} note={t("note")} onDone={onClose} />
        </BottomSheet>
    );
}

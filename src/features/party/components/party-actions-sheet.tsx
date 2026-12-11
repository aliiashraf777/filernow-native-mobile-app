// nativeApp\src\features\party\components\party-actions-sheet.tsx

import { Pencil, Trash2 } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Icon } from "@/components/ui/icon";

type Props = {
    visible: boolean;
    partyName: string;
    onEdit: () => void;
    onDelete: () => void;
    onClose: () => void;
};

export function PartyActionsSheet({ visible, partyName, onEdit, onDelete, onClose }: Props) {
    const { t } = useTranslation(["party", "common"]);

    return (
        <BottomSheet
            visible={visible}
            onClose={onClose}
            title={partyName}
            subtitle={t("party:list.manageSubtitle")}>
            <View className="gap-2">
                <Pressable
                    accessibilityRole="button"
                    onPress={onEdit}
                    className="min-h-14 flex-row items-center gap-3 rounded-brand-12 border border-border-clr bg-white px-3 active:bg-page-bg">
                    <View className="h-9 w-9 items-center justify-center rounded-brand-8 bg-primary-tint">
                        <Icon icon={Pencil} size={17} color="primary" />
                    </View>
                    <Text className="flex-1 font-jakarta-semibold text-sm text-text-dark">{t("common:actions.edit")}</Text>
                </Pressable>
                <Pressable
                    accessibilityRole="button"
                    onPress={onDelete}
                    className="min-h-14 flex-row items-center gap-3 rounded-brand-12 border border-danger/20 bg-danger-bg px-3 active:opacity-80">
                    <View className="h-9 w-9 items-center justify-center rounded-brand-8 bg-white">
                        <Icon icon={Trash2} size={17} color="danger" />
                    </View>
                    <Text className="flex-1 font-jakarta-semibold text-sm text-danger">{t("common:actions.delete")}</Text>
                </Pressable>
            </View>
        </BottomSheet>
    );
}

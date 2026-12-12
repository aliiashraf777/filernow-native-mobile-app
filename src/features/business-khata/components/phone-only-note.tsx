// nativeApp\src\features\business-khata\components\phone-only-note.tsx

import { Smartphone } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";

import { Icon } from "@/components/ui/icon";

/** S4: Business Khata is saved on this phone only until the server has it (TECH-DEBT 21). */
export function PhoneOnlyNote() {
    const { t } = useTranslation("businessKhata");
    return (
        <View className="mx-4 mt-3 flex-row items-center gap-2 rounded-brand-12 bg-warning-bg px-3 py-2.5">
            <Icon icon={Smartphone} size={15} color="warning" />
            <Text className="flex-1 font-jakarta-medium text-[11px] leading-4 text-text-secondary">{t("phoneOnly")}</Text>
        </View>
    );
}

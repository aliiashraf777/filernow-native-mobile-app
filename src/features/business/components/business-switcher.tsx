// nativeApp\src\features\business\components\business-switcher.tsx

import { Image } from "expo-image";
import { ChevronDown } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text } from "react-native";

import { Icon } from "@/components/ui/icon";
import { serviceIcons } from "@/constants/service-icons";
import { businessName } from "@/features/business/lib/business-name";
import { useActiveBusiness } from "@/features/business/store/business-store";

import { type BusinessSheetMode, BusinessSwitcherSheet } from "./business-switcher-sheet";

/** Active business selector inside the shared header capsule; tapping it opens the Switch / Add Business sheet. */
export function BusinessSwitcher() {
    const { t } = useTranslation("business");
    const business = useActiveBusiness();
    const name = businessName(business);
    const [open, setOpen] = useState(false);
    const [mode, setMode] = useState<BusinessSheetMode>("switch");

    const openSheet = () => {
        setMode("switch");
        setOpen(true);
    };

    return (
        <>
            <Pressable
                onPress={openSheet}
                accessibilityRole="button"
                accessibilityLabel={t("currentA11y", { name })}
                hitSlop={6}
                className="h-9 max-w-full flex-row items-center gap-1.5 rounded-full ps-2 pe-2.5 active:opacity-70">
                <Image source={serviceIcons.cash} contentFit="contain" style={{ width: 22, height: 22 }} />
                <Text
                    numberOfLines={1}
                    className="shrink font-jakarta-semibold text-para-small text-text-dark"
                    style={{ maxWidth: 110 }}>
                    {name}
                </Text>
                <Icon icon={ChevronDown} size={14} color="text-secondary" strokeWidth={2.6} />
            </Pressable>

            <BusinessSwitcherSheet visible={open} mode={mode} onModeChange={setMode} onClose={() => setOpen(false)} />
        </>
    );
}

// nativeApp\src\components\header\app-header.tsx

import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { emIcons } from "@/constants/expense-manager-icons";
import { BusinessSwitcher } from "@/features/business/components/business-switcher";
import { NotificationsSheet } from "@/features/notifications/components/notifications-sheet";
import { useUnreadCount } from "@/features/notifications/store/notifications-store";

import { HeaderIconButton } from "./header-icon-button";
import { TopBar } from "./top-bar";

type Props = {
    onPremiumPress?: () => void;
    /** False when the tab shows its own stack header below, so both read as one top block with one edge. */
    edge?: boolean;
};

/** Top bar shared by the tab screens: active business switcher, premium, notifications sheet, "More" page. */
export function AppHeader({ onPremiumPress, edge = true }: Props) {
    const { t } = useTranslation();
    const unread = useUnreadCount();
    const [notificationsOpen, setNotificationsOpen] = useState(false);

    return (
        <TopBar edge={edge}>
            <View className="h-14 flex-row items-center gap-3 px-brand">
                {/* Start: active business */}
                <View className="min-w-0 flex-1 items-start">
                    <BusinessSwitcher />
                </View>

                {/* End: premium (the one gold mark) / notifications / More */}
                <View className="flex-row items-center gap-2">
                    <HeaderIconButton image={emIcons.headerCrown} label={t("header.premium")} onPress={onPremiumPress} />
                    <HeaderIconButton
                        image={emIcons.headerBell}
                        label={unread > 0 ? t("header.notificationsUnread", { count: unread }) : t("header.notifications")}
                        badge={unread > 0}
                        onPress={() => setNotificationsOpen(true)}
                    />
                    <HeaderIconButton image={emIcons.headerMore} label={t("header.more")} onPress={() => router.push("/more")} />
                </View>
            </View>

            <NotificationsSheet visible={notificationsOpen} onClose={() => setNotificationsOpen(false)} />
        </TopBar>
    );
}

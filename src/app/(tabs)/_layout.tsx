// nativeApp\src\app\(tabs)\_layout.ts

import { Redirect, Tabs } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useTranslation } from "react-i18next";

import { AppHeader } from "@/components/header/app-header";
import { AppTabBar, TAB_DEFS } from "@/components/tab-bar/app-tab-bar";
import { AssistantOverlay } from "@/features/assistant/components/assistant-overlay";
import { useIsSignedIn } from "@/features/auth/store/auth-store";
import { NotificationsSync } from "@/features/notifications/hooks/use-notifications-sync";

export default function TabsLayout() {
    const { t } = useTranslation();
    const isSignedIn = useIsSignedIn();
    if (!isSignedIn) return <Redirect href="/welcome" />;

    return (
        <>
            {/* Dark status bar icons on the white header ("light" drew white icons on white, P4g). */}
            <StatusBar style="dark" />
            <Tabs tabBar={(props) => <AppTabBar {...props} />} screenOptions={{ header: ({ route }) => <AppHeader edge={!TAB_DEFS.find((d) => d.name === route.name)?.stackHeader} /> }}>
                {TAB_DEFS.map(({ name, labelKey }) => (
                    <Tabs.Screen key={name} name={name} options={{ title: t(`tabs.${labelKey}`) }} />
                ))}
                {/* Still routable, but not in the bar (logout etc. live on the More page now). */}
                <Tabs.Screen name="settings" options={{ href: null }} />
            </Tabs>
            <AssistantOverlay />
            <NotificationsSync />
        </>
    );
}

// nativeApp\src\features\more\screens\more-screen.tsx

import Constants from "expo-constants";
import { Image } from "expo-image";
import { Redirect, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ChevronDown, ChevronLeft, LifeBuoy, Settings, Share2, ShieldCheck } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Linking, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ConfirmModal } from "@/components/ui/confirm-modal";
import { Icon } from "@/components/ui/icon";
import { SectionBlock } from "@/components/ui/section-block";
import { ToggleSwitch } from "@/components/ui/toggle-switch";
import { SignOutSheet } from "@/features/auth/components/sign-out-sheet";
import { useAuthStore, useIsSignedIn } from "@/features/auth/store/auth-store";
import { currencyOf } from "@/features/business/data/business-options";
import { useActiveBusiness } from "@/features/business/store/business-store";
import { useOpenService } from "@/features/home/hooks/use-open-service";
import { LanguageSheet } from "@/features/language/components/language-sheet";
import { AccountCard } from "@/features/more/components/account-card";
import { AppLockSheet } from "@/features/more/components/app-lock-sheet";
import { CurrencySheet } from "@/features/more/components/currency-sheet";
import { MoreCard, MoreDivider } from "@/features/more/components/more-card";
import { MoreRow } from "@/features/more/components/more-row";
import { MoreTile } from "@/features/more/components/more-tile";
import { SOCIAL_LINKS, type SocialLink } from "@/features/more/data/social-links";
import { flipInRTL } from "@/i18n/direction";
import { getAppLanguage } from "@/i18n/languages";
import { toast } from "@/lib/toast";
import { useAppStore } from "@/stores/app-store";
import { colors } from "@/theme/tokens";

type Sheet = "language" | "currency" | "app-lock" | "sign-out" | "delete-business" | null;

/** "More" page (header Apps button): shortcuts, settings, support, logout, socials. */
export default function MoreScreen() {
    const insets = useSafeAreaInsets();
    const { t } = useTranslation(["more", "common", "auth"]);
    const openService = useOpenService();
    const isSignedIn = useIsSignedIn();
    const quickNotification = useAppStore((s) => s.quickNotification);
    const setQuickNotification = useAppStore((s) => s.setQuickNotification);
    const business = useActiveBusiness();
    const phone = useAuthStore((s) => s.phone);
    const account = useAuthStore((s) => s.account);
    const language = useAppStore((s) => s.language);
    const appLock = useAppStore((s) => s.appLock);

    const [settingsOpen, setSettingsOpen] = useState(true);
    const [sheet, setSheet] = useState<Sheet>(null);
    const closeSheet = () => setSheet(null);

    if (!isSignedIn) return <Redirect href="/welcome" />;

    const soon = (name: string) => openService(name);

    const openSocial = (s: SocialLink) => {
        if (s.url) Linking.openURL(s.url).catch(() => toast.error(t("couldNotOpen", { name: s.label })));
        else soon(s.label);
    };

    return (
        <View className="flex-1 bg-white">
            <StatusBar style="dark" />
            {/* Header: a white bar over the page background, like the Khata screens */}
            <View className="border-b border-border-clr bg-white" style={{ paddingTop: insets.top }}>
                <View className="h-14 flex-row items-center px-4">
                    <Pressable
                        onPress={() => (router.canGoBack() ? router.back() : router.replace("/home"))}
                        accessibilityRole="button"
                        accessibilityLabel={t("common:actions.back")}
                        hitSlop={10}
                        className="h-10 w-10 items-start justify-center active:opacity-60">
                        <ChevronLeft size={22} color={colors["text-dark"]} strokeWidth={2.4} style={flipInRTL} />
                    </Pressable>
                    <Text accessibilityRole="header" className="font-jakarta-bold text-base text-text-dark">
                        {t("title")}
                    </Text>
                </View>
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }} showsVerticalScrollIndicator={false}>
                <View className="gap-3 px-4 pt-4">
                    {/* Account at a glance: initials, business name, masked number, email when linked, business type */}
                    <AccountCard name={business.name} type={business.type} phone={phone} email={account?.email} />

                    {/* Shortcuts */}
                    <View className="flex-row gap-3">
                        <MoreTile icon="expenseCard" label={t("expenseCard")} soon onPress={() => soon(t("expenseCard"))} />
                        <MoreTile icon="recycleBin" label={t("recycleBin")} soon onPress={() => soon(t("recycleBin"))} />
                        <MoreTile icon="calculator" label={t("calculator")} soon onPress={() => soon(t("calculator"))} />
                    </View>

                    {/* Settings: folds; open, it takes the filled box look (grey block, white icon tile) */}
                    <SectionBlock
                        tone="screen"
                        icon={Settings}
                        title={t("sections.settings.title")}
                        description={t("sections.settings.description")}
                        highlighted={settingsOpen}
                        onPress={() => setSettingsOpen((open) => !open)}
                        action={
                            <View style={{ transform: [{ rotate: settingsOpen ? "180deg" : "0deg" }] }}>
                                <Icon icon={ChevronDown} size={20} color="primary" strokeWidth={2.4} />
                            </View>
                        }>
                        {settingsOpen ? (
                            <MoreCard>
                                <MoreRow
                                    icon="quickNotification"
                                    label={t("quickNotification")}
                                    right={
                                        <ToggleSwitch
                                            value={quickNotification}
                                            onValueChange={setQuickNotification}
                                            accessibilityLabel={t("quickNotification")}
                                        />
                                    }
                                />
                                <MoreDivider />
                                <MoreRow icon="appLock" label={t("appLock")} value={t(appLock ? "on" : "off")} onPress={() => setSheet("app-lock")} />
                                <MoreDivider />
                                <MoreRow icon="language" label={t("language")} value={getAppLanguage(language).nativeName} onPress={() => setSheet("language")} />
                                <MoreDivider />
                                <MoreRow
                                    icon="businessCurrency"
                                    label={t("businessCurrency")}
                                    value={`${currencyOf(business.currency).flag} ${business.currency}`}
                                    onPress={() => setSheet("currency")}
                                />
                                <MoreDivider />
                                <MoreRow icon="deleteBusiness" label={t("deleteBusiness")} dimmed soon onPress={() => setSheet("delete-business")} />
                            </MoreCard>
                        ) : null}
                    </SectionBlock>

                    {/* Help */}
                    <SectionBlock tone="screen" icon={LifeBuoy} title={t("sections.support.title")} description={t("sections.support.description")}>
                        <MoreCard>
                            <MoreRow icon="helpSupport" label={t("helpSupport")} soon onPress={() => soon(t("helpSupport"))} />
                            <MoreDivider />
                            <MoreRow icon="aboutUs" label={t("aboutUs")} soon onPress={() => soon(t("aboutUs"))} />
                        </MoreCard>
                    </SectionBlock>

                    {/* Account */}
                    <SectionBlock tone="screen" icon={ShieldCheck} title={t("sections.account.title")} description={t("sections.account.description")}>
                        <MoreCard>
                            <MoreRow icon="deleteAccount" label={t("deleteAccount")} soon onPress={() => soon(t("deleteAccount"))} />
                            <MoreDivider />
                            <MoreRow icon="logout" tone="danger" label={t("logout")} onPress={() => setSheet("sign-out")} />
                        </MoreCard>
                    </SectionBlock>

                    {/* Socials: each platform's mark in our theme, with its name */}
                    <SectionBlock tone="screen" icon={Share2} title={t("followUs")}>
                        <View className="flex-row flex-wrap justify-center gap-2">
                            {SOCIAL_LINKS.map((s) => (
                                <Pressable
                                    key={s.id}
                                    onPress={() => openSocial(s)}
                                    accessibilityRole="link"
                                    accessibilityLabel={s.label}
                                    className="min-h-10 flex-row items-center gap-2 rounded-full border border-border-clr bg-white px-3 active:bg-page-bg">
                                    <Image source={s.icon} contentFit="contain" style={{ width: 20, height: 20 }} />
                                    <Text className="font-jakarta-semibold text-xs text-text-dark">{s.label}</Text>
                                </Pressable>
                            ))}
                        </View>
                    </SectionBlock>

                    <Text className="mt-1 text-center font-jakarta text-para-small text-text-secondary-muter">
                        {t("version", { version: Constants.expoConfig?.version ?? "1.0.0" })}
                    </Text>
                </View>
            </ScrollView>

            <LanguageSheet visible={sheet === "language"} onClose={closeSheet} />
            <CurrencySheet visible={sheet === "currency"} onClose={closeSheet} />
            <AppLockSheet visible={sheet === "app-lock"} onClose={closeSheet} />
            <SignOutSheet visible={sheet === "sign-out"} onClose={closeSheet} />
            {/* needs DELETE /businesses/{id}: a phone-only delete comes back on the next refresh (TECH-DEBT 17) */}
            <ConfirmModal
                visible={sheet === "delete-business"}
                info
                title={t("deleteBusinessUnavailableTitle")}
                message={t("deleteBusinessUnavailableMessage")}
                cancelLabel={t("common:actions.close")}
                confirmLabel={t("common:actions.ok")}
                onClose={closeSheet}
                onConfirm={closeSheet}
            />
        </View>
    );
}

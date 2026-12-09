// nativeApp\src\features\party\components\party-row.tsx

import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import type { IParty } from "@/features/khata/types/types";
import { BalanceText } from "@/features/party/components/balance-text";
import { PartyRoleChip } from "@/features/party/components/party-role-chip";
import { partyInitials } from "@/features/party/lib/party";
import { cn } from "@/lib/cn";
import { colors } from "@/theme/tokens";

type Props = {
    party: IParty;
    balance: number;
    lastLabel: string;
    hidden: boolean;
    isLast?: boolean;
    onPress: () => void;
    onMenu: () => void;
};

export function PartyRow({ party, balance, lastLabel, hidden, isLast = false, onPress, onMenu }: Props) {
    const { t } = useTranslation("party");
    const initials = partyInitials(party.name);

    return (
        <Pressable
            accessibilityRole="button"
            onPress={onPress}
            onLongPress={onMenu}
            className={cn(
                "mx-4 min-h-[68px] flex-row items-center gap-2.5 border-x border-b border-border-clr bg-white px-3 py-2.5 active:bg-page-bg",
                isLast && "rounded-b-brand-16",
            )}>
            <View className="h-10 w-10 items-center justify-center rounded-brand-12 bg-primary-tint">
                <Text className="font-jakarta-bold text-xs text-primary">{initials}</Text>
            </View>
            <View className="min-w-0 flex-1">
                <View className="flex-row items-center gap-1.5">
                    <Text numberOfLines={1} className="shrink font-jakarta-semibold text-[13px] text-text-dark">
                        {party.name}
                    </Text>
                    <PartyRoleChip role={party.role} />
                </View>
                <Text numberOfLines={1} className="mt-0.5 font-jakarta text-[11px] text-text-secondary-muted">
                    {party.phone ?? t("noNumber")} · {lastLabel}
                </Text>
            </View>
            <BalanceText value={balance} hidden={hidden} />
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("list.optionsA11y")}
                onPress={onMenu}
                hitSlop={8}
                className="h-9 w-8 items-center justify-center rounded-brand-8 active:bg-page-bg">
                <SymbolView
                    name={{ ios: "ellipsis", android: "more_vert", web: "more_vert" }}
                    size={18}
                    tintColor={colors["text-secondary-muted"]}
                />
            </Pressable>
        </Pressable>
    );
}
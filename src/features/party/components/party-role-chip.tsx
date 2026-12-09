// nativeApp\src\features\party\components\party-role-chip.tsx

import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";

import { partyRoleLabel } from "@/features/party/lib/party";

/** Small neutral pill with the party's role. Renders nothing when the party has no role. */
export function PartyRoleChip({ role }: { role?: string }) {
    useTranslation("party"); // re-render when the language changes (preset labels are translated)
    if (!role) return null;
    return (
        <View className="shrink rounded-full bg-surface-muted px-2 py-0.5">
            <Text numberOfLines={1} className="font-jakarta-semibold text-[10px] text-text-secondary">
                {partyRoleLabel(role)}
            </Text>
        </View>
    );
}

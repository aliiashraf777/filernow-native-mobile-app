// nativeApp\src\features\more\components\account-card.tsx

import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";

import { maskPhone } from "@/features/auth/lib/phone";
import type { BusinessType } from "@/features/business/data/business-options";
import { partyInitials } from "@/features/party/lib/party";

type Props = { name: string; type: BusinessType; phone: string | null; email?: string | null };

/**
 * The account at a glance on top of More, in the filled box look (docs/color-system.md): the business initials
 * on a white circle, the business name, the masked number, the email when one is linked, and the business type chip.
 */
export function AccountCard({ name, type, phone, email }: Props) {
    const { t } = useTranslation("business");
    const typeLabel = t(`types.${type}.label`);
    return (
        <View accessible className="flex-row items-center gap-3 rounded-brand-16 border border-border-clr bg-page-bg p-3">
            <View className="h-14 w-14 items-center justify-center rounded-full border border-border-clr bg-white">
                <Text className="font-jakarta-bold text-lg text-primary">{partyInitials(name)}</Text>
            </View>
            <View className="min-w-0 flex-1 gap-0.5">
                <Text numberOfLines={1} className="font-jakarta-bold text-base text-text-dark">
                    {name}
                </Text>
                {phone ? <Text className="font-jakarta text-xs text-text-secondary-muted">{maskPhone(phone)}</Text> : null}
                {email ? (
                    <Text numberOfLines={1} className="font-jakarta text-xs text-text-secondary-muted">
                        {email}
                    </Text>
                ) : null}
            </View>
            <View className="rounded-full border border-border-clr bg-white px-2.5 py-1">
                <Text className="font-jakarta-semibold text-[11px] text-text-secondary">{typeLabel}</Text>
            </View>
        </View>
    );
}

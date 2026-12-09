// nativeApp\src\features\party\components\party-activity-summary.tsx

import { Info } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { pkr } from "@/features/khata/lib/debt";
import { cn } from "@/lib/cn";

type Props = { received: number; paid: number };

/** Daily money totals with this party. Informational: the balance comes from the Ledger only. */
export function PartyActivitySummary({ received, paid }: Props) {
    const { t } = useTranslation("party", { keyPrefix: "activity" });
    return (
        <View className="mx-4 mt-3 overflow-hidden rounded-brand-12 border border-border-clr bg-white">
            <View className="flex-row">
                <Total label={t("received")} value={pkr(received)} tone="text-success" />
                <Total label={t("paid")} value={pkr(paid)} tone="text-danger" last />
            </View>
            <View className="flex-row items-start gap-2 border-t border-border-clr bg-page-bg px-3 py-2">
                <Icon icon={Info} size={13} color="text-secondary-muted" />
                <Text className="flex-1 font-jakarta text-[11px] leading-4 text-text-secondary-muted">{t("note")}</Text>
            </View>
        </View>
    );
}

function Total({ label, value, tone, last }: { label: string; value: string; tone: string; last?: boolean }) {
    return (
        <View className={cn("flex-1 p-3", !last && "border-e border-border-clr")}>
            <Text className="font-jakarta text-[11px] text-text-secondary-muted">{label}</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit className={cn("mt-0.5 font-jakarta-extrabold text-base", tone)}>
                {value}
            </Text>
        </View>
    );
}

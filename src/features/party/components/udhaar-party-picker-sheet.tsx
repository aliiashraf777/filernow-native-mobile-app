import { ChevronRight, Plus, Search, UserRound } from "lucide-react-native";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Input } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import type { IParty } from "@/features/khata/types/types";
import { cn } from "@/lib/cn";

type Props = {
    visible: boolean;
    parties: IParty[];
    onSelectParty: (id: string) => void;
    onAddParty: () => void;
    onClose: () => void;
};

export function UdhaarPartyPickerSheet({ visible, parties, onSelectParty, onAddParty, onClose }: Props) {
    const { t } = useTranslation(["khata", "party"]);
    const [query, setQuery] = useState("");
    const normalizedQuery = query.trim().toLocaleLowerCase();
    const filteredParties = useMemo(
        () =>
            parties.filter((party) =>
                `${party.name} ${party.phone ?? ""} ${t(`party:types.${party.type}`)}`.toLocaleLowerCase().includes(normalizedQuery),
            ),
        [parties, normalizedQuery, t],
    );

    const close = () => {
        setQuery("");
        onClose();
    };

    const selectParty = (id: string) => {
        setQuery("");
        onSelectParty(id);
    };

    const addParty = () => {
        setQuery("");
        onAddParty();
    };

    return (
        <BottomSheet
            visible={visible}
            onClose={close}
            heightRatio={0.85}
            title={t("udhaar.picker.title")}
            subtitle={t("udhaar.picker.subtitle")}
            footer={
                <Pressable
                    accessibilityRole="button"
                    onPress={addParty}
                    className="min-h-12 flex-row items-center gap-3 rounded-brand-12 border border-primary/20 bg-primary-tint px-3 active:opacity-80">
                    <View className="h-8 w-8 items-center justify-center rounded-brand-8 bg-white">
                        <Icon icon={Plus} size={17} color="primary" strokeWidth={2.5} />
                    </View>
                    <Text className="flex-1 font-jakarta-bold text-sm text-primary">{t("udhaar.picker.new")}</Text>
                    <Icon icon={ChevronRight} size={17} color="primary" />
                </Pressable>
            }>
            <View className="mb-4">
                <Input
                    icon={{ ios: "magnifyingglass", android: "search", web: "search" }}
                    placeholder={t("udhaar.picker.search")}
                    value={query}
                    onChangeText={setQuery}
                    autoCorrect={false}
                    returnKeyType="search"
                />
            </View>

            <View className="mb-2 flex-row items-center justify-between">
                <Text className="font-jakarta-bold text-xs text-text-dark">{t("udhaar.picker.listTitle")}</Text>
                <View className="min-w-7 items-center rounded-full bg-page-bg px-2 py-1">
                    <Text className="font-jakarta-semibold text-[10px] text-text-secondary">{filteredParties.length}</Text>
                </View>
            </View>

            {filteredParties.length ? (
                <View className="gap-2">
                    {filteredParties.map((party) => {
                        const initials = party.name
                            .split(/\s+/)
                            .filter(Boolean)
                            .map((word) => word[0])
                            .slice(0, 2)
                            .join("")
                            .toLocaleUpperCase();
                        return (
                            <Pressable
                                key={party.id}
                                accessibilityRole="button"
                                accessibilityLabel={`${party.name}, ${t(`party:types.${party.type}`)}`}
                                onPress={() => selectParty(party.id)}
                                className="min-h-[64px] flex-row items-center gap-3 rounded-brand-12 border border-border-clr bg-white px-3 py-2.5 active:bg-page-bg">
                                <View className="h-10 w-10 items-center justify-center rounded-brand-12 bg-primary-tint">
                                    {initials ? (
                                        <Text className="font-jakarta-bold text-xs text-primary">{initials}</Text>
                                    ) : (
                                        <Icon icon={UserRound} size={18} color="primary" />
                                    )}
                                </View>
                                <View className="min-w-0 flex-1">
                                    <Text numberOfLines={1} className="font-jakarta-semibold text-sm text-text-dark">
                                        {party.name}
                                    </Text>
                                    <Text numberOfLines={1} className="mt-0.5 font-jakarta text-xs text-text-secondary-muted">
                                        {party.phone || t("party:noNumber")}
                                    </Text>
                                </View>
                                <View className={cn("rounded-full px-2 py-1", party.type === "customer" ? "bg-success-bg" : "bg-info-bg")}>
                                    <Text className={cn("font-jakarta-semibold text-[10px]", party.type === "customer" ? "text-success" : "text-info")}>
                                        {t(`party:types.${party.type}`)}
                                    </Text>
                                </View>
                                <Icon icon={ChevronRight} size={16} color="text-secondary-muter" />
                            </Pressable>
                        );
                    })}
                </View>
            ) : (
                <View className="items-center rounded-brand-12 border border-dashed border-border-clr bg-white px-4 py-6">
                    <View className="mb-2 h-9 w-9 items-center justify-center rounded-full bg-page-bg">
                        <Icon icon={Search} size={17} color="text-secondary-muted" />
                    </View>
                    <Text className="text-center font-jakarta-medium text-xs text-text-secondary-muted">
                        {t("udhaar.picker.noResults")}
                    </Text>
                </View>
            )}
        </BottomSheet>
    );
}

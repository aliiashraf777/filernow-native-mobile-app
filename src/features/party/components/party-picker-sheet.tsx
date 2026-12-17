// nativeApp\src\features\party\components\party-picker-sheet.tsx

import { Check, ChevronRight, Contact, History, Plus, Search, UserRound, UserRoundX } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { ChipGroup } from "@/components/ui/chip-group";
import { Input } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { PaginationBar } from "@/features/khata/components/pagination-bar";
import { useBusinessData } from "@/features/khata/hooks/use-business-data";
import { PAGE_SIZE, usePagedList } from "@/features/khata/hooks/use-paged-list";
import { type IParty, PARTY_TYPES, type PartyType } from "@/features/khata/types/types";
import { PartyRoleChip } from "@/features/party/components/party-role-chip";
import { partyInitials, partyRoleLabel, recentPartyIds } from "@/features/party/lib/party";
import { cn } from "@/lib/cn";

const RECENT_COUNT = 3;
type TypeFilter = "all" | PartyType;
const TYPE_FILTERS: TypeFilter[] = ["all", ...PARTY_TYPES];
/** Type chip colours: customers green, suppliers blue, partners amber. */
const TYPE_CHIP: Record<PartyType, { bg: string; text: string }> = {
    customer: { bg: "bg-success-bg", text: "text-success" },
    supplier: { bg: "bg-info-bg", text: "text-info" },
    partner: { bg: "bg-warning-bg", text: "text-warning" },
};

type RowProps = { party: IParty; selected: boolean; onPress: () => void };

function PartyPickRow({ party, selected, onPress }: RowProps) {
    const { t } = useTranslation("party");
    const initials = partyInitials(party.name);
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`${party.name}, ${t(`types.${party.type}`)}`}
            onPress={onPress}
            className={cn(
                "min-h-[64px] flex-row items-center gap-3 rounded-brand-12 border px-3 py-2.5 active:bg-page-bg",
                selected ? "border-primary/25 bg-primary-tint" : "border-border-clr bg-white",
            )}>
            <View className="h-10 w-10 items-center justify-center rounded-brand-12 bg-primary-tint">
                {initials ? (
                    <Text className="font-jakarta-bold text-xs text-primary">{initials}</Text>
                ) : (
                    <Icon icon={UserRound} size={18} color="primary" />
                )}
            </View>
            <View className="min-w-0 flex-1">
                <View className="flex-row items-center gap-1.5">
                    <Text numberOfLines={1} className="shrink font-jakarta-semibold text-sm text-text-dark">
                        {party.name}
                    </Text>
                    <PartyRoleChip role={party.role} />
                </View>
                <Text numberOfLines={1} className="mt-0.5 font-jakarta text-xs text-text-secondary-muted">
                    {party.phone || t("noNumber")}
                </Text>
            </View>
            <View className={cn("rounded-full px-2 py-1", TYPE_CHIP[party.type].bg)}>
                <Text className={cn("font-jakarta-semibold text-[10px]", TYPE_CHIP[party.type].text)}>
                    {t(`types.${party.type}`)}
                </Text>
            </View>
            <Icon icon={selected ? Check : ChevronRight} size={16} color={selected ? "primary" : "text-secondary-muter"} />
        </Pressable>
    );
}

type Props = {
    visible: boolean;
    onClose: () => void;
    /** Gets null when the user picks "No party" (only offered with allowNone). */
    onSelect: (party: IParty | null) => void;
    /** Shows "Add a new party" when given (left out when the picker is only a filter). */
    onAddParty?: () => void;
    /** Shows "Import from contacts" when given. */
    onImportContacts?: () => void;
    selectedId?: string;
    /** Type chip selected on open. The user can still switch to any type. */
    initialType?: TypeFilter;
    allowNone?: boolean;
    /** Label of the "No party" row, e.g. "All parties" when the picker is a filter. */
    noneLabel?: string;
    title?: string;
    subtitle?: string;
};

/**
 * The one party picker for the whole app (Udhaar, Daily, later Business): search, recents, type filter,
 * add a new party and import from contacts. Reads parties through useBusinessData so demo and live stay apart.
 */
export function PartyPickerSheet({
    visible,
    onClose,
    onSelect,
    onAddParty,
    onImportContacts,
    selectedId,
    initialType = "all",
    allowNone = false,
    noneLabel,
    title,
    subtitle,
}: Props) {
    const { t } = useTranslation("party", { keyPrefix: "picker" });
    const { t: tp } = useTranslation("party");
    const { parties, entries } = useBusinessData();
    const [query, setQuery] = useState("");
    const [type, setType] = useState<TypeFilter>(initialType);

    // fresh search and filter every time the sheet opens
    const [wasVisible, setWasVisible] = useState(visible);
    if (visible !== wasVisible) {
        setWasVisible(visible);
        if (visible) {
            setQuery("");
            setType(initialType);
        }
    }

    const normalizedQuery = query.trim().toLocaleLowerCase();
    const filtered = parties.filter(
        (party) =>
            (type === "all" || party.type === type) &&
            `${party.name} ${party.phone ?? ""} ${partyRoleLabel(party.role)}`.toLocaleLowerCase().includes(normalizedQuery),
    );
    const byId = new Map(parties.map((party) => [party.id, party]));
    const recents = recentPartyIds(entries, RECENT_COUNT)
        .map((id) => byId.get(id))
        .filter((party): party is IParty => party !== undefined);
    const showRecents = !normalizedQuery && type === "all" && recents.length > 0 && parties.length > RECENT_COUNT;
    const { page, setPage, pageRows } = usePagedList(filtered, PAGE_SIZE, `${type}|${normalizedQuery}`);

    return (
        <BottomSheet
            visible={visible}
            onClose={onClose}
            heightRatio={0.85}
            title={title ?? t("title")}
            subtitle={subtitle ?? t("subtitle")}
            footer={
                onImportContacts || onAddParty ? (
                    <View className="gap-2">
                        {onImportContacts ? (
                            <Pressable
                                accessibilityRole="button"
                                onPress={onImportContacts}
                                className="min-h-11 flex-row items-center gap-3 rounded-brand-12 border border-border-clr bg-white px-3 active:bg-page-bg">
                                <Icon icon={Contact} size={17} color="text-secondary" />
                                <Text className="flex-1 font-jakarta-semibold text-sm text-text-secondary">{t("importContacts")}</Text>
                                <Icon icon={ChevronRight} size={16} color="text-secondary-muter" />
                            </Pressable>
                        ) : null}
                        {onAddParty ? (
                            <Pressable
                                accessibilityRole="button"
                                onPress={onAddParty}
                                className="min-h-12 flex-row items-center gap-3 rounded-brand-12 border border-primary/20 bg-primary-tint px-3 active:opacity-80">
                                <View className="h-8 w-8 items-center justify-center rounded-brand-8 bg-white">
                                    <Icon icon={Plus} size={17} color="primary" strokeWidth={2.5} />
                                </View>
                                <Text className="flex-1 font-jakarta-bold text-sm text-primary">{t("new")}</Text>
                                <Icon icon={ChevronRight} size={17} color="primary" />
                            </Pressable>
                        ) : null}
                    </View>
                ) : undefined
            }>
            <View className="mb-3">
                <Input
                    icon={{ ios: "magnifyingglass", android: "search", web: "search" }}
                    placeholder={t("search")}
                    value={query}
                    onChangeText={setQuery}
                    autoCorrect={false}
                    returnKeyType="search"
                />
            </View>
            <View className="mb-4">
                <ChipGroup
                    scroll
                    options={TYPE_FILTERS.map((value) => ({ value, label: tp(`typesPlural.${value}`) }))}
                    value={type}
                    onChange={(value) => setType(value as TypeFilter)}
                />
            </View>

            {allowNone ? (
                <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: !selectedId }}
                    onPress={() => onSelect(null)}
                    className={cn(
                        "mb-4 min-h-12 flex-row items-center gap-3 rounded-brand-12 border px-3 active:bg-page-bg",
                        !selectedId ? "border-primary/25 bg-primary-tint" : "border-border-clr bg-white",
                    )}>
                    <Icon icon={UserRoundX} size={17} color="text-secondary-muted" />
                    <Text className="flex-1 font-jakarta-semibold text-sm text-text-secondary">{noneLabel ?? t("none")}</Text>
                    {!selectedId ? <Icon icon={Check} size={16} color="primary" /> : null}
                </Pressable>
            ) : null}

            {showRecents ? (
                <View className="mb-4">
                    <View className="mb-2 flex-row items-center gap-1.5">
                        <Icon icon={History} size={13} color="text-secondary-muted" />
                        <Text className="font-jakarta-bold text-xs text-text-dark">{t("recent")}</Text>
                    </View>
                    <View className="gap-2">
                        {recents.map((party) => (
                            <PartyPickRow
                                key={party.id}
                                party={party}
                                selected={party.id === selectedId}
                                onPress={() => onSelect(party)}
                            />
                        ))}
                    </View>
                </View>
            ) : null}

            <View className="mb-2 flex-row items-center justify-between">
                <Text className="font-jakarta-bold text-xs text-text-dark">{t("listTitle")}</Text>
                <View className="min-w-7 items-center rounded-full bg-page-bg px-2 py-1">
                    <Text className="font-jakarta-semibold text-[10px] text-text-secondary">{filtered.length}</Text>
                </View>
            </View>

            {filtered.length ? (
                <View className="gap-2">
                    {pageRows.map((party) => (
                        <PartyPickRow
                            key={party.id}
                            party={party}
                            selected={party.id === selectedId}
                            onPress={() => onSelect(party)}
                        />
                    ))}
                    <PaginationBar page={page} pageSize={PAGE_SIZE} total={filtered.length} onChange={setPage} />
                </View>
            ) : (
                <View className="items-center rounded-brand-12 border border-dashed border-border-clr bg-white px-4 py-6">
                    <View className="mb-2 h-9 w-9 items-center justify-center rounded-full bg-page-bg">
                        <Icon icon={Search} size={17} color="text-secondary-muted" />
                    </View>
                    <Text className="text-center font-jakarta-medium text-xs text-text-secondary-muted">
                        {parties.length || !onAddParty ? t("noResults") : t("empty")}
                    </Text>
                </View>
            )}
        </BottomSheet>
    );
}

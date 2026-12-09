// nativeApp\src\features\party\components\contacts-import-sheet.tsx

import { Contact, ContactField, getPermissionsAsync, requestPermissionsAsync } from "expo-contacts";
import { Check, Contact as ContactIcon, Lock, Settings } from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Linking, Pressable, Text, View } from "react-native";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Field, FormButton, Input } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { suspendLockWhile } from "@/features/app-lock/lib/lock-suspension";
import { PaginationBar } from "@/features/khata/components/pagination-bar";
import { useBusinessData } from "@/features/khata/hooks/use-business-data";
import { PAGE_SIZE, usePagedList } from "@/features/khata/hooks/use-paged-list";
import type { PartyType } from "@/features/khata/types/types";
import { PartyTypeToggle } from "@/features/party/components/party-type-toggle";
import { type ContactChoice, contactChoices } from "@/features/party/lib/party-contacts";
import { cn } from "@/lib/cn";
import { colors } from "@/theme/tokens";

const FIELDS = [ContactField.FULL_NAME, ContactField.PHONES] as const;
type Stage = "checking" | "rationale" | "denied" | "loading" | "list" | "failed";

type RowProps = { row: ContactChoice; selected: boolean; onToggle: () => void };

function ContactRow({ row, selected, onToggle }: RowProps) {
    const { t } = useTranslation("party", { keyPrefix: "contacts" });
    return (
        <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: selected, disabled: row.exists }}
            disabled={row.exists}
            onPress={onToggle}
            className={cn(
                "min-h-14 flex-row items-center gap-3 rounded-brand-12 border px-3 py-2",
                selected ? "border-primary/25 bg-primary-tint" : "border-border-clr bg-white",
                row.exists && "opacity-50",
            )}>
            <View className={cn("h-5 w-5 items-center justify-center rounded-brand-8 border", selected ? "border-primary bg-primary" : "border-border-strong bg-white")}>
                {selected ? <Icon icon={Check} size={13} color="surface" strokeWidth={3} /> : null}
            </View>
            <View className="min-w-0 flex-1">
                <Text numberOfLines={1} className="font-jakarta-semibold text-sm text-text-dark">{row.name}</Text>
                <Text numberOfLines={1} className="font-jakarta text-xs text-text-secondary-muted">
                    {row.phone}
                    {row.exists ? ` · ${t("alreadyAdded")}` : ""}
                </Text>
            </View>
        </Pressable>
    );
}

type Props = {
    visible: boolean;
    defaultType?: PartyType;
    onClose: () => void;
    /** Hands the picked contacts to the bulk preview. */
    onReview: (rows: ContactChoice[], type: PartyType) => void;
};

/**
 * P10 contacts import: explain first, then the system prompt, an Open settings state when denied,
 * and a searchable multi-select list (one number per contact, existing numbers greyed out).
 * Nothing is saved here: the selection goes through the bulk preview and addParties.
 */
export function ContactsImportSheet({ visible, defaultType = "customer", onClose, onReview }: Props) {
    const { t } = useTranslation("party", { keyPrefix: "contacts" });
    const { parties } = useBusinessData();
    const [stage, setStage] = useState<Stage>("checking");
    const [contacts, setContacts] = useState<ContactChoice[]>([]);
    const [selected, setSelected] = useState<Set<string>>(() => new Set());
    const [query, setQuery] = useState("");
    const [type, setType] = useState<PartyType>(defaultType);

    const [wasVisible, setWasVisible] = useState(visible);
    if (visible !== wasVisible) {
        setWasVisible(visible);
        if (visible) {
            setStage("checking");
            setSelected(new Set());
            setQuery("");
            setType(defaultType);
        }
    }

    const load = async () => {
        setStage("loading");
        try {
            const raw = await Contact.getAllDetails(FIELDS);
            setContacts(contactChoices(raw.map((c) => ({ id: c.id, fullName: c.fullName, phones: c.phones })), parties));
            setStage("list");
        } catch (e) {
            console.warn("contacts load failed", e);
            setStage("failed");
        }
    };

    // the permission state lives in the OS, so it is read when the sheet opens
    useEffect(() => {
        if (!visible || stage !== "checking") return;
        let alive = true;
        getPermissionsAsync()
            .then((res) => {
                if (!alive) return;
                if (res.granted) void load();
                else setStage(res.canAskAgain ? "rationale" : "denied");
            })
            .catch(() => alive && setStage("rationale"));
        return () => {
            alive = false;
        };
        // load reads the latest parties; re-running on its identity would reload on every render
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [visible, stage]);

    const ask = async () => {
        // the system dialog can background the app: pause the PIN auto-lock meanwhile
        const res = await suspendLockWhile(() => requestPermissionsAsync());
        if (res.granted) await load();
        else setStage("denied");
    };

    const k = query.trim().toLocaleLowerCase();
    const shown = useMemo(
        () => (k ? contacts.filter((c) => `${c.name} ${c.phone}`.toLocaleLowerCase().includes(k)) : contacts),
        [contacts, k],
    );
    const { page, setPage, pageRows } = usePagedList(shown, PAGE_SIZE, k);
    const toggle = (id: string) =>
        setSelected((cur) => {
            const next = new Set(cur);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    const picked = contacts.filter((c) => selected.has(c.id));

    const footer =
        stage === "list" ? (
            <FormButton
                label={picked.length ? t("review", { count: picked.length }) : t("pickSome")}
                disabled={picked.length === 0}
                onPress={() => onReview(picked, type)}
            />
        ) : stage === "rationale" ? (
            <FormButton label={t("allow")} onPress={ask} />
        ) : stage === "denied" ? (
            <FormButton label={t("openSettings")} onPress={() => void Linking.openSettings()} />
        ) : undefined;

    return (
        <BottomSheet visible={visible} onClose={onClose} heightRatio={0.85} title={t("title")} subtitle={t("subtitle")} footer={footer}>
            {stage === "checking" || stage === "loading" ? (
                <View className="items-center py-10">
                    <ActivityIndicator color={colors.primary} />
                    <Text className="mt-3 font-jakarta text-xs text-text-secondary-muted">{t("loading")}</Text>
                </View>
            ) : stage === "rationale" || stage === "denied" || stage === "failed" ? (
                <View className="items-center rounded-brand-12 border border-border-clr bg-page-bg px-4 py-6">
                    <View className="mb-3 h-12 w-12 items-center justify-center rounded-full bg-primary-tint">
                        <Icon icon={stage === "rationale" ? ContactIcon : stage === "denied" ? Settings : Lock} size={22} color="primary" />
                    </View>
                    <Text className="text-center font-jakarta-bold text-sm text-text-dark">{t(`${stage}Title`)}</Text>
                    <Text className="mt-2 text-center font-jakarta text-xs leading-5 text-text-secondary">{t(`${stage}Body`)}</Text>
                </View>
            ) : (
                <>
                    <Field label={t("typeAll")}>
                        <PartyTypeToggle value={type} onChange={setType} />
                    </Field>
                    <View className="mb-3">
                        <Input
                            icon={{ ios: "magnifyingglass", android: "search", web: "search" }}
                            placeholder={t("search", { count: contacts.length })}
                            value={query}
                            onChangeText={setQuery}
                            autoCorrect={false}
                        />
                    </View>
                    {shown.length ? (
                        <View className="gap-2">
                            {pageRows.map((row) => (
                                <ContactRow key={row.id} row={row} selected={selected.has(row.id)} onToggle={() => toggle(row.id)} />
                            ))}
                            <PaginationBar page={page} pageSize={PAGE_SIZE} total={shown.length} onChange={setPage} />
                        </View>
                    ) : (
                        <Text className="py-6 text-center font-jakarta text-xs text-text-secondary-muted">
                            {contacts.length ? t("noMatch") : t("none")}
                        </Text>
                    )}
                </>
            )}
        </BottomSheet>
    );
}

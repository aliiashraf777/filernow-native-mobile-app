// nativeApp\src\features\party\components\party-form-sheet.tsx

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { ChipGroup } from "@/components/ui/chip-group";
import { Field, FormButton, Input } from "@/components/ui/form";
import {
    type IParty,
    type NewParty,
    PARTY_ADDRESS_MAX,
    PARTY_ROLE_DEFAULT_TYPE,
    PARTY_ROLE_MAX,
    PARTY_ROLE_PRESETS,
    type PartyType,
} from "@/features/khata/types/types";
import { PartyTypeToggle } from "@/features/party/components/party-type-toggle";
import { isRolePreset } from "@/features/party/lib/party";
import { type PartyFormErrorKey, type PartyFormValues, partySchema } from "@/features/party/schemas";

type Props = {
    visible: boolean;
    party?: IParty; // pass to switch into EDIT mode
    defaultType?: PartyType;
    onClose: () => void;
    onSaved: (v: NewParty) => void;
};

const initialValues = (party: IParty | undefined, defaultType: PartyType): PartyFormValues => {
    const preset = isRolePreset(party?.role) ? party.role : party?.role ? "other" : "";
    return {
        name: party?.name ?? "",
        phone: party?.phone ?? "",
        type: party?.type ?? defaultType,
        rolePreset: preset,
        roleCustom: preset === "other" && party?.role !== "other" ? (party?.role ?? "") : "",
        address: party?.address ?? "",
    };
};

/**
 * Add or edit a party. A fresh form is mounted every time the sheet opens (keyed by party id and open count),
 * so the fields start from the party without a reset effect (closes TECH-DEBT N9).
 */
export function PartyFormSheet(props: Props) {
    const [openCount, setOpenCount] = useState(0);
    const [wasVisible, setWasVisible] = useState(props.visible);
    if (props.visible !== wasVisible) {
        setWasVisible(props.visible);
        if (props.visible) setOpenCount((n) => n + 1);
    }
    return <PartyFormBody key={`${props.party?.id ?? "new"}:${openCount}`} {...props} />;
}

function PartyFormBody({ visible, party, defaultType = "customer", onClose, onSaved }: Props) {
    const { t } = useTranslation("party");
    const errorText = (message?: string) => (message ? t(message as PartyFormErrorKey) : undefined);
    const { control, handleSubmit, setValue, formState: { errors } } = useForm<PartyFormValues>({
        resolver: zodResolver(partySchema),
        defaultValues: initialValues(party, defaultType),
    });
    const rolePreset = useWatch({ control, name: "rolePreset" });

    const submit = (v: PartyFormValues) => {
        const role = v.rolePreset === "other" ? v.roleCustom || "other" : v.rolePreset || undefined;
        onSaved({ name: v.name, phone: v.phone || undefined, type: v.type, role, address: v.address || undefined });
        onClose();
    };

    return (
        <BottomSheet
            visible={visible}
            onClose={onClose}
            heightRatio={0.85}
            title={party ? t("form.editTitle") : t("form.addTitle")}
            subtitle={t("form.subtitle")}
            footer={
                <FormButton
                    label={party ? t("form.saveChanges") : t("form.save")}
                    onPress={handleSubmit(submit)}
                />
            }>
            <Field label={t("form.name")} required error={errorText(errors.name?.message)}>
                <Controller
                    control={control}
                    name="name"
                    render={({ field: { value, onChange, onBlur } }) => (
                        <Input
                            icon={{ ios: "person", android: "person", web: "person" }}
                            placeholder={t("form.namePlaceholder")}
                            value={value}
                            onChangeText={onChange}
                            onBlur={onBlur}
                            autoCorrect={false}
                        />
                    )}
                />
            </Field>

            <Field
                label={t("form.phone")}
                hint={t("form.phoneHint")}
                error={errorText(errors.phone?.message)}>
                <Controller
                    control={control}
                    name="phone"
                    render={({ field: { value, onChange, onBlur } }) => (
                        <Input
                            icon={{ ios: "phone", android: "call", web: "call" }}
                            placeholder={t("form.phonePlaceholder")}
                            keyboardType="phone-pad"
                            value={value ?? ""}
                            onChangeText={onChange}
                            onBlur={onBlur}
                        />
                    )}
                />
            </Field>

            <Field label={t("form.role")} hint={t("form.roleHint")} error={errorText(errors.roleCustom?.message)}>
                <Controller
                    control={control}
                    name="rolePreset"
                    render={({ field: { value, onChange } }) => (
                        <ChipGroup
                            scroll
                            options={PARTY_ROLE_PRESETS.map((key) => ({ value: key, label: t(`roles.${key}`) }))}
                            value={value}
                            onChange={(next) => {
                                // tapping the selected chip clears the role
                                const cleared = next === value;
                                onChange(cleared ? "" : next);
                                if (!cleared && isRolePreset(next) && next !== "other") setValue("type", PARTY_ROLE_DEFAULT_TYPE[next]);
                            }}
                        />
                    )}
                />
                {rolePreset === "other" ? (
                    <View className="mt-2">
                        <Controller
                            control={control}
                            name="roleCustom"
                            render={({ field: { value, onChange, onBlur } }) => (
                                <Input
                                    accessibilityLabel={t("form.roleCustom")}
                                    placeholder={t("form.roleCustomPlaceholder")}
                                    value={value}
                                    onChangeText={onChange}
                                    onBlur={onBlur}
                                    maxLength={PARTY_ROLE_MAX}
                                />
                            )}
                        />
                    </View>
                ) : null}
            </Field>

            <Field label={t("form.type")}>
                <Controller
                    control={control}
                    name="type"
                    render={({ field: { value, onChange } }) => (
                        <PartyTypeToggle value={value} onChange={onChange} showHints />
                    )}
                />
            </Field>

            <Field label={t("form.address")} hint={t("form.addressHint")} error={errorText(errors.address?.message)}>
                <Controller
                    control={control}
                    name="address"
                    render={({ field: { value, onChange, onBlur } }) => (
                        <Input
                            icon={{ ios: "mappin.and.ellipse", android: "location_on", web: "location_on" }}
                            placeholder={t("form.addressPlaceholder")}
                            value={value}
                            onChangeText={onChange}
                            onBlur={onBlur}
                            maxLength={PARTY_ADDRESS_MAX}
                        />
                    )}
                />
            </Field>
        </BottomSheet>
    );
}

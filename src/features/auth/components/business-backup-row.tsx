// nativeApp\src\features\auth\components\business-backup-row.tsx

import { CircleCheck } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { BusinessIcon } from "@/features/business/components/business-icon";
import { BUSINESS_TYPES, type IBusiness } from "@/features/business/data/business-options";
import { businessName } from "@/features/business/lib/business-name";
import { DeliverOptions } from "@/features/khata/components/deliver-options";
import { useKhataBackup } from "@/features/khata/hooks/use-khata-backup";
import type { DeliverMode } from "@/features/khata/lib/export-file";
import { cn } from "@/lib/cn";

/** Latin letters and digits of a name for the file name; other scripts fall back to the business id. */
const fileTagOf = (name: string, id: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || id;

/** One business in "Back up first": its record count, Back up, then the same Save or Share choices as export, inline. */
export function BusinessBackupRow({ business }: { business: IBusiness }) {
    const { t } = useTranslation("auth", { keyPrefix: "logout" });
    const name = businessName(business);
    const { isEmpty, recordCount, writeBackup } = useKhataBackup(business.id, fileTagOf(name, business.id));
    const [open, setOpen] = useState(false);
    const [done, setDone] = useState(false);

    const pick = async (mode: DeliverMode) => {
        setOpen(false);
        const result = await writeBackup(mode);
        if (result === "saved" || result === "shared") setDone(true);
    };

    return (
        <View className={cn("rounded-brand-12 border bg-white p-3", open ? "border-primary/25" : "border-border-clr")}>
            <View className="flex-row items-center gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-brand-12" style={{ backgroundColor: BUSINESS_TYPES[business.type].tint }}>
                    <BusinessIcon type={business.type} size={22} />
                </View>
                <View className="min-w-0 flex-1">
                    <Text numberOfLines={1} className="font-jakarta-semibold text-sm text-text-dark">
                        {name}
                    </Text>
                    <Text className="mt-0.5 font-jakarta text-[11px] text-text-secondary-muted">
                        {isEmpty ? t("backupEmpty") : t("records", { count: recordCount })}
                    </Text>
                </View>
                {done ? (
                    <View className="flex-row items-center gap-1">
                        <Icon icon={CircleCheck} size={15} color="success" />
                        <Text className="font-jakarta-semibold text-[11px] text-success">{t("backedUp")}</Text>
                    </View>
                ) : (
                    <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ disabled: isEmpty, expanded: open }}
                        disabled={isEmpty}
                        onPress={() => setOpen((o) => !o)}
                        className={cn("min-h-9 justify-center rounded-brand-8 bg-primary-tint px-3 active:opacity-80", isEmpty && "opacity-40")}>
                        <Text className="font-jakarta-semibold text-xs text-primary">{t("backup")}</Text>
                    </Pressable>
                )}
            </View>
            {open ? (
                <View className="mt-3">
                    <DeliverOptions onPick={(mode) => void pick(mode)} />
                </View>
            ) : null}
        </View>
    );
}

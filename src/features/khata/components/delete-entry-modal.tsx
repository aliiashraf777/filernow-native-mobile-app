// nativeApp\src\features\khata\components\delete-entry-modal.tsx

import { useTranslation } from "react-i18next";

import { ConfirmModal } from "@/components/ui/confirm-modal";
import { useBusinessData } from "@/features/khata/hooks/use-business-data";
import { isSettlementOf, pkr } from "@/features/khata/lib/debt";
import type { IExpenseEntry } from "@/features/khata/types/types";

type Props = {
    /** The entry to delete; null hides the modal. */
    entry: IExpenseEntry | null;
    onClose: () => void;
    onConfirm: (entry: IExpenseEntry) => void;
};

/** Delete confirmation for Daily and Udhaar rows. Says so when the entry's udhaar settlement goes with it. */
export function DeleteEntryModal({ entry, onClose, onConfirm }: Props) {
    const { t } = useTranslation(["khata", "common"]);
    const { entries } = useBusinessData();
    const withSettlement = !!entry && entries.some((e) => e.kind === "debt" && isSettlementOf(e, entry.id));

    return (
        <ConfirmModal
            visible={entry !== null}
            title={t("deleteEntry.title")}
            message={
                entry ? [`${entry.subject} · ${pkr(entry.amount)}`, ...(withSettlement ? [t("deleteEntry.withSettlement")] : [])].join("\n") : ""
            }
            cancelLabel={t("common:actions.cancel")}
            confirmLabel={t("deleteEntry.confirm")}
            destructive
            onClose={onClose}
            onConfirm={() => {
                if (entry) onConfirm(entry);
                onClose();
            }}
        />
    );
}

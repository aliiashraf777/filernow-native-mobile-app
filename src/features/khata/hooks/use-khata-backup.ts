// nativeApp\src\features\khata\hooks\use-khata-backup.ts

import { useTranslation } from "react-i18next";

import { isEmptyBusinessKhata } from "@/features/business-khata/lib/business-khata-backup";
import { useBusinessKhataStore } from "@/features/business-khata/store/business-khata-store";
import { composeBusinessData } from "@/features/khata/hooks/use-business-data";
import { categoryKeyOf } from "@/features/khata/lib/category-key";
import { type DeliverMode, MIME, deliverFile } from "@/features/khata/lib/export-file";
import { buildBackup } from "@/features/khata/lib/khata-backup";
import { EMPTY_DEMO_DATA, EMPTY_LOCAL, EMPTY_REMOTE, useKhataStore } from "@/features/khata/store/khata-store";
import { localDate } from "@/lib/date-format";
import { toast } from "@/lib/toast";

/**
 * Backup of one business's Live records (Khata and Business Khata; demo data never goes in).
 * Used by the backup panel (active business) and by Sign out (every business of the account).
 * `fileTag` goes into the file name so several businesses don't overwrite each other.
 */
export function useKhataBackup(businessId: string, fileTag?: string) {
    const { t } = useTranslation("khata", { keyPrefix: "backup" });
    const local = useKhataStore((s) => s.data[businessId] ?? EMPTY_LOCAL);
    const remote = useKhataStore((s) => s.remote[businessId] ?? EMPTY_REMOTE);
    const categories = useKhataStore((s) => s.categories);
    const businessKhata = useBusinessKhataStore((s) => s.data[businessId]);
    const liveData = composeBusinessData("blank", EMPTY_DEMO_DATA, local, remote, categories);

    const businessRecords = businessKhata
        ? businessKhata.stockItems.length + businessKhata.bills.length + businessKhata.cashEntries.length
        : 0;
    /** What the user would call "records": entries, parties and Business Khata items. */
    const recordCount = liveData.entries.length + liveData.parties.length + businessRecords;
    /** Server categories don't count: every account gets the default ones, so alone they are nothing to save. */
    const isEmpty =
        recordCount + liveData.cards.length + local.categories.length === 0 &&
        (!businessKhata || isEmptyBusinessKhata(businessKhata));

    const writeBackup = async (mode: DeliverMode) => {
        if (isEmpty) return toast(t("nothing"));
        const backupCategories = [...liveData.categories];
        for (const pending of local.pendingEntries ?? []) {
            if (
                backupCategories.some(
                    (category) =>
                        categoryKeyOf(category.kind, category.label) ===
                        categoryKeyOf(pending.entry.kind, pending.categoryName),
                )
            ) {
                continue;
            }
            backupCategories.push({
                id: pending.entry.categoryId,
                label: pending.categoryName,
                kind: pending.entry.kind,
                color: pending.categoryColor,
            });
        }
        try {
            const result = await deliverFile(
                {
                    name: `khata-backup-${fileTag ? `${fileTag}-` : ""}${localDate()}.json`,
                    mime: MIME.json,
                    data: JSON.stringify(
                        buildBackup({
                            entries: liveData.entries,
                            categories: backupCategories,
                            cards: liveData.cards,
                            parties: liveData.parties,
                            entryPartyLinks: local.entryPartyLinks ?? {},
                            pendingEntries: (local.pendingEntries ?? []).map((pending) => ({
                                clientRequestId: pending.clientRequestId,
                                entryId: pending.entry.id,
                                categoryName: pending.categoryName,
                                categoryColor: pending.categoryColor,
                                serverId: pending.serverId,
                            })),
                            businessKhata,
                        }),
                    ),
                },
                mode,
            );
            if (result === "saved") toast.success(t("saved"));
            return result;
        } catch (e) {
            console.warn("backup failed", e);
            toast.error(t("failed"));
        }
    };

    return { isEmpty, recordCount, writeBackup };
}

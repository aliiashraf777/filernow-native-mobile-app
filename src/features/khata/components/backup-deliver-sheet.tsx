// nativeApp\src\features\khata\components\backup-deliver-sheet.tsx

import { useTranslation } from "react-i18next";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { DeliverOptions } from "@/features/khata/components/deliver-options";
import type { DeliverMode } from "@/features/khata/lib/export-file";

/** Where the backup file goes: the same Save to device, Share and folder choices as export. */
export function BackupDeliverSheet({ visible, onClose, onPick }: { visible: boolean; onClose: () => void; onPick: (mode: DeliverMode) => void }) {
    const { t } = useTranslation("khata", { keyPrefix: "backup" });
    return (
        <BottomSheet visible={visible} onClose={onClose} heightRatio={0.5} title={t("sheetTitle")} subtitle={t("sheetSubtitle")}>
            <DeliverOptions onPick={onPick} />
        </BottomSheet>
    );
}

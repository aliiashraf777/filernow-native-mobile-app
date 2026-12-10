// nativeApp\src\features\party\components\contacts-import-flow.tsx

import { useRef, useState } from "react";

import { useBusinessData } from "@/features/khata/hooks/use-business-data";
import { useKhataStore } from "@/features/khata/store/khata-store";
import type { PartyType } from "@/features/khata/types/types";
import { BulkPartySheet } from "@/features/party/components/bulk-party-sheet";
import { ContactsImportSheet } from "@/features/party/components/contacts-import-sheet";
import { contactsToBulkText } from "@/features/party/lib/party-contacts";
import { afterSheetClose } from "@/lib/sheet-swap";

type Props = {
    visible: boolean;
    defaultType?: PartyType;
    /** Runs once the whole flow is done; added = parties saved (0 when cancelled). */
    onClose: (added: number) => void;
};

/** Contacts list, then the shared bulk preview, then addParties. onClose runs once the whole flow is done. */
export function ContactsImportFlow({ visible, defaultType = "customer", onClose }: Props) {
    const { parties } = useBusinessData();
    const addParties = useKhataStore((s) => s.addParties);
    const [review, setReview] = useState<{ text: string; type: PartyType } | null>(null);
    // set by onImport and read in onClose of the same press (event handlers only, never in render)
    const added = useRef(0);
    // contacts -> (contacts sheet closing) -> review: two sheets never animate at once
    const [step, setStep] = useState<"contacts" | "handoff" | "review">("contacts");

    return (
        <>
            <ContactsImportSheet
                visible={visible && step === "contacts"}
                defaultType={defaultType}
                onClose={() => onClose(0)}
                onReview={(rows, type) => {
                    setReview({ text: contactsToBulkText(rows), type });
                    setStep("handoff");
                    afterSheetClose(() => setStep("review"));
                }}
            />
            <BulkPartySheet
                visible={visible && step === "review"}
                existing={parties}
                defaultType={review?.type ?? defaultType}
                initialText={review?.text}
                onClose={() => {
                    setStep("contacts");
                    const count = added.current;
                    added.current = 0;
                    onClose(count);
                }}
                onImport={(rows) => (added.current = addParties(rows))}
            />
        </>
    );
}

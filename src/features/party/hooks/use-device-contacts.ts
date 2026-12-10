// nativeApp\src\features\party\hooks\use-device-contacts.ts

import { Contact, ContactField, getPermissionsAsync, requestPermissionsAsync } from "expo-contacts";
import { useEffect, useState } from "react";

import { suspendLockWhile } from "@/features/app-lock/lib/lock-suspension";
import type { RawContact } from "@/features/party/lib/party-contacts";

export type ContactsStage = "checking" | "rationale" | "denied" | "loading" | "list" | "failed";

const FIELDS = [ContactField.FULL_NAME, ContactField.PHONES] as const;

/** Names and numbers only; nothing else is read from the phone book. */
async function fetchContacts(): Promise<RawContact[]> {
    const raw = await Contact.getAllDetails(FIELDS);
    return raw.map((c) => ({ id: c.id, fullName: c.fullName, phones: c.phones }));
}

/**
 * The phone's contacts and the permission state behind them (P10).
 * The permission lives in the OS, so it is checked each time `visible` turns on.
 * Returns raw contacts only: callers derive their rows during render, so they always see the latest parties.
 */
export function useDeviceContacts(visible: boolean) {
    const [stage, setStage] = useState<ContactsStage>("checking");
    const [contacts, setContacts] = useState<RawContact[]>([]);

    const [wasVisible, setWasVisible] = useState(visible);
    if (visible !== wasVisible) {
        setWasVisible(visible);
        if (visible) setStage("checking");
    }

    const load = async () => {
        setStage("loading");
        try {
            setContacts(await fetchContacts());
            setStage("list");
        } catch (e) {
            console.warn("contacts load failed", e);
            setStage("failed");
        }
    };

    useEffect(() => {
        if (!visible || stage !== "checking") return;
        let alive = true;
        const check = async () => {
            const res = await getPermissionsAsync().catch(() => null);
            if (!alive) return;
            if (!res?.granted) {
                setStage(res && !res.canAskAgain ? "denied" : "rationale");
                return;
            }
            // stay on "checking" (same spinner as "loading"): changing stage here would re-run this effect,
            // its cleanup would mark this run stale, and the list would never be shown
            try {
                const list = await fetchContacts();
                if (!alive) return;
                setContacts(list);
                setStage("list");
            } catch (e) {
                console.warn("contacts load failed", e);
                if (alive) setStage("failed");
            }
        };
        void check();
        return () => {
            alive = false;
        };
    }, [visible, stage]);

    /** Shows the system dialog. It can background the app, so the PIN auto-lock is paused meanwhile. */
    const ask = async () => {
        const res = await suspendLockWhile(() => requestPermissionsAsync());
        if (res.granted) await load();
        else setStage("denied");
    };

    return { stage, contacts, ask };
}

// nativeApp\src\features\auth\lib\pin-verifier.ts

import * as Crypto from "expo-crypto";

import { getPinVerifier, setPinVerifier } from "@/storage/secure-session";

const hashPin = (salt: string, pin: string) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);

/** After the server accepted the PIN: keep a salted hash on this phone so App Lock works offline. */
export async function rememberPin(phone: string, pin: string) {
    const salt = Crypto.randomUUID();
    try {
        await setPinVerifier(phone, `${salt}:${await hashPin(salt, pin)}`);
    } catch {
        // no secure storage (web): App Lock falls back to the online check
    }
}

/**
 * Checks the PIN on this phone, no network. `null` means no verifier yet (this account last logged
 * in before offline unlock existed), so the caller must ask the server once.
 */
export async function checkPinOffline(phone: string, pin: string): Promise<boolean | null> {
    const stored = await getPinVerifier(phone);
    const split = stored?.indexOf(":") ?? -1;
    if (!stored || split < 1) return null;
    return (await hashPin(stored.slice(0, split), pin)) === stored.slice(split + 1);
}

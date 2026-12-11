// nativeApp\src\features\auth\lib\__tests__\pin-verifier.test.ts

import { describe, expect, it, jest } from "@jest/globals";

import { checkPinOffline, rememberPin } from "../pin-verifier";

const mockStore = new Map<string, string>();
let mockSalt = 0;

jest.mock("expo-crypto", () => ({
    CryptoDigestAlgorithm: { SHA256: "SHA-256" },
    randomUUID: () => `salt-${++mockSalt}`,
    // a stand-in one-way hash (djb2): deterministic, different for different input, hides the value
    digestStringAsync: async (_algorithm: string, value: string) =>
        [...value].reduce((hash, char) => ((hash * 33) ^ char.charCodeAt(0)) >>> 0, 5381).toString(16),
}));
jest.mock("@/storage/secure-session", () => ({
    getPinVerifier: async (phone: string) => mockStore.get(phone) ?? null,
    setPinVerifier: async (phone: string, verifier: string) => void mockStore.set(phone, verifier),
}));

describe("offline PIN verifier", () => {
    it("has no answer before the first online login", async () => {
        expect(await checkPinOffline("3001234567", "1234")).toBeNull();
    });

    it("accepts the remembered PIN and rejects another one, offline", async () => {
        await rememberPin("3001234567", "1234");
        expect(await checkPinOffline("3001234567", "1234")).toBe(true);
        expect(await checkPinOffline("3001234567", "9999")).toBe(false);
    });

    it("never stores the PIN itself and salts each save", async () => {
        await rememberPin("3001234567", "1234");
        const first = mockStore.get("3001234567")!;
        await rememberPin("3001234567", "1234");
        expect(first.split(":")[1]).not.toContain("1234");
        expect(first.startsWith("salt-")).toBe(true);
        expect(mockStore.get("3001234567")).not.toBe(first);
    });

    it("keeps accounts apart", async () => {
        await rememberPin("3007654321", "5555");
        expect(await checkPinOffline("3007654321", "1234")).toBe(false);
        expect(await checkPinOffline("3001234567", "1234")).toBe(true);
    });
});

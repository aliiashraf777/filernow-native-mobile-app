// nativeApp\src\features\auth\store\auth-store.ts

import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { configureApi } from "@/lib/api/client";
import { clearSessionToken, getSessionToken, setSessionToken } from "@/storage/secure-session";

import type { ApiAccount } from "../api/auth-api";

type AuthState = {
    phone: string | null; // 10 digits without 0/+92, e.g. "3001234567"
    account: ApiAccount | null;
    /** Bearer token. Kept in memory + secure storage only, never in AsyncStorage. */
    token: string | null;
    /** The token has been read from secure storage (startup). */
    sessionLoaded: boolean;
    /**
     * The server rejected the token (401). The user stays in the app with their phone data; only
     * syncing waits until they sign in again (offline unlock rule, kickoff section 8).
     */
    sessionExpired: boolean;
    /** Stores a new session (login, register, business add/switch). */
    setSession: (session: { phone: string; token: string; account?: ApiAccount }) => Promise<void>;
    loadSession: () => Promise<void>;
    signOut: () => void;
    expireSession: () => void;
};

let loading: Promise<void> | null = null;

export const useAuthStore = create<AuthState>()(
    persist(
        (set, get) => ({
            phone: null,
            account: null,
            token: null,
            sessionLoaded: false,
            sessionExpired: false,

            setSession: async ({ phone, token, account }) => {
                await setSessionToken(token);
                set((s) => ({ phone, token, account: account ?? s.account, sessionExpired: false }));
            },

            loadSession: () => {
                loading ??= getSessionToken().then((token) => {
                    // signed in before the backend existed (no token): start over from login
                    if (get().phone && !token && !get().sessionExpired) set({ phone: null, account: null });
                    set({ token, sessionLoaded: true });
                });
                return loading;
            },

            signOut: () => {
                clearSessionToken();
                set({ phone: null, account: null, token: null, sessionExpired: false });
            },

            expireSession: () => {
                if (!get().phone) return;
                clearSessionToken();
                set({ token: null, sessionExpired: true });
            },
        }),
        {
            name: "filernow-auth",
            version: 2,
            storage: createJSONStorage(() => AsyncStorage),
            partialize: (s) => ({ phone: s.phone, account: s.account, sessionExpired: s.sessionExpired }),
            migrate: (persisted) => ({ account: null, ...(persisted as object) }) as AuthState,
        },
    ),
);

/** Signed in on this phone. An expired server session still counts: phone data never needs the server. */
export const useIsSignedIn = () => useAuthStore((s) => s.phone !== null && (s.token !== null || s.sessionExpired));

// Every API call reads the current token. An expired one pauses syncing instead of signing out,
// so Udhaar, parties and Business Khata (phone only) stay reachable offline.
configureApi({
    getToken: () => useAuthStore.getState().token,
    onUnauthorized: () => useAuthStore.getState().expireSession(),
});

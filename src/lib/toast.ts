// nativeApp\src\lib\toast.ts

import { createContext, useContext, useEffect, useId, useSyncExternalStore } from "react";
import { toast } from "sonner-native";

export { toast, Toaster } from "sonner-native";

/** Toaster rendered inside BottomSheet: a native Modal covers the root Toaster on Android. */
export const SHEET_TOASTER = "sheet";

const ToasterIdContext = createContext<string | undefined>(undefined);
export const ToasterIdProvider = ToasterIdContext.Provider;

type Options = { description?: string };

/** Toasts that show on the nearest visible Toaster (inside a sheet, or the app root). */
export function useToast() {
    const toasterId = useContext(ToasterIdContext);
    return {
        success: (message: string, options?: Options) => toast.success(message, { ...options, toasterId }),
        error: (message: string, options?: Options) => toast.error(message, { ...options, toasterId }),
    };
}

/*
 * Every open BottomSheet needs a Toaster inside its Modal, but sonner warns (and draws toasts twice)
 * when two <Toaster id="sheet" /> are mounted together. That happens while one sheet is still
 * animating out as the next one opens, or when a sheet opens over another. Only the newest open
 * sheet renders the Toaster; when it closes, the one below takes it back.
 */
let openSheets: string[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};
const topSheet = () => openSheets[openSheets.length - 1];

/** True when this sheet is the newest mounted one and so should render the sheet Toaster. */
export function useOwnsSheetToaster(mounted: boolean) {
    const id = useId();
    useEffect(() => {
        if (!mounted) return;
        openSheets = [...openSheets, id];
        emit();
        return () => {
            openSheets = openSheets.filter((sheet) => sheet !== id);
            emit();
        };
    }, [mounted, id]);
    return useSyncExternalStore(subscribe, topSheet, topSheet) === id;
}

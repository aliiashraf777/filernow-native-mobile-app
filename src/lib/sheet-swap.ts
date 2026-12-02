// nativeApp\src\lib\sheet-swap.ts

import { useState } from "react";

/** Two native Modals can't swap in one frame on iOS: wait for the first to finish closing. */
export const SHEET_SWAP_MS = 350;
export const afterSheetClose = (fn: () => void) => setTimeout(fn, SHEET_SWAP_MS);

/** Coordinates a host sheet with a child sheet that must open after the host closes. */
export function useSheetSwap() {
    const [paused, setPaused] = useState(false);

    const open = (fn: () => void) => {
        if (paused) return;
        setPaused(true);
        afterSheetClose(fn);
    };

    const back = () => afterSheetClose(() => setPaused(false));
    return { paused, open, back };
}

// nativeApp\src\components\header\top-bar.tsx

import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { cn } from "@/lib/cn";
import { colors } from "@/theme/tokens";

type Props = {
    /** Pad under the status bar and notch. Only the first bar on a screen does this. */
    safeTop?: boolean;
    /** Draw the frame edge (hairline and soft shadow). Off when another bar continues below, so the top block has one edge. */
    edge?: boolean;
    children: ReactNode;
};

// Mirror of the tab bar's top edge: the same dark tint, very low opacity, so the frame reads as raised, never red.
const EDGE_SHADOW = {
    shadowColor: colors["bar-shadow"],
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
} as const;

/**
 * The top of the app frame: a white bar under the status bar with one edge below it, like the tab bar closes the
 * bottom. The tab header and a stack header join into one block: the upper bar passes `edge={false}`.
 */
export function TopBar({ safeTop = true, edge = true, children }: Props) {
    const insets = useSafeAreaInsets();
    return (
        <View
            className={cn("z-10 bg-white", edge ? "border-b border-border-clr" : null)}
            style={[safeTop ? { paddingTop: insets.top } : null, edge ? EDGE_SHADOW : null]}>
            {children}
        </View>
    );
}

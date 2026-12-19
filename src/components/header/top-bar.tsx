// nativeApp\src\components\header\top-bar.tsx

import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { cn } from "@/lib/cn";

type Props = {
    /** Pad under the status bar and notch. Only the first bar on a screen does this. */
    safeTop?: boolean;
    /** Draw the frame hairline. Off when another bar continues below, so the top block has one edge. */
    edge?: boolean;
    children: ReactNode;
};

/**
 * The top of the app frame: a white bar under the status bar with a single hairline below it. The tab header and a
 * stack header join into one block: the upper bar passes `edge={false}`.
 */
export function TopBar({ safeTop = true, edge = true, children }: Props) {
    const insets = useSafeAreaInsets();
    return (
        <View
            className={cn("z-10 bg-white", edge ? "border-b border-border-clr" : null)}
            style={safeTop ? { paddingTop: insets.top } : undefined}>
            {children}
        </View>
    );
}

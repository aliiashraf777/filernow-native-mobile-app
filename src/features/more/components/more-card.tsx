// nativeApp\src\features\more\components\more-card.tsx

import type { ReactNode } from "react";
import { View } from "react-native";

import { cn } from "@/lib/cn";

/** One group on the More screen as one block: white, bordered, no shadow, like the Khata screens. */
export function MoreCard({ children, className }: { children: ReactNode; className?: string }) {
    return <View className={cn("overflow-hidden rounded-brand-16 border border-border-clr bg-white", className)}>{children}</View>;
}

/** Hairline between rows inside a MoreCard. */
export function MoreDivider() {
    return <View className="h-px bg-border-clr" />;
}

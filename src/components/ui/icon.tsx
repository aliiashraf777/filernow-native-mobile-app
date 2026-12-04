// nativeApp\src\components\ui\icon.tsx

import type { LucideIcon } from "lucide-react-native";

import { colors } from "@/theme/tokens";

type Props = { icon: LucideIcon; color?: keyof typeof colors; size?: number; strokeWidth?: number };

/** Lucide icons ignore NativeWind text-* classes, so colour them through a theme token. */
export function Icon({ icon: Glyph, color = "text-dark", size = 18, strokeWidth }: Props) {
    return <Glyph size={size} color={colors[color]} strokeWidth={strokeWidth} />;
}

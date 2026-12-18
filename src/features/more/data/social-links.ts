// nativeApp\src\features\more\data\social-links.ts

import { MessageCircle, Play, Users, type LucideIcon } from "lucide-react-native";

/**
 * `glyph` is a plain lucide icon with the name beside it. Lucide has no brand logos (Facebook, YouTube),
 * so brand style social icons come later from the icons thread (later list). The old logo images stay in assets.
 */
export type SocialLink = { id: string; label: string; glyph: LucideIcon; url?: string };

// TODO: add the real page URLs; without one, tapping shows "coming soon".
export const SOCIAL_LINKS: SocialLink[] = [
    { id: "whatsapp", label: "WhatsApp", glyph: MessageCircle },
    { id: "facebook", label: "Facebook", glyph: Users },
    { id: "youtube", label: "YouTube", glyph: Play },
];

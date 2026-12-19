// nativeApp\src\features\more\data\social-links.ts

import type { ImageSourcePropType } from "react-native";

/**
 * `icon` is the platform's own mark redrawn in our theme (brand icons, PRIMARY-FILLED-3D, social set).
 * Other styles sit in assets/images/brand-icons/<style>/social/. The old logo images stay in assets.
 */
export type SocialLink = { id: string; label: string; icon: ImageSourcePropType; url?: string };

// TODO: add the real page URLs; without one, tapping shows "coming soon".
export const SOCIAL_LINKS: SocialLink[] = [
    { id: "whatsapp", label: "WhatsApp", icon: require("@/assets/images/brand-icons/primary-filled-3d/social/whatsapp.png") },
    { id: "facebook", label: "Facebook", icon: require("@/assets/images/brand-icons/primary-filled-3d/social/facebook.png") },
    { id: "youtube", label: "YouTube", icon: require("@/assets/images/brand-icons/primary-filled-3d/social/youtube.png") },
];

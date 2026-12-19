// nativeApp\src\components\header\header-icon-button.tsx

import { Image, type ImageSource } from "expo-image";
import { Pressable, View } from "react-native";

type Props = {
    /** A brand icon (`emIcons`). */
    image: ImageSource | number;
    label: string;
    onPress?: () => void;
    /** Ring-style dot on the top end corner, e.g. unread notifications. */
    badge?: boolean;
    /** Button edge length in px; the icon scales with it. */
    size?: number;
};

/** Brand icon action inside the shared header capsule. */
export function HeaderIconButton({ image, label, onPress, badge = false, size = 32 }: Props) {
    const icon = Math.round(size * 0.68);
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={label}
            hitSlop={4}
            className="items-center justify-center rounded-full active:opacity-70"
            style={{ width: size, height: size }}>
            <Image source={image} contentFit="contain" style={{ width: icon, height: icon }} />
            {badge ? (
                <View className="absolute end-1 top-1 h-3 w-3 items-center justify-center rounded-full bg-primary">
                    <View className="h-1.5 w-1.5 rounded-full bg-white" />
                </View>
            ) : null}
        </Pressable>
    );
}

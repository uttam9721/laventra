import React from 'react';
import { ActivityIndicator, Platform, Pressable, Text, View, } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, } from 'react-native-reanimated';
import { useAppTheme } from '@/theme/ThemeProvider';
import { FONT_FAMILIES } from '@/theme/typography';
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
export function SaathButton({ label, onPress, variant = 'primary', size = 'md', fullWidth = true, loading = false, disabled = false, leftIcon, style, accessibilityLabel, }) {
    const { colors } = useAppTheme();
    const scale = useSharedValue(1);
    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));
    const isDisabled = disabled || loading;
    const palette = (() => {
        switch (variant) {
            case 'ghost':
                return {
                    bg: colors.soft,
                    text: colors.purple,
                    border: 'transparent',
                };
            case 'muted':
                return {
                    bg: colors.border,
                    text: colors.muted,
                    border: 'transparent',
                };
            case 'gold':
                return {
                    bg: colors.gold,
                    text: colors.goldBadgeText,
                    border: 'transparent',
                };
            case 'outline':
                return {
                    bg: colors.surface,
                    text: colors.purple,
                    border: colors.border,
                };
            case 'danger':
                return {
                    bg: colors.danger,
                    text: '#FFFFFF',
                    border: 'transparent',
                };
            case 'primary':
            default:
                return {
                    bg: colors.rose,
                    text: '#FFFFFF',
                    border: 'transparent',
                };
        }
    })();
    const handlePress = () => {
        if (isDisabled)
            return;
        if (Platform.OS !== 'web') {
            Haptics.selectionAsync().catch(() => { });
        }
        onPress();
    };
    return (<AnimatedPressable onPress={handlePress} onPressIn={() => {
            if (!isDisabled)
                scale.set(withSpring(0.97, { damping: 16 }));
        }} onPressOut={() => {
            scale.set(withSpring(1, { damping: 16 }));
        }} disabled={isDisabled} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} style={[
            animatedStyle,
            {
                backgroundColor: palette.bg,
                borderColor: palette.border,
                borderWidth: variant === 'outline' ? 1 : 0,
                borderRadius: 14,
                paddingVertical: size === 'sm' ? 9 : 13,
                paddingHorizontal: size === 'sm' ? 14 : 18,
                width: fullWidth ? '100%' : undefined,
                opacity: isDisabled ? 0.65 : 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
            },
            style,
        ]}>
      {loading ? (<ActivityIndicator size="small" color={palette.text}/>) : (<>
          {leftIcon ? <View>{leftIcon}</View> : null}
          <Text numberOfLines={1} style={{
                fontFamily: FONT_FAMILIES.semibold,
                fontSize: size === 'sm' ? 13.5 : 15.5,
                color: palette.text,
            }}>
            {label}
          </Text>
        </>)}
    </AnimatedPressable>);
}

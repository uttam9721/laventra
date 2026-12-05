import React from 'react';
import { Text } from 'react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { FONT_FAMILIES } from '@/theme/typography';
export function SaathText({ variant = 'body', color, style, children, ...rest }) {
    const { colors } = useAppTheme();
    const variantStyle = (() => {
        switch (variant) {
            case 'hero':
                return {
                    fontFamily: FONT_FAMILIES.serif,
                    fontSize: 32,
                    lineHeight: 39,
                    color: colors.ink,
                };
            case 'h1':
                return {
                    fontFamily: FONT_FAMILIES.serif,
                    fontSize: 26,
                    lineHeight: 32,
                    color: colors.ink,
                };
            case 'h2':
                return {
                    fontFamily: FONT_FAMILIES.serif,
                    fontSize: 22,
                    lineHeight: 28,
                    color: colors.ink,
                };
            case 'h3':
                return {
                    fontFamily: FONT_FAMILIES.serif,
                    fontSize: 18,
                    lineHeight: 24,
                    color: colors.ink,
                };
            case 'bodyMedium':
                return {
                    fontFamily: FONT_FAMILIES.medium,
                    fontSize: 15,
                    lineHeight: 22,
                    color: colors.ink,
                };
            case 'bodySemibold':
                return {
                    fontFamily: FONT_FAMILIES.semibold,
                    fontSize: 15,
                    lineHeight: 22,
                    color: colors.ink,
                };
            case 'muted':
                return {
                    fontFamily: FONT_FAMILIES.sans,
                    fontSize: 14,
                    lineHeight: 20,
                    color: colors.muted,
                };
            case 'label':
                return {
                    fontFamily: FONT_FAMILIES.medium,
                    fontSize: 13.5,
                    lineHeight: 19,
                    color: colors.muted,
                };
            case 'caption':
                return {
                    fontFamily: FONT_FAMILIES.medium,
                    fontSize: 12,
                    lineHeight: 16,
                    color: colors.muted,
                };
            case 'body':
            default:
                return {
                    fontFamily: FONT_FAMILIES.sans,
                    fontSize: 15.5,
                    lineHeight: 22,
                    color: colors.ink,
                };
        }
    })();
    return (<Text style={[variantStyle, color ? { color } : null, style]} {...rest}>
      {children}
    </Text>);
}

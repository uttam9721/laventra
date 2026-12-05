import React from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useToast } from '@/hooks/useToast';
import { useAppTheme } from '@/theme/ThemeProvider';
import { FONT_FAMILIES } from '@/theme/typography';
export function ToastBanner() {
    const { toastMessage } = useToast();
    const { colors } = useAppTheme();
    const insets = useSafeAreaInsets();
    if (!toastMessage)
        return null;
    return (<View pointerEvents="none" style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: Math.max(insets.bottom + 84, 96),
            alignItems: 'center',
            zIndex: 100,
        }}>
      <Animated.View entering={FadeInDown.duration(220)} exiting={FadeOutDown.duration(200)} style={{
            backgroundColor: colors.purple,
            paddingHorizontal: 18,
            paddingVertical: 10,
            borderRadius: 99,
            shadowColor: '#000',
            shadowOpacity: 0.22,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 4 },
            elevation: 6,
            maxWidth: '94%',
        }}>
        <Text style={{
            fontFamily: FONT_FAMILIES.medium,
            fontSize: 13.5,
            color: colors.isDark ? '#120A16' : '#FFFFFF',
            textAlign: 'center',
        }}>
          {toastMessage}
        </Text>
      </Animated.View>
    </View>);
}

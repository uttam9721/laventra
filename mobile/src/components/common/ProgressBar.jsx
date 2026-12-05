import React, { useEffect } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, } from 'react-native-reanimated';
import { useAppTheme } from '@/theme/ThemeProvider';
export function ProgressBar({ percentage, height = 8 }) {
    const { colors } = useAppTheme();
    const clamped = Math.max(0, Math.min(100, percentage));
    const widthPct = useSharedValue(clamped);
    useEffect(() => {
        widthPct.value = withTiming(clamped, { duration: 450 });
    }, [clamped, widthPct]);
    const fillStyle = useAnimatedStyle(() => ({
        width: `${widthPct.value}%`,
        height: '100%',
        borderRadius: height,
        overflow: 'hidden',
    }));
    return (<View style={{
            height,
            backgroundColor: colors.soft,
            borderRadius: height,
            overflow: 'hidden',
            width: '100%',
        }}>
      <Animated.View style={fillStyle}>
        <LinearGradient colors={[colors.rose, colors.gold]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }}/>
      </Animated.View>
    </View>);
}

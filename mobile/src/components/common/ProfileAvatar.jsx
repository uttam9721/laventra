import React from 'react';
import { View } from 'react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { SaathImage } from './SaathImage';
export function ProfileAvatar({ source, name, accentColor = '#7B2A6B', size = 52, online = false, }) {
    const { colors } = useAppTheme();
    return (<View style={{ width: size, height: size, position: 'relative' }}>
      <SaathImage source={source} fallbackName={name} accentColor={accentColor} initialsSize={Math.round(size / 2.6)} style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: 2,
            borderColor: colors.border,
        }}/>
      {online ? (<View style={{
                position: 'absolute',
                right: 1,
                bottom: 1,
                width: Math.max(11, Math.round(size * 0.24)),
                height: Math.max(11, Math.round(size * 0.24)),
                borderRadius: 99,
                backgroundColor: '#22C55E',
                borderWidth: 2,
                borderColor: colors.surface,
            }}/>) : null}
    </View>);
}

import React from 'react';
import { Image, Text, View } from 'react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { FONT_FAMILIES } from '@/theme/typography';

export const LAVENTRA_LOGO_SOURCE = require('../../../assets/images/laventra-logo.png');

export function LaventraLogo({ inverted = false, size = 'md' }) {
  const { colors } = useAppTheme();
  const fontSize = size === 'lg' ? 28 : 23;
  const iconDim = size === 'lg' ? 34 : 28;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
      <Image
        source={LAVENTRA_LOGO_SOURCE}
        resizeMode="cover"
        style={{
          width: iconDim,
          height: iconDim,
          borderRadius: Math.round(iconDim * 0.28),
        }}
      />
      <Text
        style={{
          fontFamily: FONT_FAMILIES.serif,
          fontSize,
          lineHeight: fontSize + 6,
          color: inverted ? '#FFFFFF' : colors.purple,
        }}
      >
        thelaventra
      </Text>
    </View>
  );
}

export const SaathLogo = LaventraLogo;

import React, { useState } from 'react';
import { ActivityIndicator, Image, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { FONT_FAMILIES } from '@/theme/typography';
import { getInitials } from '@/utils/matching';

export function SaathImage({
  source,
  fallbackName = 'Laventra',
  accentColor = '#7B2A6B',
  style,
  imageStyle,
  initialsSize = 42,
  resizeMode = 'cover',
}) {
  const [loading, setLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  const resolvedSource =
    typeof source === 'string'
      ? source.trim().length > 0
        ? { uri: source }
        : undefined
      : source ?? undefined;

  if (!resolvedSource || hasError) {
    return (
      <LinearGradient
        colors={[accentColor, '#4A1D5C']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          {
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          },
          style,
        ]}
      >
        <Text
          style={{
            fontFamily: FONT_FAMILIES.serif,
            fontSize: initialsSize,
            color: '#FFFFFF',
            letterSpacing: 1,
          }}
        >
          {getInitials(fallbackName)}
        </Text>
      </LinearGradient>
    );
  }

  return (
    <View style={[{ overflow: 'hidden', backgroundColor: accentColor }, style]}>
      <Image
        source={resolvedSource}
        resizeMode={resizeMode}
        onLoadStart={() => setLoading(true)}
        onLoadEnd={() => setLoading(false)}
        onError={() => {
          setLoading(false);
          setHasError(true);
        }}
        style={[{ width: '100%', height: '100%' }, imageStyle]}
      />
      {loading ? (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(42, 21, 48, 0.25)',
          }}
        >
          <ActivityIndicator color="#FFFFFF" size="small" />
        </View>
      ) : null}
    </View>
  );
}

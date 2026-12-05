import React from 'react';
import { View, Text } from 'react-native';
import { ShieldCheck, Sparkles } from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { FONT_FAMILIES } from '@/theme/typography';
export function VerifiedBadge({ label = 'Verified' }) {
    const { colors } = useAppTheme();
    return (<View style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            backgroundColor: colors.gold,
            paddingHorizontal: 9,
            paddingVertical: 3,
            borderRadius: 99,
        }}>
      <ShieldCheck size={13} color={colors.goldBadgeText}/>
      <Text style={{
            fontFamily: FONT_FAMILIES.semibold,
            fontSize: 11.5,
            color: colors.goldBadgeText,
        }}>
        {label}
      </Text>
    </View>);
}
export function MatchBadge({ percentage }) {
    return (<View style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            backgroundColor: 'rgba(20, 8, 26, 0.65)',
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 99,
        }}>
      <Sparkles size={12} color="#F2B53A"/>
      <Text style={{
            fontFamily: FONT_FAMILIES.semibold,
            fontSize: 12,
            color: '#FFFFFF',
        }}>
        {percentage}% Match
      </Text>
    </View>);
}

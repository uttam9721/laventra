import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Sparkles } from 'lucide-react-native';
import { ProfileAvatar } from '@/components/common/ProfileAvatar';
import { ProgressBar } from '@/components/common/ProgressBar';
import { SaathButton } from '@/components/common/SaathButton';
import { SaathText } from '@/components/common/SaathText';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { calculateProfileCompletion } from '@/utils/matching';

export default function RegistrationCompleteScreen() {
  const { colors } = useAppTheme();
  const userProfile = useAppStore((s) => s.userProfile);
  const pct = calculateProfileCompletion(userProfile);
  const firstName = (userProfile.fullName || 'Friend').trim().split(' ')[0];

  return (
    <ScreenContainer scroll={false} useSurfaceBg>
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 16,
        }}
      >
        <ProfileAvatar
          source={userProfile.photos[0]}
          name={userProfile.fullName || 'thelaventra Member'}
          size={112}
          online
        />

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            backgroundColor: colors.soft,
            paddingHorizontal: 12,
            paddingVertical: 5,
            borderRadius: 99,
            marginTop: 20,
          }}
        >
          <Sparkles size={14} color={colors.rose} />
          <SaathText variant="caption" color={colors.purple}>
            Profile Created Successfully
          </SaathText>
        </View>

        <SaathText
          variant="h1"
          style={{ textAlign: 'center', marginTop: 14, marginBottom: 6 }}
        >
          Badhai ho, {firstName}!
        </SaathText>
        <SaathText
          variant="muted"
          style={{ textAlign: 'center', marginBottom: 22 }}
        >
          Your thelaventra profile is ready. Profile completeness: {pct}%
        </SaathText>

        <View style={{ width: '100%', maxWidth: 320, marginBottom: 28 }}>
          <ProgressBar percentage={pct} height={10} />
        </View>

        <SaathButton
          label="Explore Daily Matches"
          onPress={() => router.replace('/(tabs)')}
        />
      </View>
    </ScreenContainer>
  );
}

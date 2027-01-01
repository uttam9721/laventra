import React from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { CheckCircle2, Heart, MapPin, Sparkles } from 'lucide-react-native';
import { ProfileAvatar } from '@/components/common/ProfileAvatar';
import { ProgressBar } from '@/components/common/ProgressBar';
import { SaathButton } from '@/components/common/SaathButton';
import { SaathText } from '@/components/common/SaathText';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { calculateProfileCompletion } from '@/utils/matching';

export default function RegistrationCompleteScreen() {
  const { colors, isDark } = useAppTheme();
  const userProfile = useAppStore((s) => s.userProfile);
  const pct = calculateProfileCompletion(userProfile);
  const firstName = (userProfile.firstName || userProfile.fullName || 'Friend')
    .trim()
    .split(' ')[0];

  return (
    <ScreenContainer
      scroll
      contentStyle={{
        backgroundColor: isDark ? colors.bg : '#FCF9FA',
        justifyContent: 'center',
        paddingVertical: 28,
      }}
    >
      <View
        style={{
          width: '100%',
          maxWidth: 460,
          alignSelf: 'center',
          backgroundColor: colors.surface,
          borderRadius: 28,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        <LinearGradient
          colors={['#2A0B2B', '#6A1447', '#B51E5E']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            paddingTop: 32,
            paddingBottom: 28,
            paddingHorizontal: 22,
            alignItems: 'center',
          }}
        >
          <ProfileAvatar
            source={userProfile.photos[0]}
            name={userProfile.fullName || 'Laventra Member'}
            size={104}
            online
          />

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              backgroundColor: 'rgba(255,255,255,0.16)',
              paddingHorizontal: 13,
              paddingVertical: 6,
              borderRadius: 99,
              marginTop: 18,
            }}
          >
            <Sparkles size={14} color="#F5B82E" />
            <SaathText variant="caption" color="#FFFFFF" style={{ fontWeight: '700' }}>
              Profile Created Successfully
            </SaathText>
          </View>

          <SaathText
            variant="h1"
            color="#FFFFFF"
            style={{ textAlign: 'center', marginTop: 14, marginBottom: 6 }}
          >
            Welcome to thelaventra, {firstName}!
          </SaathText>
          <SaathText
            variant="body"
            color="rgba(255,255,255,0.82)"
            style={{ textAlign: 'center', fontSize: 14 }}
          >
            Your profile is live and ready to discover compatible matches.
          </SaathText>
        </LinearGradient>

        <View style={{ padding: 22, gap: 18 }}>
          <View>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                marginBottom: 8,
              }}
            >
              <SaathText variant="bodySemibold" style={{ fontSize: 14 }}>
                Profile Strength
              </SaathText>
              <SaathText variant="bodySemibold" color="#B51E5E" style={{ fontSize: 14 }}>
                {pct}% Complete
              </SaathText>
            </View>
            <ProgressBar percentage={pct} height={9} />
          </View>

          <View
            style={{
              backgroundColor: isDark ? colors.bg : '#FDF7F9',
              borderRadius: 18,
              padding: 14,
              borderWidth: 1,
              borderColor: isDark ? colors.border : '#EEDAE3',
              gap: 10,
            }}
          >
            {userProfile.city ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <MapPin size={16} color="#B51E5E" />
                <SaathText variant="bodyMedium" style={{ fontSize: 14 }}>
                  {[userProfile.city, userProfile.state].filter(Boolean).join(', ')}
                </SaathText>
              </View>
            ) : null}
            {userProfile.relationshipGoal && userProfile.showRelationshipGoal !== false ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Heart size={16} color="#B51E5E" />
                <SaathText variant="bodyMedium" style={{ fontSize: 14 }}>
                  Looking for: {userProfile.relationshipGoal}
                </SaathText>
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <CheckCircle2 size={16} color={colors.success} />
              <SaathText variant="bodyMedium" style={{ fontSize: 14 }}>
                {userProfile.photos?.length || 0} profile photos added
              </SaathText>
            </View>
          </View>

          <SaathButton
            label="Explore Daily Matches"
            onPress={() => router.replace('/(tabs)')}
            style={{ backgroundColor: '#B51E5E', borderRadius: 999, height: 54 }}
          />
        </View>
      </View>
    </ScreenContainer>
  );
}

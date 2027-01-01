import React, { useCallback, useState } from 'react';
import { Image, Platform, Pressable, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as ScreenCapture from 'expo-screen-capture';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SaathButton } from '@/components/common/SaathButton';
import { SaathText } from '@/components/common/SaathText';
import { BottomSheetModal } from '@/components/modals/BottomSheetModal';
import {
  LEGAL_EFFECTIVE_DATE,
  PRIVACY_POLICY_SECTIONS,
  TERMS_OF_SERVICE_SECTIONS,
} from '@/constants/legal';
import { HERO_COUPLE_IMAGE } from '@/data/profiles';
import { useAppStore } from '@/store/useAppStore';
import { FONT_FAMILIES } from '@/theme/typography';

const WELCOME_COUPLE_IMAGE = require('../../../assets/images/welcome-couple.jpg') || HERO_COUPLE_IMAGE;

export default function WelcomeScreen() {
  const userProfile = useAppStore((s) => s.userProfile);
  const [legalModal, setLegalModal] = useState(null);
  const hasDraft = Boolean(userProfile.fullName && !userProfile.onboardingCompleted);

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS === 'web') return undefined;
      ScreenCapture.allowScreenCaptureAsync().catch(() => {});
      return () => {
        ScreenCapture.preventScreenCaptureAsync().catch(() => {});
      };
    }, []),
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#2B081E' }}>
      <StatusBar style="light" />

      {/* Top Couple Image (64% height) with Seamless Gradient Fade into #2B081E */}
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '64%',
        }}
      >
        <Image
          source={WELCOME_COUPLE_IMAGE}
          resizeMode="cover"
          style={{ width: '100%', height: '100%' }}
        />
        <LinearGradient
          colors={[
            'rgba(20, 4, 16, 0.28)',
            'rgba(43, 8, 30, 0)',
            'rgba(43, 8, 30, 0.55)',
            '#2B081E',
            '#2B081E',
          ]}
          locations={[0, 0.38, 0.64, 0.88, 1]}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: -4,
          }}
        />
      </View>

      <SafeAreaView
        edges={['top', 'bottom', 'left', 'right']}
        style={{
          flex: 1,
          paddingHorizontal: 24,
          paddingTop: 10,
          paddingBottom: 18,
          justifyContent: 'space-between',
        }}
      >
        {/* Centered Brand Wordmark at Top */}
        <View style={{ alignItems: 'center' }}>
          <SaathText
            color="#FFFFFF"
            style={{
              fontFamily: FONT_FAMILIES.serif,
              fontSize: 28,
              letterSpacing: 0.4,
              textShadowColor: 'rgba(0,0,0,0.4)',
              textShadowOffset: { width: 0, height: 1 },
              textShadowRadius: 6,
            }}
          >
            thelaventra
          </SaathText>
        </View>

        {/* Bottom Dark Plum Content & Pill Buttons */}
        <View style={{ gap: 22 }}>
          <View style={{ alignItems: 'center', gap: 10 }}>
            <SaathText
              color="#F4B83A"
              style={{
                fontFamily: FONT_FAMILIES.serif,
                fontSize: 34,
                lineHeight: 41,
                textAlign: 'center',
              }}
            >
              {'Find someone who\nfeels like home.'}
            </SaathText>

            <SaathText
              variant="body"
              color="rgba(255, 240, 246, 0.86)"
              style={{
                fontSize: 14.5,
                lineHeight: 21,
                textAlign: 'center',
                maxWidth: 310,
              }}
            >
              Verified profiles, genuine intentions and meaningful conversations.
            </SaathText>
          </View>

          <View style={{ gap: 12 }}>
            <Pressable
              onPress={() => router.push('/(auth)/login?mode=register')}
              accessibilityRole="button"
              style={{
                height: 52,
                borderRadius: 999,
                backgroundColor: '#BE185D',
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: '#000',
                shadowOpacity: 0.25,
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 4 },
                elevation: 4,
              }}
            >
              <SaathText
                variant="bodySemibold"
                color="#FFFFFF"
                style={{ fontSize: 15.5, fontWeight: '700' }}
              >
                {hasDraft ? 'Resume Registration' : 'Get Started · Register Free'}
              </SaathText>
            </Pressable>

            <Pressable
              onPress={() => router.push('/(auth)/login?mode=login')}
              accessibilityRole="button"
              style={{
                height: 52,
                borderRadius: 999,
                backgroundColor: '#FFFFFF',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <SaathText
                variant="bodySemibold"
                color="#2B081E"
                style={{ fontSize: 15.5, fontWeight: '700' }}
              >
                I already have an account
              </SaathText>
            </Pressable>

            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent: 'center',
                alignItems: 'center',
                gap: 4,
                marginTop: 4,
              }}
            >
              <SaathText variant="caption" color="rgba(255,255,255,0.68)" style={{ fontSize: 12 }}>
                18+ only · By continuing you accept
              </SaathText>
              <Pressable onPress={() => setLegalModal('terms')}>
                <SaathText
                  variant="caption"
                  color="rgba(255,255,255,0.9)"
                  style={{ fontSize: 12, textDecorationLine: 'underline', fontWeight: '600' }}
                >
                  Terms
                </SaathText>
              </Pressable>
              <SaathText variant="caption" color="rgba(255,255,255,0.68)" style={{ fontSize: 12 }}>
                &amp;
              </SaathText>
              <Pressable onPress={() => setLegalModal('privacy')}>
                <SaathText
                  variant="caption"
                  color="rgba(255,255,255,0.9)"
                  style={{ fontSize: 12, textDecorationLine: 'underline', fontWeight: '600' }}
                >
                  Privacy
                </SaathText>
              </Pressable>
            </View>
          </View>
        </View>
      </SafeAreaView>

      <BottomSheetModal
        visible={legalModal !== null}
        onClose={() => setLegalModal(null)}
        title={legalModal === 'terms' ? 'Terms of Service' : 'Laventra Privacy Policy'}
      >
        <SaathText variant="caption" style={{ marginBottom: 12 }}>
          Effective Date: {LEGAL_EFFECTIVE_DATE}
        </SaathText>
        <View style={{ gap: 14, marginBottom: 16 }}>
          {(legalModal === 'terms' ? TERMS_OF_SERVICE_SECTIONS : PRIVACY_POLICY_SECTIONS).map(
            (sec) => (
              <View key={sec.title} style={{ gap: 4 }}>
                <SaathText variant="bodySemibold" style={{ fontSize: 15 }}>
                  {sec.title}
                </SaathText>
                <SaathText variant="body" style={{ fontSize: 14, lineHeight: 21 }}>
                  {sec.body}
                </SaathText>
              </View>
            ),
          )}
        </View>
        <SaathButton label="Close" variant="ghost" onPress={() => setLegalModal(null)} />
      </BottomSheetModal>
    </View>
  );
}

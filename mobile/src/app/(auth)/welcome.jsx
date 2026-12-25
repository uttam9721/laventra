import React, { useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ShieldCheck, Sparkles, Users } from 'lucide-react-native';
import { SaathButton } from '@/components/common/SaathButton';
import { SaathLogo } from '@/components/common/SaathLogo';
import { SaathText } from '@/components/common/SaathText';
import { BottomSheetModal } from '@/components/modals/BottomSheetModal';
import {
  LEGAL_EFFECTIVE_DATE,
  PRIVACY_POLICY_SECTIONS,
  TERMS_OF_SERVICE_SECTIONS,
} from '@/constants/legal';
import { HERO_COUPLE_IMAGE } from '@/data/profiles';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
export default function WelcomeScreen() {
    const { colors } = useAppTheme();
    const userProfile = useAppStore((s) => s.userProfile);
    const [legalModal, setLegalModal] = useState(null);
    const hasDraft = Boolean(userProfile.fullName && !userProfile.onboardingCompleted);
    return (<SafeAreaView edges={['bottom', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.surface }}>
      <StatusBar style="light" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}>
        <LinearGradient colors={colors.heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{
            paddingTop: 54,
            paddingHorizontal: 22,
            paddingBottom: 28,
            borderBottomLeftRadius: 34,
            borderBottomRightRadius: 34,
            overflow: 'hidden',
            position: 'relative',
        }}>
          {/* Decorative Gold Ring from design reference */}
          <View pointerEvents="none" style={{
            position: 'absolute',
            right: -52,
            top: -42,
            width: 200,
            height: 200,
            borderRadius: 100,
            borderWidth: 26,
            borderColor: 'rgba(232, 163, 23, 0.32)',
        }}/>

          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 18,
        }}>
            <SaathLogo inverted size="lg"/>
            <View style={{
            backgroundColor: 'rgba(255,255,255,0.16)',
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 99,
        }}>
              <SaathText variant="caption" color="#FFFFFF">
                Family-First Matchmaking
              </SaathText>
            </View>
          </View>

          <View style={{
            width: '100%',
            aspectRatio: 1.4,
            borderRadius: 22,
            overflow: 'hidden',
            marginBottom: 20,
            borderWidth: 1.5,
            borderColor: 'rgba(255,255,255,0.28)',
        }}>
            <Image source={HERO_COUPLE_IMAGE} resizeMode="cover" style={{ width: '100%', height: '100%' }}/>
          </View>

          <SaathText variant="hero" color="#FFFFFF" style={{ marginBottom: 8 }}>
            Matches built on trust and shared values.
          </SaathText>
          <SaathText variant="body" color="rgba(255,255,255,0.92)" style={{ fontSize: 15, lineHeight: 22 }}>
            Verified Indian matrimonial profiles, thoughtful family compatibility, and respectful conversations.
          </SaathText>
        </LinearGradient>

        <View style={{ paddingHorizontal: 20, paddingTop: 22, flex: 1 }}>
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 22 }}>
            {[
            { Icon: ShieldCheck, title: 'Verified', sub: 'Trusted profiles' },
            { Icon: Users, title: 'Family Friendly', sub: 'Built for parents & youth' },
            { Icon: Sparkles, title: 'Smart Match', sub: 'Values & preferences' },
        ].map(({ Icon, title, sub }) => (<View key={title} style={{
                flex: 1,
                backgroundColor: colors.bg,
                borderRadius: 16,
                padding: 12,
                borderWidth: 1,
                borderColor: colors.border,
            }}>
                <Icon size={18} color={colors.rose}/>
                <SaathText variant="bodySemibold" style={{ fontSize: 13.5, marginTop: 6 }}>
                  {title}
                </SaathText>
                <SaathText variant="caption" style={{ fontSize: 11.5 }}>
                  {sub}
                </SaathText>
              </View>))}
          </View>

          <View style={{ gap: 10 }}>
            <SaathButton label={hasDraft ? 'Resume Registration' : 'Get Started — Register Free'} onPress={() => router.push('/(auth)/login?mode=register')}/>
            <SaathButton label="Already have an account? Login" variant="ghost" onPress={() => router.push('/(auth)/login?mode=login')}/>
          </View>

          <View style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'center',
            alignItems: 'center',
            marginTop: 18,
            gap: 4,
        }}>
            <SaathText variant="caption">By continuing, you agree to our</SaathText>
            <Pressable onPress={() => setLegalModal('terms')}>
              <SaathText variant="caption" color={colors.rose} style={{ textDecorationLine: 'underline' }}>
                Terms of Service
              </SaathText>
            </Pressable>
            <SaathText variant="caption">and</SaathText>
            <Pressable onPress={() => setLegalModal('privacy')}>
              <SaathText variant="caption" color={colors.rose} style={{ textDecorationLine: 'underline' }}>
                Privacy Policy
              </SaathText>
            </Pressable>
            <SaathText variant="caption">.</SaathText>
          </View>
        </View>
      </ScrollView>

      <BottomSheetModal visible={legalModal !== null} onClose={() => setLegalModal(null)} title={legalModal === 'terms' ? 'Terms of Service' : 'Laventra Privacy Policy'}>
        <SaathText variant="caption" style={{ marginBottom: 12 }}>
          Effective Date: {LEGAL_EFFECTIVE_DATE}
        </SaathText>
        <View style={{ gap: 14, marginBottom: 16 }}>
          {(legalModal === 'terms' ? TERMS_OF_SERVICE_SECTIONS : PRIVACY_POLICY_SECTIONS).map((sec) => (
            <View key={sec.title} style={{ gap: 4 }}>
              <SaathText variant="bodySemibold" style={{ fontSize: 15 }}>
                {sec.title}
              </SaathText>
              <SaathText variant="body" style={{ fontSize: 14, lineHeight: 21 }}>
                {sec.body}
              </SaathText>
            </View>
          ))}
        </View>
        <SaathButton label="Close" variant="ghost" onPress={() => setLegalModal(null)}/>
      </BottomSheetModal>
    </SafeAreaView>);
}

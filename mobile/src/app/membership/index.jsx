import React from 'react';
import { Pressable, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, Check, Crown, Info, X } from 'lucide-react-native';
import { SaathButton } from '@/components/common/SaathButton';
import { SaathText } from '@/components/common/SaathText';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { MEMBERSHIP_PLANS } from '@/data/plans';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { safeGoBack } from '@/utils/navigation';

export default function MembershipScreen() {
  const { colors } = useAppTheme();
  const currentTier = useAppStore((s) => s.subscription.currentTier);
  const selectMembershipPlan = useAppStore((s) => s.selectMembershipPlan);

  return (
    <ScreenContainer bottomPadding={32}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          marginBottom: 14,
        }}
      >
        <Pressable
          onPress={() => safeGoBack('/(tabs)/profile')}
          style={{
            width: 40,
            height: 40,
            borderRadius: 13,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ArrowLeft size={20} color={colors.purple} />
        </Pressable>
        <SaathText variant="h1">Laventra Membership</SaathText>
      </View>

      <LinearGradient
        colors={colors.premiumGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          borderRadius: 22,
          padding: 18,
          marginBottom: 14,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <Crown size={20} color={colors.gold} />
          <SaathText variant="h2" color="#FFFFFF">
            Find Your Life Partner Faster
          </SaathText>
        </View>
        <SaathText variant="body" color="rgba(255,255,255,0.9)" style={{ fontSize: 14.5 }}>
          Connect directly with verified families, unlock unlimited interests, and boost visibility.
        </SaathText>
      </LinearGradient>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          backgroundColor: colors.soft,
          borderRadius: 14,
          padding: 12,
          borderWidth: 1,
          borderColor: colors.border,
          marginBottom: 16,
        }}
      >
        <Info size={17} color={colors.purple} />
        <SaathText variant="caption" color={colors.purple} style={{ flex: 1 }}>
          Illustrative Demo Pricing Only — no real Razorpay payment or charge is processed in this frontend demo.
        </SaathText>
      </View>

      {/* Plan Cards */}
      {MEMBERSHIP_PLANS.map((plan) => {
        const isCurrent = currentTier === plan.id;
        return (
          <View
            key={plan.id}
            style={{
              backgroundColor: colors.surface,
              borderRadius: 20,
              padding: 16,
              marginBottom: 14,
              borderWidth: isCurrent ? 2 : 1,
              borderColor: isCurrent ? colors.rose : colors.border,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 6,
              }}
            >
              <View>
                <SaathText variant="h2">{plan.name}</SaathText>
                <SaathText variant="caption">{plan.tagline}</SaathText>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <SaathText variant="h1" color={colors.rose}>
                  {plan.priceLabel}
                </SaathText>
                <SaathText variant="caption">{plan.durationLabel}</SaathText>
              </View>
            </View>

            {plan.badge ? (
              <View
                style={{
                  alignSelf: 'flex-start',
                  backgroundColor: colors.gold,
                  paddingHorizontal: 10,
                  paddingVertical: 3,
                  borderRadius: 99,
                  marginBottom: 10,
                }}
              >
                <SaathText variant="caption" color={colors.goldBadgeText}>
                  {plan.badge}
                </SaathText>
              </View>
            ) : null}

            <View style={{ gap: 7, marginVertical: 10 }}>
              {plan.features.map((feat) => (
                <View
                  key={feat}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
                >
                  <Check size={15} color={colors.success} />
                  <SaathText variant="body" style={{ fontSize: 14, flex: 1 }}>
                    {feat}
                  </SaathText>
                </View>
              ))}
            </View>

            <SaathButton
              label={isCurrent ? '✓ Active Demo Plan' : `Preview ${plan.name}`}
              variant={isCurrent ? 'muted' : plan.id === 'gold' ? 'gold' : 'primary'}
              disabled={isCurrent}
              onPress={() => selectMembershipPlan(plan.id)}
            />
          </View>
        );
      })}

      {/* Plan Comparison Matrix */}
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 20,
          padding: 16,
          borderWidth: 1,
          borderColor: colors.border,
          marginTop: 4,
        }}
      >
        <SaathText variant="h3" style={{ marginBottom: 12 }}>
          Plan Comparison
        </SaathText>
        {[
          {
            label: 'Daily Interests',
            values: MEMBERSHIP_PLANS.map((p) => p.limits.dailyInterests),
          },
          {
            label: 'Profile Boost',
            values: MEMBERSHIP_PLANS.map((p) => p.limits.profileBoost),
          },
          {
            label: 'View Contacts',
            values: MEMBERSHIP_PLANS.map((p) => p.limits.viewContacts),
          },
          {
            label: 'Direct Chat',
            values: MEMBERSHIP_PLANS.map((p) => p.limits.directChat),
          },
          {
            label: 'VIP Advisor',
            values: MEMBERSHIP_PLANS.map((p) => p.limits.dedicatedAdvisor),
          },
        ].map((row) => (
          <View
            key={row.label}
            style={{
              paddingVertical: 10,
              borderTopWidth: 1,
              borderTopColor: colors.border,
            }}
          >
            <SaathText variant="bodySemibold" style={{ fontSize: 13.5, marginBottom: 6 }}>
              {row.label}
            </SaathText>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              {MEMBERSHIP_PLANS.map((plan, idx) => {
                const val = row.values[idx];
                return (
                  <View key={plan.id} style={{ flex: 1, alignItems: 'center' }}>
                    <SaathText variant="caption" style={{ marginBottom: 2 }}>
                      {plan.name}
                    </SaathText>
                    {typeof val === 'boolean' ? (
                      val ? (
                        <Check size={15} color={colors.success} />
                      ) : (
                        <X size={15} color={colors.muted} />
                      )
                    ) : (
                      <SaathText variant="caption" color={colors.purple}>
                        {val}
                      </SaathText>
                    )}
                  </View>
                );
              })}
            </View>
          </View>
        ))}
      </View>
    </ScreenContainer>
  );
}

import React, { useEffect, useState } from 'react';
import { Alert, Pressable, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowLeft,
  Check,
  CreditCard,
  Crown,
  Lock,
  ShieldCheck,
  Tag,
  X,
} from 'lucide-react-native';
import { SaathButton } from '@/components/common/SaathButton';
import { SaathText } from '@/components/common/SaathText';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { BottomSheetModal } from '@/components/modals/BottomSheetModal';
import { MEMBERSHIP_PLANS } from '@/data/plans';
import { presentNativeStripeSheet } from '@/services/stripeBridge';
import { subscriptionService } from '@/services/subscription.service';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { formatRelativeTime } from '@/utils/date';
import { safeGoBack } from '@/utils/navigation';

export default function MembershipScreen() {
  const { colors } = useAppTheme();
  const currentTier = useAppStore((s) => s.subscription.currentTier);
  const selectMembershipPlan = useAppStore((s) => s.selectMembershipPlan);
  const cancelMembership = useAppStore((s) => s.cancelMembership);
  const showToast = useAppStore((s) => s.showToast);

  const [plans, setPlans] = useState(MEMBERSHIP_PLANS);
  const [stripeConfigured, setStripeConfigured] = useState(false);
  const [history, setHistory] = useState([]);
  const [processingTier, setProcessingTier] = useState(null);
  const [checkoutSheet, setCheckoutSheet] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [canceling, setCanceling] = useState(false);
  const [billing, setBilling] = useState('monthly');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code || applyingCoupon) return;
    setApplyingCoupon(true);
    try {
      const res = await subscriptionService.validateCoupon(code, 'gold', billing);
      if (!res?.success || !res.data) {
        setAppliedCoupon(null);
        showToast(res?.error?.message || 'Invalid or inactive coupon code');
        return;
      }
      setAppliedCoupon(res.data);
      setCouponInput(res.data.code || code);
      showToast(`Coupon ${res.data.code} applied (${res.data.discount}) ✓`);
    } catch (err) {
      setAppliedCoupon(null);
      showToast(err?.message || 'Invalid coupon code');
    } finally {
      setApplyingCoupon(false);
    }
  };

  const applyCouponToPrice = (basePrice) => {
    if (!appliedCoupon || basePrice <= 0) return basePrice;
    if (appliedCoupon.discountType === 'percent') {
      const disc = Math.round((basePrice * appliedCoupon.discountValue) / 100);
      return Math.max(1, basePrice - disc);
    }
    return Math.max(1, basePrice - Math.round(appliedCoupon.discountValue || 0));
  };

  const requestCancelMembership = () => {
    Alert.alert(
      `Cancel ${currentTier} membership?`,
      'Your plan will switch to Free immediately and paid features will stop. This does not refund the completed purchase.',
      [
        { text: 'Keep membership', style: 'cancel' },
        {
          text: 'Cancel membership',
          style: 'destructive',
          onPress: async () => {
            setCanceling(true);
            try {
              await cancelMembership();
              showToast('Membership cancelled. Your plan is now Free.');
              await loadBilling();
            } catch (error) {
              showToast(error?.message || 'Unable to cancel membership.');
            } finally {
              setCanceling(false);
            }
          },
        },
      ],
    );
  };

  const loadBilling = async () => {
    const [plansRes, histRes] = await Promise.all([
      subscriptionService.getPlans(),
      subscriptionService.getPaymentHistory(),
    ]);
    if (plansRes?.success && Array.isArray(plansRes.data)) {
      setPlans(plansRes.data);
      setStripeConfigured(Boolean(plansRes.meta?.stripeConfigured));
    }
    if (histRes?.success && Array.isArray(histRes.data)) {
      setHistory(histRes.data);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      subscriptionService.getPlans(),
      subscriptionService.getPaymentHistory(),
    ]).then(([plansRes, histRes]) => {
      if (!active) return;
      if (plansRes?.success && Array.isArray(plansRes.data)) {
        setPlans(plansRes.data);
        setStripeConfigured(Boolean(plansRes.meta?.stripeConfigured));
      }
      if (histRes?.success && Array.isArray(histRes.data)) {
        setHistory(histRes.data);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSelectPlan = async (plan) => {
    if (plan.id === currentTier) return;

    if (plan.priceMonthlyInr <= 0) {
      if (currentTier !== 'free') requestCancelMembership();
      else selectMembershipPlan('free');
      return;
    }

    setProcessingTier(plan.id);
    try {
      const intentRes = await subscriptionService.createPaymentIntent(
        plan.id,
        billing,
        appliedCoupon?.code,
      );
      if (!intentRes?.success || !intentRes.data) {
        showToast(intentRes?.error?.message || 'Unable to start Stripe checkout');
        return;
      }

      const intent = intentRes.data;

      if (intent.mode === 'stripe_live' && intent.clientSecret) {
        const sheet = await presentNativeStripeSheet({
          clientSecret: intent.clientSecret,
          customerId: intent.customerId,
          ephemeralKey: intent.ephemeralKey,
        });

        if (sheet.paid) {
          const confirmRes = await subscriptionService.confirmPayment(
            plan.id,
            intent.paymentIntentId,
          );
          if (confirmRes?.success) {
            selectMembershipPlan(plan.id);
            showToast(`${plan.name} activated via Stripe!`);
            loadBilling();
            return;
          }
        } else if (sheet.canceled) {
          showToast('Stripe checkout canceled');
          return;
        } else if (sheet.error) {
          showToast(sheet.error);
          return;
        }
      }

      // Open interactive Stripe Checkout modal for test fallback / preview
      setCheckoutSheet({ plan, intent });
    } finally {
      setProcessingTier(null);
    }
  };

  const handleConfirmTestPayment = async () => {
    if (!checkoutSheet) return;
    setConfirming(true);
    try {
      const { plan, intent } = checkoutSheet;
      const res = await subscriptionService.confirmPayment(
        plan.id,
        intent.paymentIntentId,
      );
      if (!res?.success) {
        showToast(res?.error?.message || 'Payment confirmation failed');
        return;
      }
      selectMembershipPlan(plan.id);
      setCheckoutSheet(null);
      showToast(`${plan.name} membership activated (Stripe Test)!`);
      loadBilling();
    } finally {
      setConfirming(false);
    }
  };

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
        <SaathText variant="h1">thelaventra Membership</SaathText>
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
        <Lock size={16} color={colors.purple} />
        <SaathText variant="caption" color={colors.purple} style={{ flex: 1 }}>
          {stripeConfigured
            ? 'Powered by Stripe PaymentSheet (Live/Test keys active on server).'
            : 'Stripe Gateway integrated — currently in Test Fallback mode until STRIPE_SECRET_KEY is added in server/.env.'}
        </SaathText>
      </View>

      {/* Billing Cycle Toggle (Weekly / Monthly / Annual) */}
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: colors.surface,
          borderRadius: 16,
          padding: 4,
          marginBottom: 14,
          borderWidth: 1,
          borderColor: colors.border,
          gap: 4,
        }}
      >
        {[
          { id: 'weekly', label: 'Weekly' },
          { id: 'monthly', label: 'Monthly' },
          { id: 'annual', label: 'Annual (20% off)' },
        ].map((opt) => {
          const active = billing === opt.id;
          return (
            <Pressable
              key={opt.id}
              onPress={() => setBilling(opt.id)}
              style={{
                flex: 1,
                paddingVertical: 9,
                borderRadius: 12,
                alignItems: 'center',
                backgroundColor: active ? colors.rose : 'transparent',
              }}
            >
              <SaathText
                variant="caption"
                color={active ? '#FFFFFF' : colors.ink}
                style={{ fontWeight: '700' }}
              >
                {opt.label}
              </SaathText>
            </Pressable>
          );
        })}
      </View>

      {/* Promo / Coupon Code */}
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 16,
          padding: 12,
          marginBottom: 14,
          borderWidth: 1,
          borderColor: colors.border,
          gap: 8,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Tag size={15} color={colors.rose} />
          <SaathText variant="bodySemibold" style={{ fontSize: 13.5 }}>
            Have a Coupon Code?
          </SaathText>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <TextInput
            value={couponInput}
            onChangeText={(txt) => setCouponInput(txt.toUpperCase())}
            placeholder="e.g. LAVENTRA20"
            placeholderTextColor={colors.muted}
            autoCapitalize="characters"
            editable={!appliedCoupon}
            style={{
              flex: 1,
              backgroundColor: colors.bg,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 12,
              paddingHorizontal: 12,
              paddingVertical: 9,
              fontSize: 14,
              color: colors.ink,
            }}
          />
          {appliedCoupon ? (
            <SaathButton
              label="Remove"
              variant="ghost"
              size="sm"
              fullWidth={false}
              onPress={() => {
                setAppliedCoupon(null);
                setCouponInput('');
              }}
            />
          ) : (
            <SaathButton
              label="Apply"
              size="sm"
              fullWidth={false}
              loading={applyingCoupon}
              disabled={!couponInput.trim()}
              onPress={handleApplyCoupon}
            />
          )}
        </View>
        {appliedCoupon ? (
          <SaathText variant="caption" color={colors.success} style={{ fontWeight: '700' }}>
            ✓ {appliedCoupon.code} applied ({appliedCoupon.discount}) — discounted prices shown below
          </SaathText>
        ) : null}
      </View>

      {plans.map((plan) => {
        const isCurrent = currentTier === plan.id;
        const hasPaidPlan = currentTier !== 'free';
        const blockedByActivePlan = hasPaidPlan && !isCurrent && plan.id !== 'free';
        const checkoutBusy = processingTier !== null;
        const planActionDisabled = isCurrent || blockedByActivePlan || checkoutBusy;
        const monthly = plan.priceMonthlyInr ?? 0;
        const baseDisplayPrice =
          monthly <= 0
            ? 0
            : billing === 'weekly'
              ? (plan.priceWeeklyInr ?? Math.max(1, Math.round(monthly * 0.35)))
              : billing === 'annual'
                ? Math.round(monthly * 0.8) * 12
                : monthly;
        const displayPrice = applyCouponToPrice(baseDisplayPrice);
        const displayPriceLabel = `₹${displayPrice}`;
        const displayDurationLabel =
          monthly <= 0
            ? plan.durationLabel
            : billing === 'weekly'
              ? 'per week'
              : billing === 'annual'
                ? 'per year'
                : 'per month';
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
                  {displayPriceLabel}
                </SaathText>
                <SaathText variant="caption">{displayDurationLabel}</SaathText>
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
              label={
                isCurrent
                  ? 'Active plan'
                  : blockedByActivePlan
                    ? 'Cancel current plan first'
                    : checkoutBusy
                      ? 'Checkout in progress'
                    : hasPaidPlan && plan.id === 'free'
                      ? 'Cancel current plan'
                      : plan.priceMonthlyInr > 0
                        ? `Pay ${displayPriceLabel} via Stripe`
                        : 'Switch to Free'
              }
              variant={planActionDisabled ? 'muted' : plan.id === 'gold' ? 'gold' : 'primary'}
              loading={processingTier === plan.id}
              disabled={planActionDisabled}
              leftIcon={
                !isCurrent && plan.priceMonthlyInr > 0 ? (
                  <CreditCard
                    size={16}
                    color={plan.id === 'gold' ? colors.goldBadgeText : '#FFFFFF'}
                  />
                ) : undefined
              }
              onPress={() => handleSelectPlan(plan)}
            />
            {isCurrent && currentTier !== 'free' ? (
              <SaathButton
                label={canceling ? 'Cancelling membership...' : 'Cancel membership'}
                variant="muted"
                disabled={canceling}
                onPress={requestCancelMembership}
                style={{ marginTop: 8 }}
              />
            ) : null}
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
          marginBottom: 14,
        }}
      >
        <SaathText variant="h3" style={{ marginBottom: 12 }}>
          Plan Comparison
        </SaathText>
        {[
          {
            label: 'Daily Interests',
            values: plans.map((p) => p.limits.dailyInterests),
          },
          {
            label: 'Profile Boost',
            values: plans.map((p) => p.limits.profileBoost),
          },
          {
            label: 'View Contacts',
            values: plans.map((p) => p.limits.viewContacts),
          },
          {
            label: 'Direct Chat',
            values: plans.map((p) => p.limits.directChat),
          },
          {
            label: 'VIP Advisor',
            values: plans.map((p) => p.limits.dedicatedAdvisor),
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
              {plans.map((plan, idx) => {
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

      {history.length > 0 ? (
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: 20,
            padding: 16,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <SaathText variant="h3" style={{ marginBottom: 10 }}>
            Stripe Payment History
          </SaathText>
          {history.map((item) => (
            <View
              key={item.id}
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingVertical: 8,
                borderTopWidth: 1,
                borderTopColor: colors.border,
              }}
            >
              <View style={{ flex: 1 }}>
                <SaathText variant="bodySemibold">
                  {item.tier.toUpperCase()} · ₹{item.amountInr}
                </SaathText>
                <SaathText variant="caption" numberOfLines={1}>
                  {item.stripePaymentIntentId}
                </SaathText>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <SaathText variant="caption" color={colors.success}>
                  {item.status.toUpperCase()}
                </SaathText>
                <SaathText variant="caption">
                  {formatRelativeTime(item.createdAt)}
                </SaathText>
              </View>
            </View>
          ))}
        </View>
      ) : null}

      <BottomSheetModal
        visible={checkoutSheet !== null}
        onClose={() => setCheckoutSheet(null)}
        title="Stripe Checkout (Test Mode)"
      >
        {checkoutSheet ? (
          <View style={{ gap: 12 }}>
            <View
              style={{
                backgroundColor: colors.bg,
                borderRadius: 14,
                padding: 14,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <SaathText variant="caption">Selected Plan</SaathText>
              <SaathText variant="h2" style={{ marginTop: 2 }}>
                {checkoutSheet.plan.name} · {checkoutSheet.plan.priceLabel}/mo
              </SaathText>
              <SaathText variant="caption" style={{ marginTop: 6 }}>
                PaymentIntent: {checkoutSheet.intent.paymentIntentId}
              </SaathText>
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                backgroundColor: colors.soft,
                borderRadius: 14,
                padding: 12,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <CreditCard size={18} color={colors.purple} />
              <View style={{ flex: 1 }}>
                <SaathText variant="bodySemibold" style={{ fontSize: 14 }}>
                  Stripe Test Card •••• 4242
                </SaathText>
                <SaathText variant="caption">
                  Exp 12/30 · Simulated test confirmation (no real charge)
                </SaathText>
              </View>
              <ShieldCheck size={18} color={colors.success} />
            </View>

            <SaathButton
              label={`Confirm & Pay ${checkoutSheet.plan.priceLabel}`}
              loading={confirming}
              onPress={handleConfirmTestPayment}
            />
          </View>
        ) : null}
      </BottomSheetModal>
    </ScreenContainer>
  );
}

import { useState } from 'react';
import { Check, Crown, ShieldCheck, Sparkles, Tag, X } from 'lucide-react';
import { subscriptionsApi } from '../api';
import { useLanguage } from '../context/LanguageContext';

export default function MembershipPage({
  plans = [],
  plansLoading = false,
  plansError = false,
  onRetryPlans,
  userPlan = 'Free',
  subscription = null,
  onOpenPlanModal,
  onCancelPlan,
  onActivateBoost,
  isCancellingPlan = false,
}) {
  const { t } = useLanguage();
  const [billing, setBilling] = useState('monthly');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const rawNorm = String(subscription?.tier || userPlan || 'Free').toLowerCase().replace(/\s+plan$/, '');
  const normalizedPlan = rawNorm === 'silver' ? 'basic' : rawNorm === 'platinum' ? 'premium' : rawNorm;
  const activePlanObj = plans.find(
    (p) => String(p.id || p.name || '').toLowerCase() === normalizedPlan
  );
  const hasPaidPlan = normalizedPlan !== 'free';
  const defaultPaidTier =
    plans.find((p) => Number(p.monthly ?? p.priceMonthlyInr ?? 0) > 0)?.id || 'gold';

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCouponError('Please enter a coupon code first.');
      return;
    }
    if (!/^[A-Z0-9_-]{3,30}$/.test(code)) {
      setCouponError('Coupon code must be 3–30 letters or numbers.');
      return;
    }
    setApplyingCoupon(true);
    setCouponError('');
    try {
      const res = await subscriptionsApi.validateCoupon(code, defaultPaidTier, billing);
      const data = res?.data || res;
      setAppliedCoupon(data);
      setCouponInput(data.code || code);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err?.message || 'Invalid or inactive coupon code');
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

  const activeMonthlyPrice = Number(activePlanObj?.monthly ?? activePlanObj?.priceMonthlyInr ?? 0);

  return (
    <div className="w-full px-4 sm:px-8 py-6 space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="px-3 py-1 rounded-full text-xs font-bold badge-verified inline-flex items-center gap-1.5">
            <Crown className="w-3.5 h-3.5 text-amber-500" />
            {t('transparentPricing')}
          </span>
          <h1 className="font-serif-brand text-3xl sm:text-4xl font-bold mt-2">
            {t('choosePlan')}
          </h1>
          <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            Simple, transparent pricing with instant activation and zero hidden fees.
          </p>
        </div>
        <div className="inline-flex items-center p-1 rounded-2xl surface-subtle self-start border" style={{ borderColor: 'var(--border-soft)' }}>
          {[
            { id: 'weekly', label: 'Weekly' },
            { id: 'monthly', label: 'Monthly' },
            { id: 'annual', label: 'Annual · Save 20%' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setBilling(opt.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                billing === opt.id ? 'btn-primary shadow-xs' : 'hover:opacity-80'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Coupon Code Bar */}
      <form
        onSubmit={handleApplyCoupon}
        className="surface-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl surface-subtle flex items-center justify-center shrink-0">
            <Tag className="w-4 h-4" style={{ color: 'var(--brand-primary)' }} />
          </div>
          <div>
            <div className="text-xs font-bold">Have a promo or coupon code?</div>
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Apply a valid coupon before upgrading to unlock an instant discount.
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={couponInput}
            onChange={(e) => {
              setCouponInput(e.target.value.toUpperCase());
              if (couponError) setCouponError('');
            }}
            placeholder="e.g. LAVENTRA20"
            className="px-3.5 py-2 rounded-xl input-surface text-xs font-semibold uppercase tracking-wide w-44 sm:w-48"
          />
          {appliedCoupon ? (
            <button
              type="button"
              onClick={() => {
                setAppliedCoupon(null);
                setCouponInput('');
                setCouponError('');
              }}
              className="px-3.5 py-2 rounded-xl surface-subtle text-xs font-bold inline-flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Remove
            </button>
          ) : (
            <button
              type="submit"
              disabled={applyingCoupon}
              className="px-4 py-2 rounded-xl btn-primary text-xs font-bold disabled:opacity-60"
            >
              {applyingCoupon ? 'Checking...' : 'Apply'}
            </button>
          )}
        </div>
      </form>
      {appliedCoupon && (
        <div className="text-xs font-semibold text-emerald-600 px-1 flex items-center gap-1.5">
          <Check className="w-3.5 h-3.5" />
          <span>Coupon {appliedCoupon.code} applied ({appliedCoupon.discount}) — discounted prices shown below.</span>
        </div>
      )}
      {couponError && (
        <div className="text-xs font-semibold text-rose-600 px-1">
          {couponError}
        </div>
      )}

      {plansLoading ? (
        <div className="surface-card rounded-3xl p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
          Loading membership plans...
        </div>
      ) : plansError ? (
        <div className="surface-card rounded-3xl p-10 text-center space-y-3">
          <p className="text-sm text-rose-600 font-medium">Failed to load membership plans.</p>
          {onRetryPlans && (
            <button
              type="button"
              onClick={onRetryPlans}
              className="px-4 py-2 rounded-xl btn-primary text-xs font-bold"
            >
              Retry
            </button>
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {plans.map((plan) => {
            const planId = String(plan.id || plan.name || '').toLowerCase();
            const planMonthly = Number(plan.monthly ?? plan.priceMonthlyInr ?? 0);
            const isWeeklyNamed =
              planId.includes('week') ||
              String(plan.name || '').toLowerCase().includes('week') ||
              String(plan.durationLabel || '').toLowerCase().includes('week');

            const basePrice =
              planMonthly <= 0
                ? 0
                : isWeeklyNamed
                  ? (plan.weekly ?? planMonthly)
                  : billing === 'weekly'
                    ? (plan.weekly ?? Math.max(1, Math.round(planMonthly * 0.35)))
                    : billing === 'annual'
                      ? Math.round(planMonthly * 0.8)
                      : planMonthly;
            const price = applyCouponToPrice(basePrice);
            const hasDiscount = appliedCoupon && basePrice > 0 && price < basePrice;

            const isActive = normalizedPlan === planId;
            const isPaidActive = isActive && normalizedPlan !== 'free';
            const isFreePlan = planMonthly <= 0 || planId === 'free';
            const isRecommended = Boolean(plan.recommended || plan.highlight || planId === 'gold');
            const isLowerPaidTier =
              hasPaidPlan && !isActive && !isFreePlan && planMonthly < activeMonthlyPrice;
            const isHigherPaidTier =
              hasPaidPlan && !isActive && !isFreePlan && planMonthly > activeMonthlyPrice;
            const isBlockedByActivePaid =
              hasPaidPlan && !isActive && isFreePlan;

            const isDisabled =
              (isActive && isFreePlan) ||
              isLowerPaidTier ||
              isBlockedByActivePaid ||
              (isPaidActive && isCancellingPlan);

            const unitLabel =
              price === 0
                ? 'Forever'
                : isWeeklyNamed || billing === 'weekly'
                  ? '/wk'
                  : billing === 'annual'
                    ? `/mo · ₹${price * 12}/yr`
                    : '/mo';

            const ctaLabel = isPaidActive
              ? isCancellingPlan
                ? 'Cancelling...'
                : `Cancel ${plan.name} Plan`
              : isActive
                ? '✓ Current Plan'
                : hasPaidPlan && isFreePlan
                  ? `Active: ${activePlanObj?.name || userPlan}`
                  : isLowerPaidTier
                    ? `Included in ${activePlanObj?.name || 'Active Plan'}`
                    : isHigherPaidTier
                      ? `Upgrade to ${plan.name}`
                      : `Choose ${plan.name}`;

            return (
              <article
                key={plan.id}
                className={`surface-card rounded-3xl p-5 sm:p-6 flex flex-col relative transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${
                  isActive
                    ? 'ring-2 ring-emerald-500 shadow-md'
                    : isRecommended
                      ? 'ring-2 ring-amber-400 shadow-md'
                      : ''
                }`}
              >
                <div className="min-h-7 mb-3 flex items-center justify-between gap-2">
                  {isActive ? (
                    <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-600 inline-flex items-center gap-1">
                      <Check className="w-3 h-3" /> Active Plan
                    </span>
                  ) : (plan.badge || isRecommended) ? (
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 ${
                        isRecommended ? 'btn-gold' : 'badge-verified'
                      }`}
                    >
                      {isRecommended && <Sparkles className="w-3 h-3" />}
                      {plan.badge || 'Recommended'}
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold surface-subtle" style={{ color: 'var(--text-muted)' }}>
                      {isFreePlan ? 'Starter' : isWeeklyNamed ? 'Short Trial' : 'Standard'}
                    </span>
                  )}
                </div>

                <div className="flex items-start justify-between gap-2 pb-4 border-b" style={{ borderColor: 'var(--border-soft)' }}>
                  <div className="min-w-0">
                    <h3 className="font-serif-brand text-xl font-bold truncate">{plan.name}</h3>
                    <p className="text-[11px] mt-0.5 line-clamp-2" style={{ color: 'var(--text-muted)' }}>
                      {plan.subtitle}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="flex items-baseline justify-end gap-1.5">
                      {hasDiscount && (
                        <span className="text-xs line-through opacity-60">₹{basePrice}</span>
                      )}
                      <span className="text-2xl font-bold" style={{ color: 'var(--brand-primary)' }}>
                        ₹{price}
                      </span>
                    </div>
                    <div className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                      {unitLabel}
                    </div>
                  </div>
                </div>

                <ul className="mt-4 space-y-2.5 text-xs flex-1">
                  {(plan.features || []).map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span className="leading-snug">{f}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  disabled={isDisabled}
                  onClick={() => {
                    if (isPaidActive) {
                      onCancelPlan?.();
                    } else if (!isDisabled) {
                      onOpenPlanModal(plan.id, isWeeklyNamed ? 'weekly' : billing, appliedCoupon?.code);
                    }
                  }}
                  className={`mt-5 w-full py-2.5 px-3 rounded-xl text-xs font-bold transition ${
                    isPaidActive
                      ? 'btn-secondary text-rose-600 border border-rose-500/30 hover:bg-rose-500/10'
                      : isDisabled
                        ? 'surface-subtle opacity-65 cursor-not-allowed'
                        : plan.highlight
                          ? 'btn-gold'
                          : 'btn-primary'
                  }`}
                >
                  {ctaLabel}
                </button>
              </article>
            );
          })}
        </div>
      )}

      {/* Current Membership Summary */}
      <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Crown className="w-4 h-4 text-amber-500" />
              Current Membership: {activePlanObj?.name || userPlan || 'Free'}
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {subscription?.expiresAt
                ? `Valid until ${new Date(subscription.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`
                : activePlanObj?.subtitle || 'Upgrade anytime for unlimited likes, Super Likes & advanced filters.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {(subscription?.usage?.boosts?.remaining ?? 0) > 0 && onActivateBoost && (
              <button
                type="button"
                onClick={onActivateBoost}
                className="px-3.5 py-1.5 rounded-xl btn-gold text-xs font-bold inline-flex items-center gap-1"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Activate Boost ({subscription.usage.boosts.remaining} left)
              </button>
            )}
            <span className="px-3 py-1 rounded-full badge-verified text-[11px] font-semibold">
              {subscription?.status ? subscription.status.toUpperCase() : 'ACTIVE'}
            </span>
            <span className="text-[11px] inline-flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              Secured by Cashfree
            </span>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
          <div className="surface-subtle rounded-xl p-3">
            <div style={{ color: 'var(--text-muted)' }}>Daily Likes</div>
            <div className="font-bold mt-0.5">
              {subscription?.usage?.dailyLikes?.allowed === null
                ? 'Unlimited'
                : `${subscription?.usage?.dailyLikes?.remaining ?? 20} / ${subscription?.usage?.dailyLikes?.allowed ?? 20} left`}
            </div>
          </div>
          <div className="surface-subtle rounded-xl p-3">
            <div style={{ color: 'var(--text-muted)' }}>Monthly Super Likes</div>
            <div className="font-bold mt-0.5">
              {subscription?.usage?.superLikes
                ? `${subscription.usage.superLikes.remaining} / ${subscription.usage.superLikes.allowed} left`
                : `${activePlanObj?.limits?.monthlySuperLikes ?? 0} / mo`}
            </div>
          </div>
          <div className="surface-subtle rounded-xl p-3">
            <div style={{ color: 'var(--text-muted)' }}>Monthly Boosts</div>
            <div className="font-bold mt-0.5">
              {subscription?.usage?.boosts
                ? `${subscription.usage.boosts.remaining} / ${subscription.usage.boosts.allowed} left`
                : `${activePlanObj?.limits?.monthlyBoosts ?? 0} / mo`}
            </div>
          </div>
          <div className="surface-subtle rounded-xl p-3">
            <div style={{ color: 'var(--text-muted)' }}>Filter Level</div>
            <div className="font-bold mt-0.5 uppercase">
              {subscription?.limits?.filterLevel || activePlanObj?.limits?.filterLevel || normalizedPlan}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

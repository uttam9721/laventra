import { useState } from 'react';
import { Check, Crown, Tag, X } from 'lucide-react';
import { subscriptionsApi } from '../api';
import { useLanguage } from '../context/LanguageContext';

export default function MembershipPage({
  plans = [],
  plansLoading = false,
  plansError = false,
  onRetryPlans,
  userPlan = 'Free',
  onOpenPlanModal,
  onCancelPlan,
  isCancellingPlan = false,
}) {
  const { t } = useLanguage();
  const [billing, setBilling] = useState('monthly');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setApplyingCoupon(true);
    setCouponError('');
    try {
      const res = await subscriptionsApi.validateCoupon(code, 'gold', billing);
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
  const normalizedPlan = String(userPlan || 'Free').toLowerCase().replace(/\s+plan$/, '');
  const activePlanObj = plans.find(
    (p) =>
      String(p.id || p.name || '').toLowerCase() ===
      normalizedPlan
  );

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
        </div>
        <div className="inline-flex items-center p-1 rounded-2xl surface-subtle self-start">
          <button
            type="button"
            onClick={() => setBilling('weekly')}
            className={`px-4 py-2 rounded-xl text-xs font-bold ${
              billing === 'weekly' ? 'btn-primary' : ''
            }`}
          >
            Weekly
          </button>
          <button
            type="button"
            onClick={() => setBilling('monthly')}
            className={`px-4 py-2 rounded-xl text-xs font-bold ${
              billing === 'monthly' ? 'btn-primary' : ''
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBilling('annual')}
            className={`px-4 py-2 rounded-xl text-xs font-bold ${
              billing === 'annual' ? 'btn-primary' : ''
            }`}
          >
            Annual (Save 20%)
          </button>
        </div>
      </div>

      {/* Coupon Code Bar */}
      <form
        onSubmit={handleApplyCoupon}
        className="surface-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl surface-subtle flex items-center justify-center shrink-0">
            <Tag className="w-4 h-4" style={{ color: 'var(--brand-primary)' }} />
          </div>
          <div>
            <div className="text-xs font-bold">Have a promo / coupon code?</div>
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Apply an admin coupon before upgrading to get instant discount.
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={couponInput}
            onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
            placeholder="e.g. LAVENTRA20"
            className="px-3 py-2 rounded-xl input-surface text-xs uppercase w-40 sm:w-44"
          />
          {appliedCoupon ? (
            <button
              type="button"
              onClick={() => {
                setAppliedCoupon(null);
                setCouponInput('');
                setCouponError('');
              }}
              className="px-3 py-2 rounded-xl surface-subtle text-xs font-bold inline-flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Remove
            </button>
          ) : (
            <button
              type="submit"
              disabled={applyingCoupon || !couponInput.trim()}
              className="px-4 py-2 rounded-xl btn-primary text-xs font-bold disabled:opacity-60"
            >
              {applyingCoupon ? 'Checking...' : 'Apply'}
            </button>
          )}
        </div>
      </form>
      {appliedCoupon && (
        <div className="text-xs font-semibold text-emerald-600 px-1">
          ✓ Coupon {appliedCoupon.code} applied ({appliedCoupon.discount}) — discounted prices shown below.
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
            const PLAN_RANK = { free: 0, silver: 1, gold: 2, premium: 3 };
            const planId = String(plan.id || '').toLowerCase();
            const currentRank = PLAN_RANK[normalizedPlan] ?? 0;
            const planRank = PLAN_RANK[planId] ?? 0;
            const basePrice =
              billing === 'weekly'
                ? (plan.weekly ?? Math.max(1, Math.round((plan.monthly || 0) * 0.35)))
                : billing === 'annual'
                  ? plan.annual
                  : plan.monthly;
            const price = applyCouponToPrice(basePrice);
            const isActive = normalizedPlan === planId;
            const isPaidActive = isActive && normalizedPlan !== 'free';
            const isLowerTier = planRank < currentRank;
            const isDisabled = (isActive && normalizedPlan === 'free') || isLowerTier || (isPaidActive && isCancellingPlan);
            return (
              <div
                key={plan.id}
                className={`surface-card rounded-3xl p-5 flex flex-col relative ${
                  isActive
                    ? 'ring-2 ring-emerald-500'
                    : plan.highlight
                    ? 'ring-2 ring-amber-500'
                    : ''
                }`}
              >
                {isActive ? (
                  <span className="self-start mb-3 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-500">
                    ✓ Active Plan
                  </span>
                ) : plan.badge ? (
                  <span
                    className={`self-start mb-3 px-3 py-1 rounded-full text-[11px] font-bold ${
                      plan.highlight ? 'btn-gold' : 'badge-verified'
                    }`}
                  >
                    {plan.badge}
                  </span>
                ) : (
                  <div className="h-6 mb-3" />
                )}
                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <h3 className="font-serif-brand text-xl font-bold">{plan.name}</h3>
                    <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {plan.subtitle}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold" style={{ color: 'var(--brand-primary)' }}>
                      ₹{price}
                    </div>
                    <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                      {price === 0 ? 'Forever' : billing === 'weekly' ? '/wk' : billing === 'annual' ? `/mo · ₹${price * 12}/yr` : '/mo'}
                    </div>
                  </div>
                </div>
                <ul className="mt-4 space-y-2 text-xs flex-1">
                  {(plan.features || []).map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{f}</span>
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
                      onOpenPlanModal(plan.id, billing, appliedCoupon?.code);
                    }
                  }}
                  className={`mt-5 w-full py-2.5 rounded-xl ${
                    isPaidActive
                      ? 'btn-secondary text-rose-600 border border-rose-500/30 hover:bg-rose-500/10'
                      : isDisabled
                      ? 'surface-subtle opacity-70 cursor-default'
                      : plan.highlight
                      ? 'btn-gold'
                      : 'btn-primary'
                  } text-xs font-bold`}
                >
                  {isPaidActive
                    ? isCancellingPlan
                      ? 'Cancelling...'
                      : `Cancel ${plan.name} Plan`
                    : isActive
                    ? '✓ Active Plan'
                    : isLowerTier
                    ? `Included in ${activePlanObj?.name || 'Active Plan'}`
                    : `Upgrade to ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Current Membership Summary */}
      <div className="grid gap-5">
        <div className="surface-card rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Crown className="w-4 h-4 text-amber-500" />
              Current Membership: {activePlanObj?.name || userPlan || 'Free'}
            </h2>
            <span className="px-2.5 py-0.5 rounded-full badge-verified text-[11px] font-semibold">
              Active
            </span>
          </div>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {activePlanObj?.subtitle || 'Upgrade anytime for priority matching & unlimited contacts.'}
          </p>
          {activePlanObj?.limits && (
            <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
              <div className="surface-subtle rounded-xl p-2.5">
                <div style={{ color: 'var(--text-muted)' }}>Daily Interests</div>
                <div className="font-bold mt-0.5">{activePlanObj.limits.dailyInterests}</div>
              </div>
              <div className="surface-subtle rounded-xl p-2.5">
                <div style={{ color: 'var(--text-muted)' }}>Profile Boost</div>
                <div className="font-bold mt-0.5">{activePlanObj.limits.profileBoost}</div>
              </div>
            </div>
          )}
        </div>

        {/* Recent Upgrade & Billing History hidden as redundant
        <div className="surface-card rounded-3xl p-5 space-y-3">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Receipt className="w-4 h-4" style={{ color: 'var(--brand-primary)' }} />
            Recent Upgrade &amp; Billing History
          </h2>
          {paymentHistory.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              No paid upgrades recorded yet. Select Silver, Gold, or Premium above to upgrade.
            </p>
          ) : (
            <div className="space-y-2 max-h-36 overflow-y-auto">
              {paymentHistory.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between text-xs surface-subtle rounded-xl px-3 py-2"
                >
                  <div>
                    <span className="font-bold capitalize">{item.tier} Plan</span>
                    <span className="ml-2 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold">₹{item.amountInr}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-600">
                      {item.status === 'succeeded' ? 'Paid' : item.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        */}
      </div>
    </div>
  );
}

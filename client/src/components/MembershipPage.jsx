import { useState } from 'react';
import { Check, Crown } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function MembershipPage({
  plans = [],
  plansLoading = false,
  plansError = false,
  onRetryPlans,
  userPlan = 'Free',
  onOpenPlanModal,
}) {
  const { t } = useLanguage();
  const [billing, setBilling] = useState('monthly');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6 animate-fade-up">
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
            const price = billing === 'annual' ? plan.annual : plan.monthly;
            const isActive =
              String(userPlan || 'Free').toLowerCase() ===
              String(plan.id || '').toLowerCase();
            return (
              <div
                key={plan.id}
                className={`surface-card rounded-3xl p-5 flex flex-col relative ${
                  plan.highlight ? 'ring-2 ring-amber-500' : ''
                }`}
              >
                {plan.badge ? (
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
                      {price === 0 ? 'Forever' : '/mo'}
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
                  onClick={() => onOpenPlanModal(plan.id)}
                  className={`mt-5 w-full py-2.5 rounded-xl ${
                    isActive
                      ? 'surface-subtle opacity-80'
                      : plan.highlight
                      ? 'btn-gold'
                      : 'btn-primary'
                  } text-xs font-bold`}
                >
                  {isActive ? '✓ Active Plan' : `Choose ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

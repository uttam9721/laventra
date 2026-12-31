import { useState } from 'react';
import { X, Check, Crown, ShieldCheck, Sparkles, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function OtpLoginModal({ onClose, onLoginSuccess }) {
  const { sendOtp, verifyOtp } = useAuth();
  const [mode, setMode] = useState('otp'); // 'otp' | 'password'
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await sendOtp(phone.trim(), '+91');
      setOtpSent(true);
    } catch (err) {
      setError(err.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await verifyOtp(phone.trim(), otp.trim(), '+91');
      onLoginSuccess(res);
    } catch (err) {
      setError(err.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = (e) => {
    e.preventDefault();
    setError(
      'Backend uses Twilio Mobile OTP for secure login. Please switch to Mobile OTP tab.'
    );
  };

  return (
    <div className="p-6 sm:p-7 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-serif-brand text-2xl font-bold">
          Login · Laventra
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="w-9 h-9 rounded-xl btn-secondary flex items-center justify-center"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Login Mode Tabs */}
      <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl surface-subtle">
        <button
          type="button"
          onClick={() => {
            setMode('otp');
            setError('');
          }}
          className={`py-2 rounded-xl text-xs font-bold transition ${
            mode === 'otp' ? 'btn-primary' : ''
          }`}
        >
          Mobile OTP
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('password');
            setError('');
          }}
          className={`py-2 rounded-xl text-xs font-bold transition ${
            mode === 'password' ? 'btn-primary' : ''
          }`}
        >
          Email / Password
        </button>
      </div>

      {error && (
        <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 text-xs font-medium">
          {error}
        </div>
      )}

      {mode === 'otp' ? (
        <>
          <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
            {otpSent
              ? `Enter the 6-digit OTP sent to +91 ${phone}.`
              : 'Sign in or register with your 10-digit mobile number via OTP.'}
          </p>
          {!otpSent ? (
            <form onSubmit={handleSendOtp} className="space-y-3.5">
              <input
                type="tel"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
                required
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl btn-primary text-sm font-bold disabled:opacity-60"
              >
                {loading ? 'Sending OTP...' : 'Send OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-3.5">
              <input
                type="text"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="6-digit OTP"
                className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm tracking-widest font-bold"
                required
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl btn-primary text-sm font-bold disabled:opacity-60"
              >
                {loading ? 'Verifying...' : 'Verify & Login'}
              </button>
            </form>
          )}
        </>
      ) : (
        <form onSubmit={handlePasswordLogin} className="space-y-3.5">
          <input
            type="text"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="Email or Mobile Number"
            className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
            required
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
            required
          />
          <button
            type="submit"
            className="w-full py-3 rounded-xl btn-primary text-sm font-bold"
          >
            Login
          </button>
        </form>
      )}
    </div>
  );
}

export function PlanModal({
  plan,
  billing = 'monthly',
  isActivating = false,
  onClose,
  onActivate,
}) {
  const [error, setError] = useState('');
  if (!plan) return null;
  const price = billing === 'annual' ? plan.annual : plan.monthly;
  const isFree = Number(price) === 0;
  const annualTotal = Number(price) * 12;

  const handleConfirm = async () => {
    setError('');
    try {
      await onActivate(plan.id);
    } catch (err) {
      setError(err?.message || 'Unable to activate membership plan.');
    }
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
          >
            <Crown className="w-4 h-4" />
          </div>
          <h3 className="font-serif-brand text-2xl font-bold">
            {plan.name} Membership
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={isActivating}
          className="w-9 h-9 rounded-xl btn-secondary flex items-center justify-center disabled:opacity-50"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="surface-subtle rounded-2xl p-4 flex justify-between items-center gap-3">
        <div>
          <div className="font-bold text-sm">
            {plan.name} · {billing === 'annual' ? 'Annual Plan (20% Off)' : 'Monthly Plan'}
          </div>
          <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {plan.subtitle}
          </div>
        </div>
        <div className="text-right shrink-0">
          <div
            className="text-xl font-bold"
            style={{ color: 'var(--brand-primary)' }}
          >
            ₹{price}
            {isFree ? '' : '/mo'}
          </div>
          {!isFree && billing === 'annual' && (
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              ₹{annualTotal} billed yearly
            </div>
          )}
        </div>
      </div>

      {Array.isArray(plan.features) && plan.features.length > 0 && (
        <ul className="space-y-2 text-xs px-1">
          {plan.features.map((feat) => (
            <li key={feat} className="flex items-start gap-2">
              <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>{feat}</span>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 text-xs font-medium">
          {error}
        </div>
      )}

      <button
        type="button"
        disabled={isActivating}
        onClick={handleConfirm}
        className={`w-full py-3 rounded-xl text-sm font-bold disabled:opacity-60 ${
          plan.highlight ? 'btn-gold' : 'btn-primary'
        }`}
      >
        {isActivating
          ? 'Activating Membership...'
          : isFree
            ? 'Switch to Free Plan'
            : `Upgrade & Activate ${plan.name} (₹${billing === 'annual' ? annualTotal : price})`}
      </button>

      <div
        className="flex items-center justify-center gap-1.5 text-[11px]"
        style={{ color: 'var(--text-muted)' }}
      >
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
        <span>Instant activation · Cancel or switch anytime</span>
      </div>
    </div>
  );
}

export function PlanAccessModal({
  plans = [],
  currentPlan = 'free',
  feature = 'advancedFilters',
  limit,
  used,
  onRetryPlans,
  onChoosePlan,
  onClose,
}) {
  const isLikeLimit = feature === 'dailyInterests' || feature === 'dailyLikes';
  const normalizedCurrentPlan = String(currentPlan || 'free').toLowerCase();
  const hasPaidPlan = normalizedCurrentPlan !== 'free';
  const currentPlanObj = plans.find((p) => String(p.id || p.tier || '').toLowerCase() === normalizedCurrentPlan);
  const currentMonthly = Number(currentPlanObj?.monthly ?? currentPlanObj?.priceMonthlyInr ?? 0);

  const featureTitles = {
    dailyLikes: 'Daily Like limit reached',
    dailyInterests: 'Daily Like limit reached',
    superLike: 'Unlock Super Likes',
    superLikeMessage: 'Send a message with Super Like',
    profileBoost: 'Boost your profile visibility',
    advancedFilters: 'Unlock Advanced Search Filters',
    profileVisitors: 'See who viewed your profile',
    whoLikedMe: 'See Who Likes You',
  };
  const featureDescriptions = {
    dailyLikes: `You have used ${used ?? limit ?? 20} of your ${limit ?? 20} daily Likes on the Free plan. Upgrade to Basic (₹49/mo) for Unlimited Likes.`,
    dailyInterests: `You have used ${used ?? limit ?? 20} of your ${limit ?? 20} daily Likes. Upgrade to Basic (₹49/mo) for Unlimited Likes.`,
    superLike: 'Stand out with Super Likes! Basic includes 5/mo, Gold includes 20/mo, and Premium includes 50/mo.',
    superLikeMessage: 'Attaching a personal message with your Super Like is exclusive to Premium (₹149/mo).',
    profileBoost: 'Get seen by more singles! Gold includes 1 Boost/mo and Premium includes 3 Boosts/mo.',
    advancedFilters: 'Upgrade your plan to unlock height, education, profession, lifestyle, distance, and compatibility filters.',
    profileVisitors: 'See who visited your profile with Basic (₹49/mo) or higher.',
    whoLikedMe: 'See everyone who already liked your profile with Gold (₹99/mo) or Premium (₹149/mo).',
  };

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-5 max-h-[calc(100dvh-2rem)] overflow-y-auto">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}>
            {isLikeLimit ? <Lock className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
          </div>
          <div>
            <h3 className="font-serif-brand text-xl sm:text-2xl font-bold">
              {featureTitles[feature] || 'Upgrade Your Plan'}
            </h3>
            <p className="mt-1 text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              {featureDescriptions[feature] || 'Upgrade to unlock premium dating features and advanced search filters.'}
            </p>
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Close plans" className="w-9 h-9 rounded-xl btn-secondary flex items-center justify-center shrink-0">
          <X className="w-4 h-4" />
        </button>
      </div>

      {plans.length ? (
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {plans.map((plan) => {
            const id = String(plan.id || plan.tier || '').toLowerCase();
            const planMonthly = Number(plan.monthly ?? plan.priceMonthlyInr ?? 0);
            const active = id === normalizedCurrentPlan;
            const isHigherTier = planMonthly > currentMonthly;
            const isRecommended = Boolean(plan.recommended || plan.highlight || id === 'gold');
            const blockedByActivePlan = hasPaidPlan && !active && !isHigherTier && id !== 'free';
            return (
              <article key={id} className={`surface-card rounded-2xl p-4 flex flex-col min-w-0 ${isRecommended ? 'ring-2 ring-amber-400' : ''}`}>
                {(plan.badge || isRecommended) && <span className={`self-start mb-2 px-2.5 py-1 rounded-full text-[10px] font-bold ${isRecommended ? 'btn-gold' : 'badge-verified'}`}>{plan.badge || 'Recommended'}</span>}
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-serif-brand text-lg font-bold">{plan.name}</h4>
                  <div className="text-right shrink-0">
                    <div className="text-lg font-bold" style={{ color: 'var(--brand-primary)' }}>₹{plan.monthly ?? plan.priceMonthlyInr ?? 0}</div>
                    <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{Number(plan.monthly ?? plan.priceMonthlyInr ?? 0) ? '/mo' : 'Forever'}</div>
                  </div>
                </div>
                <p className="text-[11px] mt-0.5 min-h-8" style={{ color: 'var(--text-muted)' }}>{plan.subtitle || plan.tagline}</p>
                <ul className="space-y-2 my-3 flex-1 text-[11px] leading-snug">
                  {(plan.features || []).map((featureText) => (
                    <li key={featureText} className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-px" />
                      <span>{featureText}</span>
                    </li>
                  ))}
                </ul>
                <button type="button" disabled={active || blockedByActivePlan} onClick={() => onChoosePlan(id)} className={`w-full min-h-10 px-2 py-2 rounded-xl text-xs font-bold disabled:cursor-default ${active || blockedByActivePlan ? 'btn-secondary' : 'btn-primary'}`}>
                  {active ? 'Active plan' : blockedByActivePlan ? 'Included in plan' : hasPaidPlan && id === 'free' ? 'Cancel current plan' : isHigherTier ? `Upgrade to ${plan.name}` : `Choose ${plan.name}`}
                </button>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="surface-subtle rounded-2xl p-5 text-sm text-center space-y-3" style={{ color: 'var(--text-muted)' }}>
          <p>Membership plans are temporarily unavailable.</p>
          {onRetryPlans && <button type="button" onClick={onRetryPlans} className="px-4 py-2 rounded-xl btn-secondary text-xs font-bold">Retry loading plans</button>}
        </div>
      )}
      <div className="flex items-center justify-center gap-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
        <span>Secure checkout · Your selected plan activates after confirmation</span>
      </div>
    </div>
  );
}

export function CancelMembershipModal({
  planName = 'Paid',
  isCancelling = false,
  onConfirm,
  onClose,
}) {
  const [error, setError] = useState('');
  const handleCancel = async () => {
    setError('');
    try {
      await onConfirm();
    } catch (err) {
      setError(err?.message || 'Unable to cancel your membership. Please try again.');
    }
  };

  return (
    <div className="p-5 sm:p-6 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-rose-500/10 text-rose-600">
            <X className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-serif-brand text-xl font-bold">Cancel {planName} membership?</h3>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>Please review what happens next.</p>
          </div>
        </div>
        <button type="button" onClick={onClose} disabled={isCancelling} aria-label="Close cancellation" className="w-9 h-9 rounded-xl btn-secondary flex items-center justify-center shrink-0">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="surface-subtle rounded-2xl p-4 text-sm leading-relaxed space-y-2">
        <p>Your plan will switch to Free immediately, and paid features will stop working.</p>
        <p style={{ color: 'var(--text-muted)' }}>This cancellation does not issue a refund for the completed purchase. Your payment will remain in billing history.</p>
      </div>
      {error && <p role="alert" className="rounded-xl bg-rose-500/10 p-3 text-xs text-rose-600">{error}</p>}
      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
        <button type="button" onClick={onClose} disabled={isCancelling} className="px-4 py-2.5 rounded-xl btn-secondary text-sm font-semibold">Keep membership</button>
        <button type="button" onClick={handleCancel} disabled={isCancelling} className="px-4 py-2.5 rounded-xl bg-rose-600 text-white text-sm font-bold disabled:opacity-60">
          {isCancelling ? 'Cancelling...' : 'Confirm cancellation'}
        </button>
      </div>
    </div>
  );
}

export function InfoModal({ title, body, onClose }) {
  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-serif-brand text-2xl font-bold">{title}</h3>
        <button
          type="button"
          onClick={onClose}
          className="w-9 h-9 rounded-xl btn-secondary flex items-center justify-center"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <p
        className="text-sm leading-relaxed"
        style={{ color: 'var(--text-muted)' }}
      >
        {body}
      </p>
      <button
        type="button"
        onClick={onClose}
        className="px-5 py-2 rounded-xl btn-primary text-xs font-bold"
      >
        Okay
      </button>
    </div>
  );
}

export default function Modal({ isOpen, onClose, children, size = 'md' }) {
  if (!isOpen) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className={`surface-card rounded-3xl w-full ${size === 'wide' ? 'max-w-6xl' : 'max-w-md'} overflow-hidden animate-fade-up`}>
        {children}
      </div>
    </div>
  );
}

import { useState } from 'react';
import { X, Check, Crown, ShieldCheck } from 'lucide-react';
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

export default function Modal({ isOpen, onClose, children }) {
  if (!isOpen) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="surface-card rounded-3xl w-full max-w-md overflow-hidden animate-fade-up">
        {children}
      </div>
    </div>
  );
}

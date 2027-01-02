import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Heart,
  ArrowLeft,
  LogOut,
  Eye,
  EyeOff,
  X,
  Crosshair,
  Mail,
  Lock,
  Plus,
  Check,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authApi, locationsApi } from '../api';
import { useRegistrationStepsQuery, useUserQuery } from '../hooks/useLaventraData';
import { detectCurrentLocation, getCachedLocation } from '../utils/location';
import {
  MIN_AGE,
  DRAFT_KEY,
  range,
  MONTHS,
  RELATIONSHIP_GOAL_OPTIONS,
  REGISTRATION_STEPS as FALLBACK_STEPS,
} from '../data/registrationSteps';

const INPUT_CLASS =
  'w-full h-11 px-4 rounded-xl bg-white border border-[#EEDAE3] text-[#141418] placeholder:text-[#A38F98] text-sm outline-none transition focus:border-[#B51E5E] focus:ring-4 focus:ring-[#B51E5E]/10';
const LABEL_CLASS = 'block text-[12.5px] font-semibold text-[#2A1D24] mb-1';
const PRIMARY_BTN_CLASS =
  'w-full h-[46px] rounded-full bg-[#B51E5E] hover:bg-[#9C164F] text-white text-[14.5px] font-semibold transition flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed shadow-[0_8px_20px_-6px_rgba(181,30,94,0.45)]';

function OverlappingRingsMark() {
  return (
    <svg
      width="74"
      height="46"
      viewBox="0 0 74 46"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle
        cx="23"
        cy="23"
        r="19.5"
        stroke="#EC4899"
        strokeWidth="3.5"
      />
      <circle
        cx="51"
        cy="23"
        r="19.5"
        stroke="#C084FC"
        strokeWidth="3.5"
      />
    </svg>
  );
}

function SplitOnboardingShell({
  heroTitle = 'Start with what you want.',
  heroSub = 'Saying it early helps you meet people who want the same thing.',
  footerText = 'Private & verified',
  topRightAction = null,
  onBack = null,
  progressSegments = 0,
  currentSegment = 0,
  progressPct = 0,
  children,
}) {
  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden w-full grid lg:grid-cols-12 bg-[#FCF9FA] text-[#141418]">
      {/* Left Deep Plum Brand Panel (Desktop) */}
      <aside className="hidden lg:flex lg:col-span-5 xl:col-span-4 bg-gradient-to-br from-[#2B092A] via-[#260727] to-[#1D051F] text-white p-8 xl:p-11 flex-col justify-between relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(236,72,153,0.16) 0%, transparent 70%)' }}
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full blur-3xl pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(192,132,252,0.12) 0%, transparent 70%)' }}
        />

        <div className="relative z-10 flex items-center gap-3">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          ) : null}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
              <Heart className="w-4 h-4 text-[#F472B6] fill-[#F472B6]" />
            </div>
            <span className="font-serif-brand font-bold text-xl tracking-tight text-white">
              thelaventra
            </span>
          </div>
        </div>

        <div className="relative z-10 space-y-6 my-auto py-10 max-w-sm">
          <OverlappingRingsMark />
          <div className="space-y-3">
            <h2 className="font-serif-brand text-3xl xl:text-[38px] font-bold text-white leading-[1.14] tracking-tight">
              {heroTitle}
            </h2>
            <p className="text-[15px] text-white/75 leading-relaxed">
              {heroSub}
            </p>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs font-medium text-white/65">
          <span>{footerText}</span>
          <span>100% Private</span>
        </div>
      </aside>

      {/* Right Content Panel */}
      <main className="lg:col-span-7 xl:col-span-8 flex flex-col min-h-screen lg:h-screen lg:overflow-hidden bg-[#FCF9FA]">
        {/* Mobile & Tablet Top Header + Segmented Progress */}
        <div
          className={`${
            !topRightAction && progressSegments === 0 ? 'lg:hidden ' : ''
          }px-4 sm:px-8 pt-4 sm:pt-5 pb-1 space-y-3 max-w-2xl w-full mx-auto lg:max-w-3xl shrink-0`}
        >
          <div className="flex items-center justify-between min-h-[36px]">
            <div className="flex items-center gap-2.5">
              {onBack ? (
                <button
                  type="button"
                  onClick={onBack}
                  aria-label="Go back"
                  className="lg:hidden w-9 h-9 rounded-full flex items-center justify-center text-[#2A1D24] hover:bg-[#F3E6EC] transition"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
              ) : null}
              <div className="lg:hidden flex items-center gap-2">
                <Heart className="w-5 h-5 text-[#B51E5E] fill-[#B51E5E]" />
                <span className="font-serif-brand font-bold text-lg text-[#141418]">
                  thelaventra
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">{topRightAction}</div>
          </div>

          {progressSegments > 0 ? (
            <div className="space-y-1.5">
              <div
                className="grid gap-1"
                style={{ gridTemplateColumns: `repeat(${progressSegments}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: progressSegments }, (_, i) => {
                  const filled = i < currentSegment;
                  return (
                    <div
                      key={i}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        filled ? 'bg-[#B51E5E]' : 'bg-[#EADCE3]'
                      }`}
                    />
                  );
                })}
              </div>
              <div className="flex items-center justify-between text-[11.5px] font-medium text-[#7A6670]">
                <span>
                  Step {currentSegment} of {progressSegments}
                </span>
                <span className="font-semibold text-[#B51E5E]">{progressPct}%</span>
              </div>
            </div>
          ) : null}
        </div>

        {/* Centered Stage */}
        <div className="flex-1 flex items-center justify-center px-4 sm:px-8 py-3 sm:py-5 lg:overflow-y-auto">
          <div className="w-full max-w-[620px] animate-fade-up">{children}</div>
        </div>
      </main>
    </div>
  );
}

function OtpBoxInput({ value = '', onChange, length = 6 }) {
  const inputRefs = useRef([]);
  const digits = Array.from({ length }, (_, idx) => value[idx] || '');

  const handleDigitChange = (idx, raw) => {
    const cleaned = raw.replace(/\D/g, '');
    if (!cleaned) {
      const next = digits.map((d, i) => (i === idx ? '' : d)).join('');
      onChange(next);
      return;
    }
    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, length);
      onChange(pasted);
      const focusIdx = Math.min(pasted.length, length - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }
    const nextArr = [...digits];
    nextArr[idx] = cleaned;
    onChange(nextArr.join(''));
    if (idx < length - 1) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    e.preventDefault();
    onChange(pasted);
    inputRefs.current[Math.min(pasted.length, length - 1)]?.focus();
  };

  return (
    <div className="grid grid-cols-6 gap-2 sm:gap-2.5" onPaste={handlePaste}>
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputRefs.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={idx === 0 ? 'one-time-code' : 'off'}
          maxLength={6}
          value={digit}
          onChange={(e) => handleDigitChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          aria-label={`OTP digit ${idx + 1}`}
          className="h-[52px] w-full rounded-xl bg-[#FDF7F9] border border-[#EEDAE3] text-[#141418] text-center text-lg font-bold outline-none transition focus:bg-white focus:border-[#B51E5E] focus:ring-4 focus:ring-[#B51E5E]/10"
        />
      ))}
    </div>
  );
}

function SelectChip({ label, selected, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full border text-[13.5px] font-medium transition ${
        selected
          ? 'bg-[#B51E5E] border-[#B51E5E] text-white font-semibold shadow-sm'
          : 'bg-[#FDF7F9] border-[#EEDAE3] text-[#2A1D24] hover:border-[#D9AFC2]'
      }`}
    >
      {selected ? <Check className="w-3.5 h-3.5 shrink-0" /> : null}
      <span>{label}</span>
    </button>
  );
}

export function LoginPage({ onLoginSuccess, onGoRegister, onBackHome }) {
  const { loginWithEmail } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [forgotMode, setForgotMode] = useState(false); // false | 'request' | 'reset'
  const [resetEmail, setResetEmail] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resetResendTimer, setResetResendTimer] = useState(0);
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const resetInFlightRef = useRef(false);

  useEffect(() => {
    if (resetResendTimer <= 0) return;
    const t = setTimeout(() => setResetResendTimer((x) => x - 1), 1000);
    return () => clearTimeout(t);
  }, [resetResendTimer]);

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await loginWithEmail(identifier.trim(), password);
      onLoginSuccess?.(res);
    } catch (err) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestReset = async (e) => {
    e?.preventDefault?.();
    if (resetInFlightRef.current) return;
    const targetEmail = (resetEmail || identifier).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setError('Please enter a valid registered email address.');
      return;
    }
    resetInFlightRef.current = true;
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await authApi.forgotPassword({ email: targetEmail });
      setResetEmail(targetEmail);
      setResetResendTimer(30);
      setInfo(res?.message || `A 6-digit reset OTP has been sent to ${targetEmail}.`);
      setForgotMode('reset');
    } catch (err) {
      setError(err.message || 'Unable to send reset OTP');
    } finally {
      resetInFlightRef.current = false;
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const cleanEmail = resetEmail.trim().toLowerCase();
      const res = await authApi.resetPassword({
        email: cleanEmail,
        otp: resetOtp.trim(),
        newPassword,
      });
      setIdentifier(cleanEmail);
      setPassword('');
      setResetOtp('');
      setNewPassword('');
      setForgotMode(false);
      setInfo(res?.message || 'Password updated! Sign in with your new password.');
    } catch (err) {
      setError(err.message || 'Unable to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SplitOnboardingShell
      heroTitle={
        forgotMode
          ? 'Reset your password securely.'
          : 'Welcome back to genuine connections.'
      }
      heroSub={
        forgotMode
          ? 'We will verify your registered email before updating your password.'
          : 'Sign in to check your daily matches, interests, and conversations.'
      }
      footerText="Trusted matchmaking"
      onBack={forgotMode ? () => setForgotMode(false) : onBackHome}
    >
      <div className="bg-white rounded-[24px] border border-[#F2E4EB] shadow-[0_14px_40px_rgba(42,11,43,0.06)] p-5 sm:p-7 space-y-4 max-w-[460px] mx-auto">
        <div className="space-y-1">
          <h1 className="font-serif-brand text-[26px] sm:text-[30px] font-bold text-[#141418] leading-tight tracking-tight">
            {forgotMode ? 'Reset password' : 'Welcome back'}
          </h1>
          <p className="text-sm text-[#7A6670]">
            {forgotMode === 'request'
              ? 'Enter your registered email address to receive a 6-digit reset code.'
              : forgotMode === 'reset'
                ? `Enter the 6-digit code sent to ${resetEmail} and set a new password.`
                : 'Sign in with your email and password to view your matches and chats.'}
          </p>
        </div>

        {error ? (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {error}
          </div>
        ) : null}

        {info ? (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
            {info}
          </div>
        ) : null}

        {!forgotMode ? (
          <form onSubmit={handlePasswordLogin} autoComplete="off" className="space-y-4">
            <div>
              <label className={LABEL_CLASS}>Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#A38F98] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  name="laventra_login_email"
                  autoComplete="off"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="you@example.com"
                  className={`${INPUT_CLASS} pl-10`}
                  required
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A38F98] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="laventra_login_password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className={`${INPUT_CLASS} pl-10 pr-11`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7A6670] hover:text-[#141418] p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="flex justify-end mt-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setInfo('');
                    setResetEmail(identifier.includes('@') ? identifier.trim() : '');
                    setForgotMode('request');
                  }}
                  className="text-xs font-semibold text-[#B51E5E] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className={PRIMARY_BTN_CLASS}>
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        ) : forgotMode === 'request' ? (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <div>
              <label className={LABEL_CLASS}>Registered email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#A38F98] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={`${INPUT_CLASS} pl-10`}
                  required
                />
              </div>
            </div>
            <button type="submit" disabled={loading} className={PRIMARY_BTN_CLASS}>
              {loading ? 'Sending code...' : 'Send reset code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-[13px] font-semibold text-[#2A1D24]">
                  Verification code
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode('request');
                    setResetOtp('');
                    setError('');
                    setInfo('');
                  }}
                  className="text-xs font-semibold text-[#B51E5E] hover:underline"
                >
                  Change email
                </button>
              </div>
              <OtpBoxInput value={resetOtp} onChange={setResetOtp} />
            </div>

            <div>
              <label className={LABEL_CLASS}>New password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A38F98] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className={`${INPUT_CLASS} pl-10 pr-11`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((v) => !v)}
                  aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7A6670] hover:text-[#141418] p-1"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || resetOtp.length < 6 || newPassword.length < 6}
              className={PRIMARY_BTN_CLASS}
            >
              {loading ? 'Updating password...' : 'Update password'}
            </button>

            <div className="flex items-center justify-between text-xs pt-1 text-[#7A6670]">
              <button
                type="button"
                onClick={handleRequestReset}
                disabled={loading || resetResendTimer > 0}
                className="font-semibold text-[#B51E5E] hover:underline disabled:opacity-50"
              >
                {resetResendTimer > 0 ? `Resend code in ${resetResendTimer}s` : 'Resend code'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setInfo('');
                  setForgotMode(false);
                }}
                className="font-semibold hover:text-[#141418]"
              >
                Back to Sign in
              </button>
            </div>
          </form>
        )}

        <div className="space-y-3 pt-2 border-t border-[#F2E4EB] text-center">
          <div className="text-xs text-[#7A6670]">
            New to Laventra?{' '}
            <button
              type="button"
              onClick={onGoRegister}
              className="font-semibold text-[#B51E5E] hover:underline"
            >
              Create account
            </button>
          </div>
          <div className="text-xs text-[#7A6670]">🔒 Your details stay private</div>
        </div>
      </div>
    </SplitOnboardingShell>
  );
}

/* ============ MULTI-STEP DATING ONBOARDING WIZARD (FIGMA 9-SCREEN FLOW) ============ */

const isValidCalendarDate = (d) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d || ''))) return false;
  const [y, m, day] = d.split('-').map(Number);
  const dt = new Date(y, m - 1, day);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === day;
};

const ageOf = (d) => {
  if (!isValidCalendarDate(d)) return 0;
  const [y, m, day] = d.split('-').map(Number);
  const n = new Date();
  let a = n.getFullYear() - y;
  if (n < new Date(n.getFullYear(), m - 1, day)) a--;
  return a;
};

function stripAuthFields(obj) {
  const copy = { ...(obj || {}) };
  delete copy.password;
  delete copy.email;
  delete copy.phone;
  delete copy.fullName;
  return copy;
}

export function RegisterPage({
  onRegisterComplete,
  onSaveProfile,
  onUploadPhoto,
  onGoLogin,
  onBackHome,
  onLogout,
  onToast,
}) {
  const { sendEmailOtp, registerWithEmail, isAuthenticated } = useAuth();
  const { data: apiSteps = [] } = useRegistrationStepsQuery();
  const { data: currentUser } = useUserQuery({ enabled: isAuthenticated });

  const STEPS =
    Array.isArray(apiSteps) &&
    apiSteps.length === FALLBACK_STEPS.length &&
    apiSteps.some((st) => st.type === 'relationship_goal')
      ? apiSteps
      : FALLBACK_STEPS;

  const [data, setData] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}');
      const rest = stripAuthFields(saved.data);
      return isAuthenticated
        ? { interestedIn: ['Female'], showRelationshipGoal: true, ...rest }
        : {
            interestedIn: ['Female'],
            showRelationshipGoal: true,
            ...rest,
            fullName: '',
            email: '',
            phone: '',
            password: '',
          };
    } catch {
      return { interestedIn: ['Female'], showRelationshipGoal: true };
    }
  });

  const [idx, setIdx] = useState(() => {
    if (!isAuthenticated) return 0;
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}');
      const savedIdx = Math.min(saved.idx || 1, STEPS.length - 1);
      return savedIdx === 0 ? 1 : savedIdx;
    } catch {
      return 1;
    }
  });

  const [photos, setPhotos] = useState([]); // [{ file, preview }]
  const [activeSlot, setActiveSlot] = useState(0);
  const [err, setErr] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [emailOtpStep, setEmailOtpStep] = useState(false);
  const [emailOtpCode, setEmailOtpCode] = useState('');
  const [emailOtpResend, setEmailOtpResend] = useState(0);
  const [emailOtpInfo, setEmailOtpInfo] = useState('');
  const [completedSummary, setCompletedSummary] = useState(null);
  const [locating, setLocating] = useState(false);
  const [launchStates, setLaunchStates] = useState([]);
  const [locationRestrictionEnabled, setLocationRestrictionEnabled] = useState(true);
  const [waitlistOpen, setWaitlistOpen] = useState(false);
  const [waitlistForm, setWaitlistForm] = useState({
    fullName: '',
    email: '',
    state: '',
    city: '',
  });
  const [waitlistStatus, setWaitlistStatus] = useState({
    loading: false,
    error: '',
    success: '',
  });

  useEffect(() => {
    let active = true;
    locationsApi
      .getAvailable()
      .then((res) => {
        if (!active) return;
        setLaunchStates(res?.data?.states || []);
        setLocationRestrictionEnabled(res?.data?.locationRestrictionEnabled !== false);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const fileRef = useRef(null);
  const submitInFlightRef = useRef(false);

  const s = STEPS[idx] || STEPS[0];
  const totalOnboardingSteps = STEPS.length - 1; // 21

  const handleDetectLocation = async (forceOverwrite = false) => {
    setLocating(true);
    try {
      const loc = await detectCurrentLocation();
      if (loc?.city || loc?.state) {
        setData((prev) => ({
          ...prev,
          city: forceOverwrite ? loc.city || prev.city || '' : prev.city || loc.city || '',
          state: forceOverwrite ? loc.state || prev.state || '' : prev.state || loc.state || '',
        }));
      }
    } finally {
      setLocating(false);
    }
  };

  useEffect(() => {
    const cached = getCachedLocation();
    if (cached?.city) {
      queueMicrotask(() => {
        setData((prev) => ({
          ...prev,
          city: prev.city || cached.city,
          state: prev.state || cached.state || '',
        }));
      });
    } else if (isAuthenticated && s?.id === 'location' && !data.city) {
      queueMicrotask(() => void handleDetectLocation(false));
    }
  }, [isAuthenticated, s?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (completedSummary) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ data: stripAuthFields(data), idx }));
    } catch {
      // ignore storage errors
    }
  }, [data, idx, completedSummary]);

  const hydratedFromServerRef = useRef(false);
  useEffect(() => {
    if (!isAuthenticated || !currentUser || hydratedFromServerRef.current) return;
    if (currentUser.onboardingCompleted) return;
    hydratedFromServerRef.current = true;

    const nameParts = String(currentUser.fullName || currentUser.name || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    const serverInterested =
      Array.isArray(currentUser.interestedIn) && currentUser.interestedIn.length > 0
        ? currentUser.interestedIn
        : currentUser.lookingFor
          ? [currentUser.lookingFor]
          : undefined;

    const serverPatch = {
      ...(currentUser.profileFor ? { createdBy: currentUser.profileFor } : {}),
      ...(currentUser.firstName
        ? { firstName: currentUser.firstName }
        : nameParts[0] && nameParts[0] !== 'Member'
          ? { firstName: nameParts[0] }
          : {}),
      ...(currentUser.lastName
        ? { lastName: currentUser.lastName }
        : nameParts.length > 1
          ? { lastName: nameParts.slice(1).join(' ') }
          : {}),
      ...(currentUser.dob ? { dob: String(currentUser.dob).slice(0, 10) } : {}),
      ...(currentUser.gender ? { gender: currentUser.gender } : {}),
      ...(serverInterested ? { lookingFor: serverInterested[0] } : {}),
      ...(currentUser.relationshipGoal ? { relationshipGoal: currentUser.relationshipGoal } : {}),
      ...(typeof currentUser.showRelationshipGoal === 'boolean'
        ? { showRelationshipGoal: currentUser.showRelationshipGoal }
        : {}),
      ...(currentUser.religion ? { religion: currentUser.religion } : {}),
      ...(currentUser.community ? { community: currentUser.community } : {}),
      ...(currentUser.manglik ? { manglik: currentUser.manglik } : {}),
      ...(currentUser.motherTongue ? { language: currentUser.motherTongue } : {}),
      ...(currentUser.maritalStatus ? { marital: currentUser.maritalStatus } : {}),
      ...(currentUser.height ? { height: currentUser.height } : {}),
      ...(currentUser.highestQualification || currentUser.education
        ? { education: currentUser.highestQualification || currentUser.education }
        : {}),
      ...(currentUser.profession ? { profession: currentUser.profession } : {}),
      ...(currentUser.annualIncome ? { income: currentUser.annualIncome } : {}),
      ...(currentUser.state ? { state: currentUser.state } : {}),
      ...(currentUser.city ? { city: currentUser.city } : {}),
      ...(currentUser.familyType ? { family: currentUser.familyType } : {}),
      ...(currentUser.familyStatus ? { familyStatus: currentUser.familyStatus } : {}),
      ...(currentUser.siblings ? { siblings: currentUser.siblings } : {}),
      ...(currentUser.diet ? { diet: currentUser.diet } : {}),
      ...(currentUser.smoking ? { smoking: currentUser.smoking } : {}),
      ...(currentUser.drinking ? { drinking: currentUser.drinking } : {}),
      ...(Array.isArray(currentUser.hobbies) && currentUser.hobbies.length > 0
        ? { interests: currentUser.hobbies }
        : {}),
      ...(currentUser.aboutMe ? { bio: currentUser.aboutMe } : {}),
    };

    const serverStep = Number(currentUser.webRegistrationStep || 0);
    queueMicrotask(() => {
      setData((prev) => ({ ...serverPatch, ...prev }));
      if (serverStep >= 1 && serverStep < STEPS.length) {
        setIdx((prevIdx) => Math.max(prevIdx, serverStep));
      }
    });
  }, [isAuthenticated, currentUser, STEPS.length]);

  useEffect(() => {
    if (isAuthenticated && STEPS[idx]?.type === 'email_auth') {
      queueMicrotask(() => setIdx(1));
    }
  }, [isAuthenticated, idx, STEPS]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    queueMicrotask(() => setErr(''));
  }, [idx]);

  useEffect(() => {
    if (!emailOtpStep || emailOtpResend <= 0) return;
    const t = setTimeout(() => setEmailOtpResend((x) => x - 1), 1000);
    return () => clearTimeout(t);
  }, [emailOtpStep, emailOtpResend]);

  // DOB parts
  const dobParts = (data.dob || '').split('-');
  const dobYear = dobParts[0] || '';
  const dobMonth = dobParts[1] ? String(+dobParts[1]) : '';
  const dobDay = dobParts[2] ? String(+dobParts[2]) : '';
  const currentYear = new Date().getFullYear();

  const updateDob = (nextD, nextM, nextY) => {
    if (nextD && nextM && nextY) {
      const formatted = `${nextY}-${String(nextM).padStart(2, '0')}-${String(
        nextD
      ).padStart(2, '0')}`;
      setData((prev) => ({
        ...prev,
        dob: formatted,
        _dobDay: nextD,
        _dobMonth: nextM,
        _dobYear: nextY,
      }));
    } else {
      setData((prev) => ({
        ...prev,
        dob: '',
        _dobDay: nextD,
        _dobMonth: nextM,
        _dobYear: nextY,
      }));
    }
  };

  const isValid = () => {
    switch (s.type) {
      case 'email_auth':
        return emailOtpStep
          ? emailOtpCode.trim().length === 6
          : String(data.fullName || '').trim().length >= 2 &&
              /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email || '').trim()) &&
              /^\d{10}$/.test(String(data.phone || '').trim()) &&
              String(data.password || '').length >= 6 &&
              agreedTerms;
      case 'single':
      case 'chips':
      case 'select':
        return Boolean(data[s.id]);
      case 'relationship_goal':
        return Boolean(data.relationshipGoal);
      case 'multi':
        return (data[s.id] || []).length >= (s.min || 3);
      case 'fields':
        return (s.fields || []).every((f) => !f.req || String(data[f.key] || '').trim());
      case 'dob':
        return Boolean(data.dob) && ageOf(data.dob) >= MIN_AGE;
      case 'photos':
        return photos.length >= (s.min || 2);
      case 'textarea':
        return String(data[s.id] || '').trim().length >= (s.min || 30);
      default:
        return true;
    }
  };

  const handleBack = () => {
    if (emailOtpStep && idx === 0) {
      setEmailOtpStep(false);
      setEmailOtpCode('');
      setErr('');
      return;
    }
    if (idx > 1) {
      setIdx((i) => i - 1);
    } else if (!isAuthenticated && idx === 1) {
      setIdx(0);
    } else if (onBackHome && !isAuthenticated) {
      onBackHome();
    }
  };

  const buildProfilePatch = (extra = {}) => {
    const first = String(data.firstName || '').trim();
    const last = String(data.lastName || '').trim();
    const fullName = `${first} ${last}`.trim();
    const normalizeProfileFor = (val) => {
      if (['Self', 'Son', 'Daughter', 'Brother', 'Sister'].includes(val)) return val;
      return 'Self';
    };
    const normalizeMarital = (val) => {
      if (val === 'Never Married') return 'Never married';
      if (['Never married', 'Divorced', 'Widowed'].includes(val)) return val;
      return undefined;
    };
    const normalizeFamily = (val) => {
      if (val === 'Joint Family' || val === 'Joint') return 'Joint';
      if (val === 'Nuclear Family' || val === 'Nuclear') return 'Nuclear';
      return undefined;
    };
    const lookingForVal = data.lookingFor || (Array.isArray(data.interestedIn) && data.interestedIn[0]) || undefined;

    return {
      ...(data.createdBy ? { profileFor: normalizeProfileFor(data.createdBy) } : {}),
      ...(first ? { firstName: first } : {}),
      ...(last ? { lastName: last } : {}),
      ...(fullName ? { fullName } : {}),
      ...(data.dob && isValidCalendarDate(data.dob) ? { dob: data.dob } : {}),
      ...(data.gender ? { gender: data.gender === 'Female' ? 'Female' : 'Male' } : {}),
      ...(lookingForVal
        ? {
            lookingFor: lookingForVal === 'Male' ? 'Male' : 'Female',
            interestedIn: [lookingForVal === 'Male' ? 'Male' : 'Female'],
          }
        : {}),
      ...(data.relationshipGoal !== undefined ? { relationshipGoal: data.relationshipGoal } : {}),
      showRelationshipGoal: data.showRelationshipGoal !== false,
      ...(data.religion ? { religion: data.religion } : {}),
      ...(data.community ? { community: String(data.community).trim() } : {}),
      ...(data.manglik ? { manglik: data.manglik } : {}),
      ...(data.language ? { motherTongue: data.language } : {}),
      ...(normalizeMarital(data.marital) ? { maritalStatus: normalizeMarital(data.marital) } : {}),
      ...(data.height ? { height: data.height } : {}),
      ...(data.education
        ? { education: data.education, highestQualification: data.education }
        : {}),
      ...(data.profession ? { profession: String(data.profession).trim() } : {}),
      ...(data.income ? { annualIncome: data.income } : {}),
      ...(data.state ? { state: String(data.state).trim() } : {}),
      ...(data.city ? { city: String(data.city).trim() } : {}),
      ...(normalizeFamily(data.family) ? { familyType: normalizeFamily(data.family) } : {}),
      ...(data.familyStatus
        ? { familyStatus: data.familyStatus }
        : data.familyValues
          ? { familyStatus: data.familyValues }
          : {}),
      ...(data.siblings ? { siblings: String(data.siblings).trim() } : {}),
      ...(data.diet ? { diet: data.diet } : {}),
      ...(data.smoking ? { smoking: data.smoking } : {}),
      ...(data.drinking ? { drinking: data.drinking } : {}),
      ...(Array.isArray(data.interests) && data.interests.length > 0
        ? { hobbies: data.interests }
        : {}),
      ...(data.bio ? { aboutMe: String(data.bio).trim() } : {}),
      ...extra,
    };
  };

  const handleFinish = async () => {
    setSubmitting(true);
    setErr('');
    const computedAge = ageOf(data.dob);
    const fullName = `${String(data.firstName || '').trim()} ${String(data.lastName || '').trim()}`.trim();

    const payload = buildProfilePatch({
      profileFor: data.createdBy || 'Self',
      religion: data.religion || 'Hindu',
      onboardingCompleted: true,
      webRegistrationStep: 0,
      registrationStep: 0,
    });

    try {
      if (onSaveProfile) {
        await onSaveProfile(payload);
      }
      if (onUploadPhoto && photos.length > 0) {
        for (const item of photos) {
          if (item?.file) {
            try {
              await onUploadPhoto(item.file);
            } catch {
              // continue uploading remaining photos
            }
          }
        }
      }
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        // ignore
      }
      setCompletedSummary({
        firstName: data.firstName || 'there',
        rows: [
          ['Name', fullName || String(data.fullName || 'Member')],
          ['Age', `${computedAge} yrs`],
          ['Religion', data.religion || '—'],
          ...(data.relationshipGoal && data.showRelationshipGoal !== false
            ? [['Looking for', data.relationshipGoal]]
            : []),
          ['City', `${data.city || ''}${data.state ? `, ${data.state}` : ''}`],
          ['Profession', data.profession || '—'],
          ['Photos', `${photos.length} uploaded`],
        ],
      });
    } catch (e) {
      setErr(e?.message || 'Unable to save profile, please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSkipStep = () => {
    if (!s?.skippable || submitting) return;
    setErr('');
    const nextIdx = Math.min(STEPS.length - 1, idx + 1);
    if (isAuthenticated && onSaveProfile && idx >= 1) {
      const partial = buildProfilePatch({
        webRegistrationStep: nextIdx,
        registrationStep: Math.min(7, Math.max(0, nextIdx - 1)),
      });
      onSaveProfile(partial).catch(() => {});
    }
    setIdx(nextIdx);
  };

  const handleNext = async () => {
    if (submitting || submitInFlightRef.current) return;
    submitInFlightRef.current = true;
    try {
      return await runHandleNext();
    } finally {
      submitInFlightRef.current = false;
    }
  };

  const runHandleNext = async () => {
    if (submitting) return;
    setErr('');

    if (s.type === 'email_auth') {
      if (!emailOtpStep) {
        if (String(data.fullName || '').trim().length < 2) {
          setErr('Please enter your full name.');
          return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email || '').trim())) {
          setErr('Please enter a valid email address.');
          return;
        }
        if (!/^\d{10}$/.test(String(data.phone || '').trim())) {
          setErr('Please enter a valid 10-digit mobile number.');
          return;
        }
        if (String(data.password || '').length < 6) {
          setErr('Please enter a password (minimum 6 characters).');
          return;
        }
        if (!agreedTerms) {
          setErr('Please agree to the Terms, Refund Policy and Privacy Policy.');
          return;
        }

        const cleanEmail = String(data.email || '').trim().toLowerCase();
        const cleanPhone = String(data.phone || '').replace(/\D/g, '').slice(-10);
        setSubmitting(true);
        try {
          const res = await sendEmailOtp(cleanEmail, 'register', { phone: cleanPhone });
          setEmailOtpStep(true);
          setEmailOtpCode('');
          setEmailOtpResend(30);
          setEmailOtpInfo(res?.message || `6-digit code sent to ${cleanEmail}`);
          onToast?.(`Verification code sent to ${cleanEmail}`, 'check-circle-2');
        } catch (e) {
          const msg =
            e?.status === 409
              ? e?.message || 'Account already exists! Please sign in.'
              : e?.message || 'Unable to send email code. Please try again.';
          setErr(msg);
          onToast?.(msg, 'alert-circle');
        } finally {
          setSubmitting(false);
        }
        return;
      }

      if (emailOtpCode.trim().length < 6) {
        setErr('Please enter the 6-digit code sent to your email.');
        return;
      }

      const cleanEmail = String(data.email || '').trim().toLowerCase();
      const cleanPhone = String(data.phone || '').replace(/\D/g, '').slice(-10);
      setSubmitting(true);
      try {
        await registerWithEmail({
          name: String(data.fullName || '').trim(),
          fullName: String(data.fullName || '').trim(),
          email: cleanEmail,
          phone: cleanPhone,
          password: data.password,
          otp: emailOtpCode.trim(),
        });
        const nameParts = String(data.fullName || '').trim().split(/\s+/).filter(Boolean);
        setData((prev) => ({
          ...prev,
          firstName: prev.firstName || nameParts[0] || '',
          lastName: prev.lastName || nameParts.slice(1).join(' ') || '',
        }));
        setEmailOtpStep(false);
        onToast?.('Email verified! Let us set up your dating profile.', 'check-circle-2');
        setIdx(1);
      } catch (e) {
        const msg =
          e?.status === 409
            ? e?.message || 'Account already exists! Please sign in.'
            : e?.message || 'Verification failed. Please try again.';
        setErr(msg);
        onToast?.(msg, 'alert-circle');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!isValid()) {
      if (s.type === 'dob' && data.dob && ageOf(data.dob) < MIN_AGE) {
        setErr(`You must be at least ${MIN_AGE} years old to join thelaventra.`);
      } else if (s.type === 'multi') {
        setErr(`Select at least ${s.min} hobbies or interests.`);
      } else if (s.type === 'photos') {
        setErr(`Add at least ${s.min} photos to continue.`);
      } else if (s.type === 'textarea') {
        setErr(`Write at least ${s.min} characters about yourself.`);
      } else {
        setErr('Please fill all required details above.');
      }
      return;
    }

    if (idx === STEPS.length - 1) {
      await handleFinish();
      return;
    }

    const nextIdx = Math.min(STEPS.length - 1, idx + 1);
    if (isAuthenticated && onSaveProfile && idx >= 1) {
      const partial = buildProfilePatch({
        webRegistrationStep: nextIdx,
        registrationStep: Math.min(7, Math.max(0, nextIdx - 1)),
      });
      if (s.id === 'location') {
        setSubmitting(true);
        try {
          await onSaveProfile(partial);
        } catch (e) {
          setSubmitting(false);
          setErr(e?.message || 'Selected city is currently unavailable. Please choose a listed city or join the waitlist.');
          return;
        }
        setSubmitting(false);
      } else {
        onSaveProfile(partial).catch(() => {});
      }
    }

    setIdx(nextIdx);
  };

  /* ---- SCREEN 1 & 2: CREATE ACCOUNT / VERIFY YOUR EMAIL ---- */
  if (s?.type === 'email_auth' && !completedSummary) {
    return (
      <SplitOnboardingShell
        heroTitle={
          emailOtpStep
            ? 'One quick check to keep our community safe.'
            : s.heroTitle || 'Find someone who truly gets you.'
        }
        heroSub={
          emailOtpStep
            ? 'Enter the 6-digit verification code sent to your email address.'
            : s.heroSub || 'Create your account in seconds with verified profiles and private matching.'
        }
        footerText="Step 0 · Account setup"
        onBack={emailOtpStep ? handleBack : onBackHome}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleNext();
          }}
          autoComplete="off"
          className="bg-white rounded-[24px] border border-[#F2E4EB] shadow-[0_14px_40px_rgba(42,11,43,0.06)] p-5 sm:p-7 space-y-3.5 max-w-[500px] mx-auto"
        >
          <div className="space-y-1">
            <h1 className="font-serif-brand text-[26px] sm:text-[28px] font-bold text-[#141418] leading-tight">
              {emailOtpStep ? 'Verify your email' : 'Create account'}
            </h1>
            <p className="text-xs sm:text-sm text-[#7A6670]">
              {emailOtpStep
                ? 'Enter the 6-digit code we sent you'
                : 'Sign up to find compatible matches'}
            </p>
          </div>

          {!emailOtpStep ? (
            <div className="space-y-3">
              <div>
                <label className={LABEL_CLASS}>Full name</label>
                <input
                  type="text"
                  name="laventra_reg_fullname"
                  value={data.fullName || ''}
                  onChange={(e) => setData((prev) => ({ ...prev, fullName: e.target.value }))}
                  placeholder="Your name"
                  autoComplete="off"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Email</label>
                <input
                  type="email"
                  name="laventra_reg_email"
                  value={data.email || ''}
                  onChange={(e) => setData((prev) => ({ ...prev, email: e.target.value }))}
                  placeholder="you@example.com"
                  autoComplete="off"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Mobile number</label>
                <input
                  type="tel"
                  name="laventra_reg_phone"
                  inputMode="numeric"
                  maxLength={10}
                  value={data.phone || ''}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                    setData((prev) => ({ ...prev, phone: val }));
                  }}
                  placeholder="+91 10-digit number"
                  autoComplete="off"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="laventra_reg_password"
                    value={data.password || ''}
                    onChange={(e) => setData((prev) => ({ ...prev, password: e.target.value }))}
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
                    className={`${INPUT_CLASS} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#7A6670] hover:text-[#141418]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {data.password && data.password.length < 6 ? (
                  <p className="text-[11px] text-rose-600 mt-1">
                    Password must be at least 6 characters
                  </p>
                ) : null}
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#5B4B53] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={agreedTerms}
                  onChange={(e) => setAgreedTerms(e.target.checked)}
                  className="mt-0.5 rounded border-[#D9AFC2] accent-[#B51E5E]"
                />
                <span>
                  I agree to the{' '}
                  <Link
                    to="/terms"
                    onClick={(e) => e.stopPropagation()}
                    className="underline font-medium text-[#141418] hover:text-[#B51E5E]"
                  >
                    Terms
                  </Link>
                  ,{' '}
                  <Link
                    to="/refund-policy"
                    onClick={(e) => e.stopPropagation()}
                    className="underline font-medium text-[#141418] hover:text-[#B51E5E]"
                  >
                    Refund Policy
                  </Link>{' '}
                  and{' '}
                  <Link
                    to="/privacy-policy"
                    onClick={(e) => e.stopPropagation()}
                    className="underline font-medium text-[#141418] hover:text-[#B51E5E]"
                  >
                    Privacy Policy
                  </Link>
                </span>
              </label>
            </div>
          ) : (
            <div className="space-y-4">
              {emailOtpInfo ? (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
                  {emailOtpInfo}
                </div>
              ) : null}

              <OtpBoxInput value={emailOtpCode} onChange={setEmailOtpCode} />

              <div className="flex items-center gap-2 text-xs text-[#7A6670]">
                <button
                  type="button"
                  disabled={submitting || emailOtpResend > 0}
                  onClick={async () => {
                    const cleanEmail = String(data.email || '').trim().toLowerCase();
                    const cleanPhone = String(data.phone || '').replace(/\D/g, '').slice(-10);
                    setErr('');
                    setSubmitting(true);
                    try {
                      const res = await sendEmailOtp(cleanEmail, 'register', { phone: cleanPhone });
                      setEmailOtpResend(30);
                      setEmailOtpInfo(res?.message || `Code resent to ${cleanEmail}`);
                    } catch (e) {
                      setErr(e?.message || 'Unable to resend code');
                    } finally {
                      setSubmitting(false);
                    }
                  }}
                  className="font-semibold text-[#B51E5E] hover:underline disabled:opacity-60"
                >
                  {emailOtpResend > 0 ? `Resend code in ${emailOtpResend}s` : 'Resend code'}
                </button>
                <span>•</span>
                <button
                  type="button"
                  onClick={() => {
                    setEmailOtpStep(false);
                    setEmailOtpCode('');
                    setErr('');
                  }}
                  className="font-semibold text-[#141418] hover:text-[#B51E5E] hover:underline"
                >
                  Edit details
                </button>
              </div>
            </div>
          )}

          {err ? (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {err}
            </div>
          ) : null}

          <button type="submit" disabled={submitting} className={PRIMARY_BTN_CLASS}>
            {submitting
              ? emailOtpStep
                ? 'Verifying...'
                : 'Sending code...'
              : emailOtpStep
                ? 'Verify and continue'
                : 'Send email code'}
          </button>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-1 text-xs text-[#7A6670]">
            <span>🔒 Your details stay private</span>
            <span>
              Already have an account?{' '}
              <button
                type="button"
                onClick={onGoLogin}
                className="font-semibold text-[#B51E5E] hover:underline"
              >
                Sign in
              </button>
            </span>
          </div>
        </form>
      </SplitOnboardingShell>
    );
  }

  /* ---- ONBOARDING STEPS (SPLIT-SCREEN DESKTOP + MOBILE STEPPER) ---- */
  const handleSingleOrChipSelect = (val) => {
    setData((prev) => ({ ...prev, [s.id]: val }));
    setTimeout(() => {
      setIdx((i) => Math.min(STEPS.length - 1, i + 1));
    }, 200);
  };

  const currentStepNum = Math.min(totalOnboardingSteps, Math.max(1, idx));
  const progressPct = completedSummary
    ? 100
    : Math.round((currentStepNum / totalOnboardingSteps) * 100);
  const availableCities =
    launchStates.find(
      (st) => st.stateName.toLowerCase() === String(data.state || '').toLowerCase()
    )?.cities || [];

  const topRightControls = !completedSummary ? (
    <div className="flex items-center gap-3">
      {s.skippable ? (
        <button
          type="button"
          onClick={handleSkipStep}
          className="px-3 py-1.5 rounded-full text-xs font-semibold text-[#5B4B53] hover:text-[#B51E5E] hover:bg-[#F3E6EC] transition"
        >
          Skip
        </button>
      ) : null}
      {!isAuthenticated ? (
        <button
          type="button"
          onClick={onGoLogin}
          className="text-xs font-semibold text-[#B51E5E] hover:underline"
        >
          Sign in
        </button>
      ) : onLogout ? (
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#7A6670] hover:text-[#B51E5E] transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign out</span>
        </button>
      ) : null}
    </div>
  ) : null;

  const canGoBack = !completedSummary && (idx > 1 || !isAuthenticated);

  return (
    <SplitOnboardingShell
      heroTitle={
        completedSummary
          ? 'Your profile is ready to shine.'
          : s.heroTitle || 'Start with what you want.'
      }
      heroSub={
        completedSummary
          ? 'Explore verified, compatible matches curated around your goals and values.'
          : s.heroSub || 'Saying it early helps you meet people who want the same thing.'
      }
      footerText={
        completedSummary
          ? 'Profile completed'
          : `Step ${currentStepNum} of ${totalOnboardingSteps}`
      }
      onBack={canGoBack ? handleBack : undefined}
      topRightAction={topRightControls}
      progressSegments={!completedSummary ? totalOnboardingSteps : 0}
      currentSegment={!completedSummary ? currentStepNum : 0}
      progressPct={progressPct}
    >
      <div className="space-y-6">
        {/* Completion View or Step Content */}
        {completedSummary ? (
          <div className="bg-white rounded-[28px] border border-[#F2E4EB] shadow-[0_14px_40px_rgba(42,11,43,0.06)] p-6 sm:p-10 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-[#FDF2F6] text-[#B51E5E] mx-auto flex items-center justify-center">
              <Heart className="w-8 h-8 fill-[#B51E5E]" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-serif-brand text-3xl font-bold text-[#141418]">
                You&apos;re all set, {completedSummary.firstName}!
              </h1>
              <p className="text-sm text-[#7A6670]">
                Your dating profile is ready. Start discovering compatible matches near you.
              </p>
            </div>
            <div className="text-left rounded-2xl p-4 bg-[#FDF7F9] border border-[#EEDAE3] text-sm divide-y divide-[#F2E4EB]">
              {completedSummary.rows.map(([label, val]) => (
                <div key={label} className="flex justify-between gap-3 py-2.5">
                  <span className="text-[#7A6670]">{label}</span>
                  <span className="font-semibold text-[#141418] text-right">{val}</span>
                </div>
              ))}
            </div>
            <button type="button" onClick={onRegisterComplete} className={PRIMARY_BTN_CLASS}>
              Explore Matches
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="space-y-1.5">
              <h1 className="font-serif-brand text-[28px] sm:text-[34px] font-bold text-[#1D0F1B] leading-tight tracking-tight">
                {s.title}
              </h1>
              {s.sub ? <p className="text-sm text-[#7A6670]">{s.sub}</p> : null}
            </div>

            {/* SINGLE SELECT */}
            {s.type === 'single' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(s.options || []).map((o) => {
                  const val = o[2] || o[1];
                  const selected = data[s.id] === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => handleSingleOrChipSelect(val)}
                      className={`rounded-2xl px-5 py-3.5 border-[1.5px] flex items-center gap-3.5 text-left transition-all ${
                        selected
                          ? 'border-[#B51E5E] bg-[#FDF2F6] shadow-[0_8px_20px_-8px_rgba(181,30,94,0.28)]'
                          : 'border-[#EEDAE3] bg-white hover:border-[#D49BB4]'
                      }`}
                    >
                      <span className="text-xl shrink-0">{o[0]}</span>
                      <span className="text-[15px] font-semibold text-[#1D0F1B] flex-1">
                        {o[1]}
                      </span>
                      <span
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition ${
                          selected
                            ? 'border-[#B51E5E] bg-[#B51E5E]'
                            : 'border-[#B8A5B0] bg-white'
                        }`}
                      >
                        {selected ? <span className="w-2 h-2 rounded-full bg-white" /> : null}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}

            {/* CHIPS */}
            {s.type === 'chips' ? (
              <div className="flex flex-wrap gap-2.5">
                {(s.options || []).map((o) => (
                  <SelectChip
                    key={o}
                    label={o}
                    selected={data[s.id] === o}
                    onClick={() => handleSingleOrChipSelect(o)}
                  />
                ))}
              </div>
            ) : null}

            {/* SELECT */}
            {s.type === 'select' ? (
              <div>
                <select
                  value={data[s.id] || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setData((prev) => ({ ...prev, [s.id]: val }));
                    if (val) {
                      setTimeout(() => {
                        setIdx((i) => Math.min(STEPS.length - 1, i + 1));
                      }, 200);
                    }
                  }}
                  className={INPUT_CLASS}
                >
                  <option value="">{s.ph || 'Select'}</option>
                  {(s.options || []).map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {/* DOB */}
            {s.type === 'dob' ? (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  <select
                    value={data._dobDay ?? dobDay}
                    onChange={(e) =>
                      updateDob(
                        e.target.value,
                        data._dobMonth ?? dobMonth,
                        data._dobYear ?? dobYear
                      )
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="">Day</option>
                    {range(1, 31).map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                  <select
                    value={data._dobMonth ?? dobMonth}
                    onChange={(e) =>
                      updateDob(
                        data._dobDay ?? dobDay,
                        e.target.value,
                        data._dobYear ?? dobYear
                      )
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="">Month</option>
                    {MONTHS.map((m, i) => (
                      <option key={m} value={i + 1}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <select
                    value={data._dobYear ?? dobYear}
                    onChange={(e) =>
                      updateDob(
                        data._dobDay ?? dobDay,
                        data._dobMonth ?? dobMonth,
                        e.target.value
                      )
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="">Year</option>
                    {range(currentYear - 70, currentYear - MIN_AGE)
                      .reverse()
                      .map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                  </select>
                </div>
                {data.dob ? (
                  <p
                    className={`text-xs font-medium ${
                      ageOf(data.dob) >= MIN_AGE ? 'text-[#7A6670]' : 'text-rose-600'
                    }`}
                  >
                    {isValidCalendarDate(data.dob)
                      ? `Your age: ${ageOf(data.dob)} years`
                      : 'Please select a valid calendar date'}
                  </p>
                ) : null}
              </div>
            ) : null}

            {/* FIELDS (INCLUDING LOCATION WITH LAUNCH STATES & WAITLIST) */}
            {s.type === 'fields' ? (
              s.id === 'location' && locationRestrictionEnabled ? (
                <div className="space-y-3.5">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className={LABEL_CLASS}>State / Union Territory</label>
                      <select
                        value={data.state || ''}
                        onChange={(e) =>
                          setData((prev) => ({
                            ...prev,
                            state: e.target.value,
                            city: '',
                          }))
                        }
                        className={INPUT_CLASS}
                      >
                        <option value="">Select supported state</option>
                        {launchStates.map((st) => (
                          <option key={st.stateCode} value={st.stateName}>
                            {st.stateName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>City / Town</label>
                      <select
                        value={data.city || ''}
                        disabled={!data.state}
                        onChange={(e) => setData((prev) => ({ ...prev, city: e.target.value }))}
                        className={`${INPUT_CLASS} disabled:opacity-60`}
                      >
                        <option value="">
                          {data.state ? `Select city in ${data.state}` : 'Select state first'}
                        </option>
                        {availableCities.map((ct) => (
                          <option key={ct.cityId} value={ct.cityName}>
                            {ct.cityName}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={locating}
                      onClick={() => handleDetectLocation(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B51E5E] hover:underline disabled:opacity-60"
                    >
                      <Crosshair className="w-3.5 h-3.5" />
                      <span>
                        {locating ? 'Detecting your location…' : 'Use current location automatically'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setWaitlistForm({
                          fullName: `${data.firstName || ''} ${data.lastName || ''}`.trim() || data.fullName || '',
                          email: data.email || '',
                          state: data.state || '',
                          city: '',
                        });
                        setWaitlistStatus({ loading: false, error: '', success: '' });
                        setWaitlistOpen((v) => !v);
                      }}
                      className="text-xs font-medium text-[#7A6670] hover:text-[#B51E5E] underline"
                    >
                      {waitlistOpen ? 'Hide Waitlist' : "My city isn't listed — Join Waitlist"}
                    </button>
                  </div>

                  {waitlistOpen ? (
                    <div className="rounded-2xl p-4 bg-[#FDF7F9] border border-[#EEDAE3] space-y-2.5">
                      <div className="text-xs font-bold text-[#141418]">
                        We&apos;re Coming to Your City! ❤️
                      </div>
                      {waitlistStatus.error ? (
                        <div className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                          {waitlistStatus.error}
                        </div>
                      ) : null}
                      {waitlistStatus.success ? (
                        <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">
                          {waitlistStatus.success}
                        </div>
                      ) : null}
                      <div className="grid sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Full Name"
                          value={waitlistForm.fullName}
                          onChange={(e) => setWaitlistForm((p) => ({ ...p, fullName: e.target.value }))}
                          className="px-3 py-2 rounded-xl bg-white border border-[#EEDAE3] text-xs outline-none focus:border-[#B51E5E]"
                        />
                        <input
                          type="email"
                          placeholder="Email Address"
                          value={waitlistForm.email}
                          onChange={(e) => setWaitlistForm((p) => ({ ...p, email: e.target.value }))}
                          className="px-3 py-2 rounded-xl bg-white border border-[#EEDAE3] text-xs outline-none focus:border-[#B51E5E]"
                        />
                        <input
                          type="text"
                          placeholder="State"
                          value={waitlistForm.state}
                          onChange={(e) => setWaitlistForm((p) => ({ ...p, state: e.target.value }))}
                          className="px-3 py-2 rounded-xl bg-white border border-[#EEDAE3] text-xs outline-none focus:border-[#B51E5E]"
                        />
                        <input
                          type="text"
                          placeholder="City"
                          value={waitlistForm.city}
                          onChange={(e) => setWaitlistForm((p) => ({ ...p, city: e.target.value }))}
                          className="px-3 py-2 rounded-xl bg-white border border-[#EEDAE3] text-xs outline-none focus:border-[#B51E5E]"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={waitlistStatus.loading}
                        onClick={async () => {
                          setWaitlistStatus({ loading: true, error: '', success: '' });
                          try {
                            const res = await locationsApi.joinWaitlist(waitlistForm);
                            setWaitlistStatus({
                              loading: false,
                              error: '',
                              success: res?.message || 'Added to waitlist!',
                            });
                          } catch (wErr) {
                            setWaitlistStatus({
                              loading: false,
                              error: wErr?.message || 'Could not join waitlist',
                              success: '',
                            });
                          }
                        }}
                        className="w-full py-2 rounded-xl bg-[#B51E5E] text-white text-xs font-bold disabled:opacity-60"
                      >
                        {waitlistStatus.loading ? 'Joining...' : 'Join Waitlist'}
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="space-y-3.5">
                  {(s.fields || []).map((f) => (
                    <div key={f.key}>
                      <label className={LABEL_CLASS}>{f.label}</label>
                      {f.type === 'select' ? (
                        <select
                          value={data[f.key] || ''}
                          onChange={(e) =>
                            setData((prev) => ({
                              ...prev,
                              [f.key]: e.target.value,
                            }))
                          }
                          className={INPUT_CLASS}
                        >
                          <option value="">{f.ph || 'Select'}</option>
                          {(f.options || []).map((o) => (
                            <option key={o} value={o}>
                              {o}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          value={data[f.key] || ''}
                          onChange={(e) =>
                            setData((prev) => ({
                              ...prev,
                              [f.key]: e.target.value,
                            }))
                          }
                          placeholder={f.ph || ''}
                          className={INPUT_CLASS}
                        />
                      )}
                    </div>
                  ))}
                </div>
              )
            ) : null}

            {/* STEP 2: WHAT ARE YOU LOOKING FOR? (DESKTOP 2-COL GRID + MOBILE STACK) */}
            {s.type === 'relationship_goal' ? (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {(s.options || RELATIONSHIP_GOAL_OPTIONS).map((opt) => {
                    const selected = data.relationshipGoal === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() =>
                          setData((prev) => ({
                            ...prev,
                            relationshipGoal: opt.value,
                          }))
                        }
                        className={`rounded-2xl px-5 py-4 border-[1.5px] flex items-center justify-between gap-4 text-left transition-all ${
                          selected
                            ? 'border-[#B51E5E] bg-[#FDF2F6] shadow-[0_8px_20px_-8px_rgba(181,30,94,0.28)]'
                            : 'border-[#EEDAE3] bg-white hover:border-[#D49BB4] hover:bg-[#FFFDFE]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-[15px] font-bold text-[#1D0F1B] leading-snug">
                            {opt.label}
                          </div>
                          <div className="text-xs text-[#7A6670] mt-0.5 leading-snug">
                            {opt.sub}
                          </div>
                        </div>
                        <span
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition ${
                            selected
                              ? 'border-[#B51E5E] bg-[#B51E5E]'
                              : 'border-[#B8A5B0] bg-white'
                          }`}
                        >
                          {selected ? (
                            <span className="w-2 h-2 rounded-full bg-white" />
                          ) : null}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <label className="inline-flex items-center gap-3 cursor-pointer select-none pt-1">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={data.showRelationshipGoal !== false}
                    onClick={() =>
                      setData((prev) => ({
                        ...prev,
                        showRelationshipGoal: prev.showRelationshipGoal === false,
                      }))
                    }
                    className={`w-5 h-5 rounded-md border-[1.5px] flex items-center justify-center transition ${
                      data.showRelationshipGoal !== false
                        ? 'bg-[#B51E5E] border-[#B51E5E] text-white'
                        : 'bg-white border-[#CBB5C1] text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </button>
                  <span className="text-sm font-medium text-[#2A1D24]">
                    {s.showToggleLabel || 'Show this on my profile'}
                  </span>
                </label>
              </div>
            ) : null}

            {/* HOBBIES AND INTERESTS */}
            {s.type === 'multi' ? (
              <div className="space-y-3">
                <div className="text-xs font-medium text-[#7A6670]">
                  {(data[s.id] || []).length} / {s.max || 5} selected
                </div>
                <div className="flex flex-wrap gap-2">
                  {(s.options || []).map((opt) => {
                    const list = data[s.id] || [];
                    const selected = list.includes(opt);
                    return (
                      <SelectChip
                        key={opt}
                        label={opt}
                        selected={selected}
                        onClick={() => {
                          let next = list;
                          if (selected) next = list.filter((x) => x !== opt);
                          else if (list.length < (s.max || 5)) next = [...list, opt];
                          else return;
                          setData((prev) => ({ ...prev, [s.id]: next }));
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* STEP 6 OF 7: ADD YOUR PHOTOS (2-col grid matching Figma Web 8) */}
            {s.type === 'photos' ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {range(0, (s.max || 6) - 1).map((i) => {
                    const item = photos[i];
                    return (
                      <div
                        key={i}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          setActiveSlot(i);
                          fileRef.current?.click();
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setActiveSlot(i);
                            fileRef.current?.click();
                          }
                        }}
                        className="aspect-square rounded-2xl border-2 border-dashed border-[#E6B8CA] bg-[#FDF7F9] hover:border-[#B51E5E] flex items-center justify-center relative overflow-hidden cursor-pointer transition"
                      >
                        {item ? (
                          <>
                            <img
                              src={item.preview}
                              alt={`Photo ${i + 1}`}
                              className="absolute inset-0 w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPhotos((prev) => prev.filter((_, pIdx) => pIdx !== i));
                              }}
                              aria-label="Remove photo"
                              className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/65 text-white flex items-center justify-center z-10 hover:bg-black/80"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                            {i === 0 ? (
                              <span className="absolute left-2 bottom-2 bg-[#B51E5E] text-white text-[10px] px-2.5 py-0.5 rounded-full z-10 font-semibold">
                                Cover
                              </span>
                            ) : null}
                          </>
                        ) : (
                          <Plus className="w-6 h-6 text-[#B51E5E]" />
                        )}
                      </div>
                    );
                  })}
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      setPhotos((prev) => {
                        const next = [...prev];
                        if (activeSlot < next.length) {
                          next[activeSlot] = { file, preview: reader.result };
                        } else {
                          next.push({ file, preview: reader.result });
                        }
                        return next;
                      });
                    };
                    reader.readAsDataURL(file);
                    e.target.value = '';
                  }}
                />
                <div className="text-xs font-medium text-[#7A6670]">
                  {photos.length} / {s.max || 6} photos
                </div>
              </div>
            ) : null}

            {/* STEP 7 OF 7: ABOUT YOU */}
            {s.type === 'textarea' ? (
              <div className="space-y-2.5">
                <label className={LABEL_CLASS}>Bio</label>
                <textarea
                  maxLength={s.max || 400}
                  value={data[s.id] || ''}
                  onChange={(e) =>
                    setData((prev) => ({ ...prev, [s.id]: e.target.value }))
                  }
                  placeholder={s.ph || 'I love weekend trips and…'}
                  rows={5}
                  className="w-full p-4 rounded-xl bg-[#FDF7F9] border border-[#EEDAE3] text-sm text-[#141418] placeholder:text-[#A38F98] outline-none resize-none transition focus:bg-white focus:border-[#B51E5E] focus:ring-4 focus:ring-[#B51E5E]/10"
                />
                <div className="text-xs text-[#7A6670]">
                  {(data[s.id] || '').length} / {s.max || 400} (minimum {s.min || 30})
                </div>
              </div>
            ) : null}

            {err ? (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {err}
              </div>
            ) : null}

            {/* Desktop Back / Continue pill footer (matches PDF desktop design) */}
            <div className="hidden sm:flex items-center justify-between gap-4 pt-3">
              {canGoBack ? (
                <button
                  type="button"
                  onClick={handleBack}
                  className="px-8 py-3 rounded-full border border-[#E6D5DE] bg-white hover:border-[#B51E5E] text-sm font-semibold text-[#2A1D24] transition"
                >
                  Back
                </button>
              ) : (
                <div />
              )}
              <button
                type="button"
                disabled={!isValid() || submitting}
                onClick={handleNext}
                className="px-10 py-3.5 rounded-full bg-[#B51E5E] hover:bg-[#9C164F] text-white text-sm font-semibold transition flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed shadow-[0_8px_20px_-6px_rgba(181,30,94,0.45)]"
              >
                {submitting
                  ? 'Please wait…'
                  : idx === STEPS.length - 1
                    ? 'Create profile'
                    : 'Continue'}
              </button>
            </div>

            {/* Mobile full-width Continue pill CTA (matches PDF mobile design) */}
            <div className="sm:hidden space-y-3 pt-1">
              <button
                type="button"
                disabled={!isValid() || submitting}
                onClick={handleNext}
                className={PRIMARY_BTN_CLASS}
              >
                {submitting
                  ? 'Please wait…'
                  : idx === STEPS.length - 1
                    ? 'Create profile'
                    : 'Continue'}
              </button>
              <div className="text-center text-xs text-[#7A6670]">
                🔒 Your details stay private
              </div>
            </div>
          </div>
        )}
      </div>
    </SplitOnboardingShell>
  );
}

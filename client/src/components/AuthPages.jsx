import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ArrowLeft, LogOut, Eye, EyeOff, X, MapPin, Mail, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authApi, locationsApi } from '../api';
import { useRegistrationStepsQuery, useUserQuery } from '../hooks/useLaventraData';
import heroCoupleBanner from '../assets/images/hero-couple-banner.jpg';
import laventraLogo from '../assets/images/laventra-logo.png';
import { detectCurrentLocation, getCachedLocation } from '../utils/location';
import {
  MIN_AGE,
  DRAFT_KEY,
  range,
  MONTHS,
  REGISTRATION_STEPS as FALLBACK_STEPS,
} from '../data/registrationSteps';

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
          className="h-12 w-full rounded-xl bg-slate-50/90 border border-slate-200 text-slate-900 text-center text-lg font-bold outline-none transition focus:bg-white focus:border-[#B41E5C] focus:ring-4 focus:ring-pink-500/10"
        />
      ))}
    </div>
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

  const lightInputClass =
    'w-full px-4 py-3 rounded-xl bg-slate-50/90 border border-slate-200 text-slate-900 placeholder:text-slate-400 text-sm outline-none transition focus:bg-white focus:border-[#B41E5C] focus:ring-4 focus:ring-pink-500/10';

  return (
    <div
      className="min-h-screen w-full relative flex items-center justify-center p-4 sm:p-6 bg-cover bg-center"
      style={{ backgroundImage: `url(${heroCoupleBanner})` }}
    >
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      {onBackHome && (
        <button
          type="button"
          onClick={onBackHome}
          aria-label="Close"
          className="absolute top-5 right-5 z-20 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-800 flex items-center justify-center shadow-lg transition"
        >
          <X className="w-5 h-5" />
        </button>
      )}
      <div className="relative z-10 max-w-md w-full bg-white text-slate-900 rounded-3xl p-7 sm:p-9 space-y-5 shadow-2xl border border-pink-100/80 animate-fade-up">
        <div className="text-center space-y-2">
          <img
            src={laventraLogo}
            alt="TheLaventra"
            className="w-24 h-16 rounded-2xl mx-auto shadow-sm object-contain bg-white p-1.5"
          />
          <h1 className="font-serif-brand text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            {forgotMode ? 'Reset Password' : 'Welcome Back'}
          </h1>
          <p className="text-sm text-slate-500">
            {forgotMode === 'request'
              ? 'Enter your registered email address to receive a 6-digit reset OTP'
              : forgotMode === 'reset'
                ? `Enter the 6-digit OTP sent to ${resetEmail} and choose a new password`
                : 'Sign in with your email and password'}
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-600 text-xs font-medium">
            {error}
          </div>
        )}

        {info && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 text-xs font-medium">
            {info}
          </div>
        )}

        {!forgotMode ? (
          <form onSubmit={handlePasswordLogin} autoComplete="off" className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  name="laventra_login_email"
                  autoComplete="off"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="you@example.com"
                  className={`${lightInputClass} pl-10`}
                  required
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="laventra_login_password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className={`${lightInputClass} pl-10 pr-11`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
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
                  className="text-xs font-semibold hover:underline"
                  style={{ color: 'var(--brand-primary)' }}
                >
                  Forgot password?
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl btn-primary text-sm font-bold disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        ) : forgotMode === 'request' ? (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                Registered Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={`${lightInputClass} pl-10`}
                  required
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl btn-primary text-sm font-bold disabled:opacity-60"
            >
              {loading ? 'Sending OTP...' : 'Send Reset OTP'}
            </button>
            <button
              type="button"
              onClick={() => {
                setError('');
                setInfo('');
                setForgotMode(false);
              }}
              className="w-full py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 inline-flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Sign In</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-slate-700">
                  Verification Code
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode('request');
                    setResetOtp('');
                    setError('');
                    setInfo('');
                  }}
                  className="text-xs font-semibold hover:underline"
                  style={{ color: 'var(--brand-primary)' }}
                >
                  Change Email
                </button>
              </div>
              <OtpBoxInput value={resetOtp} onChange={setResetOtp} />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className={`${lightInputClass} pl-10 pr-11`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((v) => !v)}
                  aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading || resetOtp.length < 6 || newPassword.length < 6}
              className="w-full py-3 rounded-xl btn-primary text-sm font-bold disabled:opacity-60"
            >
              {loading ? 'Updating password...' : 'Update Password'}
            </button>
            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={handleRequestReset}
                disabled={loading || resetResendTimer > 0}
                className="font-semibold hover:underline disabled:opacity-50"
                style={{ color: 'var(--brand-primary)' }}
              >
                {resetResendTimer > 0 ? `Resend OTP in ${resetResendTimer}s` : 'Resend OTP'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setInfo('');
                  setForgotMode(false);
                }}
                className="font-semibold text-slate-500 hover:text-slate-800"
              >
                Back to Sign In
              </button>
            </div>
          </form>
        )}

        <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
          New to Laventra?{' '}
          <button
            type="button"
            onClick={onGoRegister}
            className="font-bold hover:underline"
            style={{ color: 'var(--brand-primary)' }}
          >
            Create account
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============ MULTI-STEP PROFILE COMPLETION WIZARD ============ */

const ageOf = (d) => {
  if (!d) return 0;
  const b = new Date(d);
  if (Number.isNaN(b.getTime())) return 0;
  const n = new Date();
  let a = n.getFullYear() - b.getFullYear();
  if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) a--;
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
  const { sendOtp, sendEmailOtp, verifyOtp, registerWithEmail, isAuthenticated } = useAuth();
  const { data: apiSteps = [] } = useRegistrationStepsQuery();
  const { data: currentUser } = useUserQuery({ enabled: isAuthenticated });
  const STEPS =
    apiSteps.length >= 10 && apiSteps[0]?.type === 'email_auth'
      ? apiSteps
      : FALLBACK_STEPS;

  const [data, setData] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}');
      const rest = stripAuthFields(saved.data);
      return isAuthenticated ? rest : { ...rest, fullName: '', email: '', phone: '', password: '' };
    } catch {
      return {};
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

  const [, setDir] = useState('next');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [resendTimer, setResendTimer] = useState(30);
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
  const [waitlistOpen, setWaitlistOpen] = useState(false);
  const [waitlistForm, setWaitlistForm] = useState({ fullName: '', email: '', state: '', city: '' });
  const [waitlistStatus, setWaitlistStatus] = useState({ loading: false, error: '', success: '' });

  useEffect(() => {
    let active = true;
    locationsApi
      .getAvailable()
      .then((res) => {
        if (!active) return;
        setLaunchStates(res?.data?.states || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const otpRefs = useRef([]);
  const fileRef = useRef(null);
  const stageRef = useRef(null);
  const submitInFlightRef = useRef(false);

  const s = STEPS[idx] || STEPS[0];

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

  // Pre-fill cached/current location automatically if empty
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

  // Persist draft (never store password or account credentials in localStorage)
  useEffect(() => {
    if (completedSummary) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ data: stripAuthFields(data), idx }));
    } catch {
      // ignore storage errors
    }
  }, [data, idx, completedSummary]);

  // Hydrate web registration progress from backend profile when returning user logs in
  const hydratedFromServerRef = useRef(false);
  useEffect(() => {
    if (!isAuthenticated || !currentUser || hydratedFromServerRef.current) return;
    if (currentUser.onboardingCompleted) return;
    hydratedFromServerRef.current = true;

    const nameParts = String(currentUser.fullName || currentUser.name || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    const serverPatch = {
      ...(currentUser.profileFor ? { createdBy: currentUser.profileFor } : {}),
      ...(currentUser.gender ? { gender: currentUser.gender } : {}),
      ...(nameParts[0] && nameParts[0] !== 'Member' ? { firstName: nameParts[0] } : {}),
      ...(nameParts.length > 1 ? { lastName: nameParts.slice(1).join(' ') } : {}),
      ...(currentUser.dob ? { dob: String(currentUser.dob).slice(0, 10) } : {}),
      ...(currentUser.religion ? { religion: currentUser.religion } : {}),
      ...(currentUser.community ? { community: currentUser.community } : {}),
      ...(currentUser.motherTongue ? { language: currentUser.motherTongue } : {}),
      ...(currentUser.maritalStatus ? { marital: currentUser.maritalStatus } : {}),
      ...(currentUser.height ? { height: currentUser.height } : {}),
      ...(currentUser.education ? { education: currentUser.education } : {}),
      ...(currentUser.profession ? { profession: currentUser.profession } : {}),
      ...(currentUser.annualIncome ? { income: currentUser.annualIncome } : {}),
      ...(currentUser.city ? { city: currentUser.city } : {}),
      ...(currentUser.state ? { state: currentUser.state } : {}),
      ...(currentUser.familyType ? { family: currentUser.familyType } : {}),
      ...(Array.isArray(currentUser.hobbies) && currentUser.hobbies.length > 0
        ? { interests: currentUser.hobbies }
        : {}),
      ...(currentUser.aboutMe ? { bio: currentUser.aboutMe } : {}),
    };

    const serverStep = Number(currentUser.webRegistrationStep || 0);
    queueMicrotask(() => {
      setData((prev) => ({ ...serverPatch, ...prev }));
      if (serverStep > 1 && serverStep < STEPS.length) {
        setIdx((prevIdx) => Math.max(prevIdx, serverStep));
      }
    });
  }, [isAuthenticated, currentUser, STEPS.length]);

  // If user is already authenticated, skip emailAuth step automatically
  useEffect(() => {
    if (isAuthenticated && STEPS[idx]?.type === 'email_auth') {
      queueMicrotask(() => setIdx(1));
    }
  }, [isAuthenticated, idx, STEPS]);

  // Scroll stage to top on step change
  useEffect(() => {
    if (stageRef.current) stageRef.current.scrollTop = 0;
    queueMicrotask(() => setErr(''));
  }, [idx]);

  // OTP resend countdown
  useEffect(() => {
    if (s.type !== 'otp') return;
    if (resendTimer <= 0) return;
    const t = setTimeout(() => setResendTimer((x) => x - 1), 1000);
    return () => clearTimeout(t);
  }, [s.type, resendTimer]);

  useEffect(() => {
    if (!emailOtpStep || emailOtpResend <= 0) return;
    const t = setTimeout(() => setEmailOtpResend((x) => x - 1), 1000);
    return () => clearTimeout(t);
  }, [emailOtpStep, emailOtpResend]);

  // DOB split helper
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
      setData((prev) => ({ ...prev, dob: formatted }));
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
      case 'single':
      case 'chips':
      case 'select':
        return Boolean(data[s.id]);
      case 'multi':
        return (data[s.id] || []).length >= s.min;
      case 'email_auth':
        return (
          String(data.fullName || '').trim().length >= 2 &&
          /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email || '').trim()) &&
          /^\d{10}$/.test(String(data.phone || '').trim()) &&
          String(data.password || '').length >= 6 &&
          agreedTerms
        );
      case 'phone':
        return /^[6-9]\d{9}$/.test(data.phone || '');
      case 'otp':
        return otpDigits.join('').length === 6;
      case 'fields':
        return s.fields.every((f) => !f.req || String(data[f.key] || '').trim());
      case 'dob':
        return Boolean(data.dob) && ageOf(data.dob) >= MIN_AGE;
      case 'photos':
        return photos.length >= s.min;
      case 'textarea':
        return String(data[s.id] || '').trim().length >= s.min;
      default:
        return true;
    }
  };

  const handleBack = () => {
    if (idx > 0) {
      setDir('back');
      if (STEPS[idx - 1].type === 'otp' && isAuthenticated) {
        setIdx(Math.max(0, idx - 3));
      } else {
        setIdx((i) => i - 1);
      }
    }
  };

  const handleSingleOrChipSelect = (val) => {
    setData((prev) => ({ ...prev, [s.id]: val }));
    setTimeout(() => {
      setDir('next');
      setIdx((i) => Math.min(STEPS.length - 1, i + 1));
    }, 240);
  };

  const handleFinish = async () => {
    setSubmitting(true);
    setErr('');
    const computedAge = ageOf(data.dob);
    const fullName = `${data.firstName || ''} ${data.lastName || ''}`.trim();
    const normalizeProfileFor = (val) => {
      if (['Self', 'Son', 'Daughter', 'Brother', 'Sister'].includes(val)) return val;
      if (val === 'Son / Daughter') return 'Son';
      return 'Self';
    };
    const normalizeMarital = (val) => {
      if (val === 'Never Married') return 'Never married';
      if (val === 'Awaiting Divorce') return 'Awaiting divorce';
      if (['Never married', 'Divorced', 'Widowed', 'Awaiting divorce'].includes(val)) return val;
      return 'Never married';
    };
    const normalizeFamily = (val) => {
      if (val === 'Joint Family' || val === 'Joint') return 'Joint';
      return 'Nuclear';
    };
    const payload = {
      fullName: fullName || String(data.fullName || '').trim() || 'Member',
      dob: data.dob || undefined,
      gender: data.gender === 'Female' ? 'Female' : 'Male',
      profileFor: normalizeProfileFor(data.createdBy),
      religion: data.religion || 'Hindu',
      community: data.community || undefined,
      manglik: data.manglik || undefined,
      // manglik: data.manglik || undefined,

      motherTongue: data.language || 'Hindi',
      maritalStatus: normalizeMarital(data.marital),
      height: data.height || "5'8\"",
      education: data.education || 'Graduate',
      profession: data.profession || '',
      annualIncome: data.income || '₹10–20 LPA',
      city: data.city || '',
      state: data.state || '',
      familyType: normalizeFamily(data.family),
      familyStatus: data.familyStatus || undefined,
      siblings: data.siblings || undefined,
      diet: data.diet || undefined,
      smoking: data.smoking || undefined,
      drinking: data.drinking || undefined,
      hobbies: Array.isArray(data.interests) ? data.interests : [],
      aboutMe: data.bio || '',
      onboardingCompleted: true,
      webRegistrationStep: 0,
    };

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
        firstName: data.firstName || 'Member',
        rows: [
          ['Name', fullName],
          ['Age', `${computedAge} yrs`],
          ['Religion', data.religion || '—'],
          ['City', `${data.city || ''}${data.state ? `, ${data.state}` : ''}`],
          ['Profession', data.profession || '—'],
          ['Photos', `${photos.length} uploaded`],
        ],
      });
    } catch (e) {
      setErr(e?.message || 'Network error, please try again.');
    } finally {
      setSubmitting(false);
    }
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
    if (s.type === 'email_auth') {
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
        setErr('Please agree to the Terms of Service, Refund Policy and Privacy Policy.');
        return;
      }
    } else if (!isValid()) {
      return;
    }
    setErr('');

    if (s.type === 'email_auth') {
      const cleanEmail = String(data.email || '').trim().toLowerCase();
      const cleanPhone = String(data.phone || '').replace(/\D/g, '').slice(-10);

      if (!emailOtpStep) {
        setSubmitting(true);
        try {
          const res = await sendEmailOtp(cleanEmail, 'register', { phone: cleanPhone });
          setEmailOtpStep(true);
          setEmailOtpCode('');
          setEmailOtpResend(30);
          setEmailOtpInfo(res?.message || `6-digit OTP sent to ${cleanEmail}`);
          onToast?.(`Verification code sent to ${cleanEmail}`, 'check-circle-2');
        } catch (e) {
          const msg =
            e?.status === 409
              ? e?.message || 'Account already exists! Please go to Login.'
              : e?.message || 'Unable to send email OTP. Please try again.';
          setErr(msg);
          onToast?.(msg, 'alert-circle');
        } finally {
          setSubmitting(false);
        }
        return;
      }

      if (emailOtpCode.trim().length < 4) {
        setErr('Please enter the 6-digit OTP sent to your email.');
        return;
      }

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
        setEmailOtpStep(false);
        onToast?.('Email verified! Account created.', 'check-circle-2');
        setDir('next');
        setIdx((i) => i + 1);
      } catch (e) {
        const msg =
          e?.status === 409
            ? e?.message || 'Account already exists! Please go to Login.'
            : e?.message || 'Registration failed. Please try again.';
        setErr(msg);
        onToast?.(msg, 'alert-circle');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (s.type === 'phone') {
      setSubmitting(true);
      try {
        await sendOtp(data.phone, '+91');
        setResendTimer(30);
        setDir('next');
        setIdx((i) => i + 1);
      } catch (e) {
        setErr(e?.message || 'OTP bhejne mein samasya aayi.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (s.type === 'otp') {
      const code = otpDigits.join('');
      setSubmitting(true);
      try {
        await verifyOtp(data.phone, code, '+91');
        setData((prev) => ({ ...prev, phoneVerified: true }));
        setDir('next');
        setIdx((i) => i + 1);
      } catch (e) {
        setErr(e?.message || 'Galat OTP, dobara try karein.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (idx === STEPS.length - 1) {
      await handleFinish();
      return;
    }

    const nextIdx = Math.min(STEPS.length - 1, idx + 1);
    if (isAuthenticated && onSaveProfile && idx >= 1) {
      const fullName = `${(data.firstName || '').trim()} ${(data.lastName || '').trim()}`.trim();
      const partialPayload = {
        ...(fullName ? { fullName } : {}),
        ...(data.dob ? { dob: data.dob } : {}),
        ...(data.gender ? { gender: data.gender === 'Female' ? 'Female' : 'Male' } : {}),
        ...(data.religion ? { religion: data.religion } : {}),
        ...(data.community ? { community: data.community } : {}),
        ...(data.language ? { motherTongue: data.language } : {}),
        ...(data.height ? { height: data.height } : {}),
        ...(data.education ? { education: data.education } : {}),
        ...(data.profession ? { profession: data.profession } : {}),
        ...(data.income ? { annualIncome: data.income } : {}),
        ...(data.city ? { city: data.city } : {}),
        ...(data.state ? { state: data.state } : {}),
        ...(Array.isArray(data.interests) && data.interests.length > 0
          ? { hobbies: data.interests }
          : {}),
        ...(data.bio ? { aboutMe: data.bio } : {}),
        webRegistrationStep: nextIdx,
      };
      onSaveProfile(partialPayload).catch(() => {});
    }

    setDir('next');
    setIdx(nextIdx);
  };

  const progressPct = completedSummary
    ? 100
    : ((idx + 1) / (STEPS.length + 1)) * 100;

  if (s?.type === 'email_auth' && !completedSummary) {
    return (
      <div
        className="min-h-screen w-full relative flex items-center justify-center p-4 sm:p-6 bg-cover bg-center"
        style={{ backgroundImage: `url(${heroCoupleBanner})` }}
      >
        <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
        {onBackHome && (
          <button
            type="button"
            onClick={onBackHome}
            aria-label="Close"
            className="absolute top-5 right-5 z-20 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-800 flex items-center justify-center shadow-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleNext();
          }}
          autoComplete="off"
          className="relative z-10 w-full max-w-md bg-white text-slate-900 rounded-3xl p-7 sm:p-8 shadow-2xl space-y-5 animate-fade-up"
        >
          <div className="text-center space-y-1.5">
            <img
              src={laventraLogo}
              alt="Laventra"
              className="w-24 h-16 rounded-2xl mx-auto shadow-md object-contain bg-white p-1.5 mb-2"
            />
            <h1 className="font-serif-brand text-2xl sm:text-3xl font-bold text-slate-900">
              {emailOtpStep ? 'Verify Your Email' : 'Create Account'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              {emailOtpStep
                ? `Enter the 6-digit code sent to ${data.email}`
                : 'Sign up to explore compatible matches'}
            </p>
          </div>

          {!emailOtpStep ? (
            <>
              <div className="space-y-3">
                <input
                  type="text"
                  name="laventra_reg_fullname"
                  value={data.fullName || ''}
                  onChange={(e) => setData((prev) => ({ ...prev, fullName: e.target.value }))}
                  placeholder="Full Name"
                  autoComplete="off"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:border-pink-600"
                />
                <input
                  type="email"
                  name="laventra_reg_email"
                  value={data.email || ''}
                  onChange={(e) => setData((prev) => ({ ...prev, email: e.target.value }))}
                  placeholder="Email address"
                  autoComplete="off"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:border-pink-600"
                />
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
                  placeholder="Mobile Number (10 digits)"
                  autoComplete="off"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:border-pink-600"
                />
                <div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="laventra_reg_password"
                      value={data.password || ''}
                      onChange={(e) => setData((prev) => ({ ...prev, password: e.target.value }))}
                      placeholder="Password (min. 6 characters)"
                      autoComplete="new-password"
                      className="w-full px-4 py-3 pr-11 rounded-xl border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:border-pink-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {data.password && data.password.length < 6 && (
                    <p className="text-[11px] text-rose-500 mt-1">
                      Password must be at least 6 characters
                    </p>
                  )}
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreedTerms}
                  onChange={(e) => setAgreedTerms(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-pink-600 focus:ring-pink-500"
                />
                <span>
                  I agree to the{' '}
                  <Link
                    to="/terms"
                    onClick={(e) => e.stopPropagation()}
                    className="underline font-medium text-slate-900 hover:text-pink-600"
                  >
                    Terms of Service
                  </Link>
                  ,{' '}
                  <Link
                    to="/refund-policy"
                    onClick={(e) => e.stopPropagation()}
                    className="underline font-medium text-slate-900 hover:text-pink-600"
                  >
                    Refund Policy
                  </Link>{' '}
                  and{' '}
                  <Link
                    to="/privacy-policy"
                    onClick={(e) => e.stopPropagation()}
                    className="underline font-medium text-slate-900 hover:text-pink-600"
                  >
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
            </>
          ) : (
            <div className="space-y-4">
              {emailOtpInfo && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
                  {emailOtpInfo}
                </div>
              )}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    Enter 6-Digit Email OTP
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setEmailOtpStep(false);
                      setEmailOtpCode('');
                      setErr('');
                    }}
                    className="text-xs font-semibold text-pink-700 hover:underline"
                  >
                    Edit Details
                  </button>
                </div>
                <OtpBoxInput value={emailOtpCode} onChange={setEmailOtpCode} />
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Sent to {data.email}</span>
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
                      setEmailOtpInfo(res?.message || `OTP resent to ${cleanEmail}`);
                    } catch (e) {
                      setErr(e?.message || 'Unable to resend OTP');
                    } finally {
                      setSubmitting(false);
                    }
                  }}
                  className="font-semibold text-pink-700 hover:underline disabled:opacity-50"
                >
                  {emailOtpResend > 0 ? `Resend in ${emailOtpResend}s` : 'Resend OTP'}
                </button>
              </div>
            </div>
          )}

          {err && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-medium">
              {err}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl text-sm font-bold text-white transition disabled:opacity-50"
            style={{ backgroundColor: '#C2185B' }}
          >
            {submitting
              ? emailOtpStep
                ? 'Verifying & Creating Account...'
                : 'Sending Email OTP...'
              : emailOtpStep
                ? 'Verify Email & Create Account'
                : 'Send Email OTP & Continue'}
          </button>

          <div className="text-center text-xs text-slate-500 pt-1">
            Already have an account?{' '}
            <button
              type="button"
              onClick={onGoLogin}
              className="font-bold text-slate-900 underline"
            >
              Sign In
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-4xl surface-card rounded-[32px] flex flex-col overflow-hidden relative animate-fade-up shadow-xl">
        {/* Top Bar matching LoginPage */}
        <div className="px-6 pt-6 pb-3 space-y-4">
          <div className="flex items-center justify-between">
            {idx > 0 && !completedSummary ? (
              <button
                type="button"
                onClick={handleBack}
                aria-label="Wapas"
                className="w-9 h-9 rounded-xl btn-secondary flex items-center justify-center"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : onBackHome && !isAuthenticated ? (
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-1.5 text-xs font-semibold hover:text-pink-600 transition"
                style={{ color: 'var(--text-muted)' }}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Home
              </button>
            ) : (
              <div className="w-9" />
            )}

            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl brand-gradient text-amber-300 flex items-center justify-center shadow-sm">
                <Heart className="w-4 h-4" />
              </div>
              <span className="font-serif-brand font-bold text-xl">Laventra</span>
            </div>

            {!isAuthenticated ? (
              <button
                type="button"
                onClick={onGoLogin}
                className="text-xs font-bold underline"
                style={{ color: 'var(--brand-primary)' }}
              >
                Login
              </button>
            ) : (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
              >
                <LogOut className="w-3.5 h-3.5" />
                Logout
              </button>
            )}
          </div>

          <div
            className="h-1.5 rounded-full overflow-hidden"
            style={{ background: 'var(--border-soft)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-300 btn-primary"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Stage */}
        <div ref={stageRef} className="flex-1 overflow-y-auto px-6 pt-3 pb-4 max-h-[65vh]">
          {completedSummary ? (
            <div className="text-center py-4 space-y-4 animate-fade-up">
              <div className="text-5xl">🎊</div>
              <h1 className="font-serif-brand text-3xl font-bold">
                Congratulations, {completedSummary.firstName}!
              </h1>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Your profile has been created! Our team will notify you once
                verification is complete.
              </p>
              <div
                className="mt-4 text-left rounded-2xl p-4 text-sm space-y-1 surface-subtle"
              >
                {completedSummary.rows.map(([label, val]) => (
                  <div
                    key={label}
                    className="flex justify-between gap-3 py-2 border-b border-dashed last:border-0"
                    style={{ borderColor: 'var(--border-soft)' }}
                  >
                    <span style={{ color: 'var(--text-muted)' }}>{label}</span>
                    <b className="text-right font-semibold">{val}</b>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={onRegisterComplete}
                className="w-full py-3.5 rounded-2xl btn-primary text-sm font-bold"
              >
                Browse Matches →
              </button>
            </div>
          ) : (
            <div key={s.id} className="animate-fade-up">
              <h1 className="font-serif-brand text-2xl sm:text-3xl font-bold leading-tight mb-1.5">
                {s.title}
              </h1>
              {s.sub && (
                <p
                  className="text-xs sm:text-sm leading-relaxed mb-5"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {s.sub}
                </p>
              )}

              {/* SINGLE SELECT */}
              {s.type === 'single' && (
                <div className="grid gap-2.5">
                  {s.options.map((o) => {
                    const val = o[2] || o[1];
                    const selected = data[s.id] === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => handleSingleOrChipSelect(val)}
                        className="flex items-center gap-3 px-4 py-3.5 rounded-2xl border-[1.5px] text-left text-sm sm:text-[15px] font-medium transition"
                        style={{
                          borderColor: selected ? 'var(--brand-primary)' : 'var(--border-soft)',
                          background: selected ? 'var(--brand-soft)' : 'var(--bg-card)',
                          color: selected ? 'var(--brand-primary)' : 'var(--text-main)',
                        }}
                      >
                        <span className="text-xl">{o[0]}</span>
                        <span>{o[1]}</span>
                        <span
                          className="ml-auto w-5 h-5 rounded-full border-[1.5px] flex items-center justify-center text-[11px] text-white"
                          style={{
                            borderColor: selected ? 'var(--brand-primary)' : 'var(--border-soft)',
                            background: selected ? 'var(--brand-primary)' : 'transparent',
                          }}
                        >
                          ✓
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* CHIPS */}
              {s.type === 'chips' && (
                <div className="flex flex-wrap gap-2.5">
                  {s.options.map((o) => {
                    const selected = data[s.id] === o;
                    return (
                      <button
                        key={o}
                        type="button"
                        onClick={() => handleSingleOrChipSelect(o)}
                        className={`px-4 py-2.5 rounded-full border text-sm font-medium transition ${selected ? 'btn-primary border-transparent' : 'btn-secondary'
                          }`}
                      >
                        {o}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* MULTI CHIPS */}
              {s.type === 'multi' && (
                <div>
                  <div className="flex flex-wrap gap-2">
                    {s.options.map((o) => {
                      const list = data[s.id] || [];
                      const selected = list.includes(o);
                      return (
                        <button
                          key={o}
                          type="button"
                          onClick={() => {
                            let next = list;
                            if (selected) next = list.filter((x) => x !== o);
                            else if (list.length < s.max) next = [...list, o];
                            else return;
                            setData((prev) => ({ ...prev, [s.id]: next }));
                          }}
                          className={`px-3.5 py-2 rounded-full border text-xs sm:text-sm font-medium transition ${selected ? 'btn-primary border-transparent' : 'btn-secondary'
                            }`}
                        >
                          {o}
                        </button>
                      );
                    })}
                  </div>
                  <div
                    className="text-xs mt-3.5"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {(data[s.id] || []).length} / {s.max} selected
                  </div>
                </div>
              )}

              {/* SELECT */}
              {s.type === 'select' && (
                <select
                  value={data[s.id] || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setData((prev) => ({ ...prev, [s.id]: val }));
                    if (val) {
                      setTimeout(() => {
                        setDir('next');
                        setIdx((i) => Math.min(STEPS.length - 1, i + 1));
                      }, 240);
                    }
                  }}
                  className="w-full px-4 py-3.5 rounded-xl input-surface text-sm sm:text-base"
                >
                  <option value="">{s.ph || 'Select'}</option>
                  {s.options.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              )}

              {/* EMAIL & PASSWORD REGISTER */}
              {s.type === 'email_auth' && (
                <div className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Full Name *</label>
                    <input
                      type="text"
                      value={data.fullName || ''}
                      onChange={(e) => setData((prev) => ({ ...prev, fullName: e.target.value }))}
                      placeholder="Rahul Sharma"
                      className="w-full px-4 py-3 rounded-xl input-surface text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Email Address *</label>
                    <input
                      type="email"
                      value={data.email || ''}
                      onChange={(e) => setData((prev) => ({ ...prev, email: e.target.value }))}
                      placeholder="rahul@example.com"
                      className="w-full px-4 py-3 rounded-xl input-surface text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Mobile Number (10 digits) *</label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={data.phone || ''}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                        setData((prev) => ({ ...prev, phone: val }));
                      }}
                      placeholder="9876543210"
                      className="w-full px-4 py-3 rounded-xl input-surface text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Password (min 6 chars) *</label>
                    <input
                      type="password"
                      value={data.password || ''}
                      onChange={(e) => setData((prev) => ({ ...prev, password: e.target.value }))}
                      placeholder="••••••••"
                      className="w-full px-4 py-3 rounded-xl input-surface text-sm"
                    />
                  </div>
                </div>
              )}

              {/* PHONE */}
              {s.type === 'phone' && (
                <div className="flex gap-2.5">
                  <input
                    value="+91"
                    readOnly
                    className="w-20 text-center font-semibold px-3 py-3 rounded-xl input-surface text-sm"
                  />
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={data.phone || ''}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setData((prev) => ({ ...prev, phone: val }));
                    }}
                    placeholder="98765 43210"
                    className="flex-1 px-4 py-3 rounded-xl input-surface text-sm"
                  />
                </div>
              )}

              {/* OTP */}
              {s.type === 'otp' && (
                <div>
                  <div className="flex gap-2 justify-between">
                    {otpDigits.map((digit, i) => (
                      <input
                        key={i}
                        ref={(el) => (otpRefs.current[i] = el)}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => {
                          const v = e.target.value.replace(/\D/g, '').slice(0, 1);
                          const next = [...otpDigits];
                          next[i] = v;
                          setOtpDigits(next);
                          if (v && otpRefs.current[i + 1]) {
                            otpRefs.current[i + 1].focus();
                          }
                        }}
                        onKeyDown={(e) => {
                          if (
                            e.key === 'Backspace' &&
                            !otpDigits[i] &&
                            otpRefs.current[i - 1]
                          ) {
                            otpRefs.current[i - 1].focus();
                          }
                        }}
                        onPaste={(e) => {
                          e.preventDefault();
                          const pasted = (
                            e.clipboardData.getData('text') || ''
                          )
                            .replace(/\D/g, '')
                            .slice(0, 6);
                          const next = ['', '', '', '', '', ''];
                          [...pasted].forEach((c, j) => {
                            next[j] = c;
                          });
                          setOtpDigits(next);
                        }}
                        className="w-full text-center text-xl font-bold py-3 rounded-xl input-surface"
                      />
                    ))}
                  </div>
                  <div
                    className="mt-4 text-xs"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {resendTimer > 0 ? (
                      `Resend in ${resendTimer}s`
                    ) : (
                      <button
                        type="button"
                        onClick={async () => {
                          setResendTimer(30);
                          try {
                            await sendOtp(data.phone, '+91');
                          } catch {
                            // ignore
                          }
                        }}
                        className="font-bold underline"
                        style={{ color: 'var(--brand-primary)' }}
                      >
                        Resend OTP
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* FIELDS */}
              {s.type === 'fields' && (
                <div className="space-y-3.5">
                  {s.id === 'location' ? (
                    <div className="space-y-3.5">
                      <button
                        type="button"
                        disabled={locating}
                        onClick={() => handleDetectLocation(true)}
                        className="w-full py-2.5 px-3.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition hover:opacity-90 disabled:opacity-60"
                        style={{
                          borderColor: 'var(--brand-primary)',
                          background: 'var(--brand-soft)',
                          color: 'var(--brand-primary)',
                        }}
                      >
                        <MapPin className="w-4 h-4" />
                        <span>
                          {locating ? 'Detecting current location…' : 'Use Current Location Automatically'}
                        </span>
                      </button>

                      <div>
                        <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-muted)' }}>
                          Country
                        </label>
                        <input
                          type="text"
                          value="India"
                          readOnly
                          className="w-full px-4 py-3 rounded-xl input-surface text-sm opacity-80"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-muted)' }}>
                          State / Union Territory
                        </label>
                        <select
                          value={data.state || ''}
                          onChange={(e) => {
                            const nextState = e.target.value;
                            setData((prev) => ({
                              ...prev,
                              state: nextState,
                              city: '',
                            }));
                          }}
                          className="w-full px-4 py-3 rounded-xl input-surface text-sm"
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
                        <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-muted)' }}>
                          City / Town
                        </label>
                        <select
                          value={data.city || ''}
                          disabled={!data.state}
                          onChange={(e) =>
                            setData((prev) => ({
                              ...prev,
                              city: e.target.value,
                            }))
                          }
                          className="w-full px-4 py-3 rounded-xl input-surface text-sm disabled:opacity-60"
                        >
                          <option value="">
                            {data.state ? `Select city in ${data.state}` : 'Select a state first'}
                          </option>
                          {(
                            launchStates.find(
                              (st) => st.stateName.toLowerCase() === String(data.state || '').toLowerCase(),
                            )?.cities || []
                          ).map((ct) => (
                            <option key={ct.cityId} value={ct.cityName}>
                              {ct.cityName}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="pt-1 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setWaitlistForm({
                              fullName: data.name || '',
                              email: data.email || '',
                              state: data.state || '',
                              city: '',
                            });
                            setWaitlistStatus({ loading: false, error: '', success: '' });
                            setWaitlistOpen((v) => !v);
                          }}
                          className="text-xs font-semibold underline"
                          style={{ color: 'var(--brand-primary)' }}
                        >
                          {waitlistOpen ? 'Hide Waitlist Form' : "My city isn't listed — Join the Waitlist"}
                        </button>
                      </div>

                      {waitlistOpen && (
                        <div className="rounded-2xl p-4 surface-subtle border space-y-3" style={{ borderColor: 'var(--border-soft)' }}>
                          <div>
                            <h3 className="text-sm font-bold">We&apos;re Coming to Your City! ❤️</h3>
                            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                              We&apos;re currently available in selected Indian cities. Join our waitlist and we&apos;ll notify you when we launch in your city.
                            </p>
                          </div>
                          {waitlistStatus.error && (
                            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-500 text-xs">
                              {waitlistStatus.error}
                            </div>
                          )}
                          {waitlistStatus.success && (
                            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-500 text-xs">
                              {waitlistStatus.success}
                            </div>
                          )}
                          <div className="grid sm:grid-cols-2 gap-2.5">
                            <input
                              type="text"
                              placeholder="Full Name"
                              value={waitlistForm.fullName}
                              onChange={(e) => setWaitlistForm((p) => ({ ...p, fullName: e.target.value }))}
                              className="px-3 py-2 rounded-xl input-surface text-xs"
                            />
                            <input
                              type="email"
                              placeholder="Email Address"
                              value={waitlistForm.email}
                              onChange={(e) => setWaitlistForm((p) => ({ ...p, email: e.target.value }))}
                              className="px-3 py-2 rounded-xl input-surface text-xs"
                            />
                            <input
                              type="text"
                              placeholder="State"
                              value={waitlistForm.state}
                              onChange={(e) => setWaitlistForm((p) => ({ ...p, state: e.target.value }))}
                              className="px-3 py-2 rounded-xl input-surface text-xs"
                            />
                            <input
                              type="text"
                              placeholder="City"
                              value={waitlistForm.city}
                              onChange={(e) => setWaitlistForm((p) => ({ ...p, city: e.target.value }))}
                              className="px-3 py-2 rounded-xl input-surface text-xs"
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
                            className="w-full py-2.5 rounded-xl btn-primary text-xs font-bold disabled:opacity-60"
                          >
                            {waitlistStatus.loading ? 'Joining...' : 'Join Waitlist'}
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    s.fields.map((f) => (
                    <div key={f.key}>
                      <label
                        className="block text-xs font-semibold mb-1.5"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {f.label}
                      </label>
                      {f.type === 'select' ? (
                        <select
                          value={data[f.key] || ''}
                          onChange={(e) =>
                            setData((prev) => ({
                              ...prev,
                              [f.key]: e.target.value,
                            }))
                          }
                          className="w-full px-4 py-3 rounded-xl input-surface text-sm"
                        >
                          <option value="">{f.ph || ''}</option>
                          {f.options.map((o) => (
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
                          className="w-full px-4 py-3 rounded-xl input-surface text-sm"
                        />
                      )}
                    </div>
                  ))
                  )}
                </div>
              )}

              {/* DOB */}
              {s.type === 'dob' && (
                <div>
                  <div className="flex gap-2.5">
                    <select
                      value={data._dobDay ?? dobDay}
                      onChange={(e) =>
                        updateDob(
                          e.target.value,
                          data._dobMonth ?? dobMonth,
                          data._dobYear ?? dobYear
                        )
                      }
                      className="flex-1 px-3 py-3 rounded-xl input-surface text-sm"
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
                      className="flex-1 px-3 py-3 rounded-xl input-surface text-sm"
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
                      className="flex-1 px-3 py-3 rounded-xl input-surface text-sm"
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
                  {data.dob && (
                    <div
                      className="text-xs mt-3.5 font-medium"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Your age: {ageOf(data.dob)} years
                    </div>
                  )}
                </div>
              )}

              {/* PHOTOS */}
              {s.type === 'photos' && (
                <div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {range(0, s.max - 1).map((i) => {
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
                          className="aspect-[3/4] border-2 border-dashed rounded-2xl flex items-center justify-center relative overflow-hidden text-2xl cursor-pointer surface-subtle"
                          style={{ color: 'var(--brand-primary)' }}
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
                                  setPhotos((prev) =>
                                    prev.filter((_, pIdx) => pIdx !== i)
                                  );
                                }}
                                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/60 text-white text-xs flex items-center justify-center z-10"
                              >
                                ×
                              </button>
                              {i === 0 && (
                                <span
                                  className="absolute left-1.5 bottom-1.5 text-white text-[10px] px-2 py-0.5 rounded-full z-10 font-semibold"
                                  style={{ background: 'var(--gold)' }}
                                >
                                  Main
                                </span>
                              )}
                            </>
                          ) : (
                            '＋'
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
                  <div
                    className="text-xs mt-3.5"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {photos.length} / {s.max} photos
                  </div>
                </div>
              )}

              {/* TEXTAREA */}
              {s.type === 'textarea' && (
                <div>
                  <textarea
                    maxLength={s.max}
                    value={data[s.id] || ''}
                    onChange={(e) =>
                      setData((prev) => ({ ...prev, [s.id]: e.target.value }))
                    }
                    placeholder={s.ph || ''}
                    rows={5}
                    className="w-full px-4 py-3.5 rounded-xl input-surface text-sm resize-none"
                  />
                  <div
                    className="text-xs mt-2.5"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {(data[s.id] || '').length} / {s.max} (min {s.min})
                  </div>
                </div>
              )}

              {err && (
                <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 text-xs font-medium mt-3">
                  {err}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom CTA */}
        {!completedSummary && (
          <div className="px-6 pb-6 pt-3">
            <button
              type="button"
              disabled={!isValid() || submitting}
              onClick={handleNext}
              className="w-full py-3.5 rounded-2xl btn-primary text-sm font-bold disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {submitting
                ? 'Please wait…'
                : idx === STEPS.length - 1
                  ? 'Create Profile 🎉'
                  : s.type === 'otp'
                    ? 'Verify'
                    : 'Continue'}
            </button>
            <div
              className="text-center text-[11.5px] mt-2.5"
              style={{ color: 'var(--text-muted)' }}
            >
              🔒 100% private &amp; verified — zero spam
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

import { useState, useEffect, useRef } from 'react';
import { Heart, ArrowLeft, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRegistrationStepsQuery } from '../hooks/useLaventraData';
import {
  MIN_AGE,
  DRAFT_KEY,
  range,
  MONTHS,
  REGISTRATION_STEPS as FALLBACK_STEPS,
} from '../data/registrationSteps';

export function LoginPage({ onLoginSuccess, onGoRegister, onBackHome }) {
  const { sendOtp, verifyOtp, loginWithEmail } = useAuth();
  const [mode, setMode] = useState('password');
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
      onLoginSuccess?.(res);
    } catch (err) {
      setError(err.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setError('');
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

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-lg w-full surface-card rounded-[32px] p-6 sm:p-8 space-y-5 animate-fade-up">
        {onBackHome && (
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-semibold hover:text-pink-600 transition"
              style={{ color: 'var(--text-muted)' }}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Home
            </button>
          </div>
        )}
        <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl brand-gradient text-amber-300 flex items-center justify-center mx-auto shadow-md">
          <Heart className="w-6 h-6" />
        </div>
        <h1 className="font-serif-brand text-3xl font-bold">
          Welcome Back to Laventra
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Sign in with your registered email and password
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl surface-subtle">
        <button
          type="button"
          onClick={() => {
            setMode('otp');
            setError('');
          }}
          className={`py-2.5 rounded-xl text-xs font-bold transition ${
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
          className={`py-2.5 rounded-xl text-xs font-bold transition ${
            mode === 'password' ? 'btn-primary' : ''
          }`}
        >
          Email / Password
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 text-xs font-medium">
          {error}
        </div>
      )}

      {mode === 'otp' ? (
        !otpSent ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label className="text-xs font-semibold block mb-1.5">
                Mobile Number (+91)
              </label>
              <input
                type="tel"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                className="w-full px-4 py-3 rounded-xl input-surface text-sm"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl btn-primary text-sm font-bold disabled:opacity-60"
            >
              {loading ? 'Sending OTP...' : 'Send OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Enter the 6-digit OTP sent to +91 {phone}.
            </p>
            <input
              type="text"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="6-digit OTP"
              className="w-full px-4 py-3 rounded-xl input-surface text-sm tracking-widest font-bold"
              required
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl btn-primary text-sm font-bold disabled:opacity-60"
            >
              {loading ? 'Verifying...' : 'Verify & Login'}
            </button>
            <button
              type="button"
              onClick={() => {
                setOtpSent(false);
                setOtp('');
                setError('');
              }}
              className="w-full py-2.5 rounded-xl btn-secondary text-xs font-semibold"
            >
              Change Number
            </button>
          </form>
        )
      ) : (
        <form onSubmit={handlePasswordLogin} className="space-y-4">
          <input
            type="text"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="Email or Mobile Number"
            className="w-full px-4 py-3 rounded-xl input-surface text-sm"
            required
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full px-4 py-3 rounded-xl input-surface text-sm"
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

      <div
        className="pt-4 border-t text-center text-xs"
        style={{ borderColor: 'var(--border-soft)', color: 'var(--text-muted)' }}
      >
        New to Laventra?{' '}
        <button
          type="button"
          onClick={onGoRegister}
          className="font-bold underline"
          style={{ color: 'var(--brand-primary)' }}
        >
          Register Free Profile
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

export function RegisterPage({
  onRegisterComplete,
  onSaveProfile,
  onUploadPhoto,
  onGoLogin,
  onBackHome,
  onLogout,
  onToast,
}) {
  const { sendOtp, verifyOtp, registerWithEmail, isAuthenticated } = useAuth();
  const { data: apiSteps = [] } = useRegistrationStepsQuery();
  const STEPS = apiSteps.length > 0 ? apiSteps : FALLBACK_STEPS;

  const [data, setData] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}');
      return saved.data || {};
    } catch {
      return {};
    }
  });

  const [idx, setIdx] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}');
      const savedIdx = Math.min(saved.idx || 0, STEPS.length - 1);
      if (isAuthenticated && (savedIdx === 1 || savedIdx === 2)) return 3;
      return savedIdx;
    } catch {
      return 0;
    }
  });

  const [, setDir] = useState('next');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [resendTimer, setResendTimer] = useState(30);
  const [photos, setPhotos] = useState([]); // [{ file, preview }]
  const [activeSlot, setActiveSlot] = useState(0);
  const [err, setErr] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [completedSummary, setCompletedSummary] = useState(null);

  const otpRefs = useRef([]);
  const fileRef = useRef(null);
  const stageRef = useRef(null);

  const s = STEPS[idx];

  // Persist draft
  useEffect(() => {
    if (completedSummary) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ data, idx }));
    } catch {
      // ignore storage errors
    }
  }, [data, idx, completedSummary]);

  // If user is already authenticated, skip phone & otp steps automatically
  useEffect(() => {
    if (isAuthenticated && (idx === 1 || idx === 2)) {
      queueMicrotask(() => setIdx(3));
    }
  }, [isAuthenticated, idx]);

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
          String(data.password || '').length >= 6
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
      if (s.id === 'createdBy' && isAuthenticated) {
        setIdx(3); // Skip phone & OTP if already signed in
      } else {
        setIdx((i) => Math.min(STEPS.length - 1, i + 1));
      }
    }, 240);
  };

  const handleFinish = async () => {
    setSubmitting(true);
    setErr('');
    const computedAge = ageOf(data.dob);
    const fullName = `${data.firstName || ''} ${data.lastName || ''}`.trim();
    const payload = {
      name: fullName,
      firstName: data.firstName,
      lastName: data.lastName,
      age: computedAge,
      dob: data.dob,
      gender: data.gender,
      lookingFor: data.lookingFor,
      profileFor: data.createdBy,
      religion: data.religion,
      motherTongue: data.language,
      maritalStatus: data.marital,
      height: data.height,
      education: data.education,
      profession: data.profession,
      income: data.income,
      city: data.city,
      state: data.state,
      familyType: data.family,
      familyValues: data.familyValues,
      hobbies: (data.interests || []).join(', '),
      about: data.bio,
      phone: data.phone ? `+91 ${data.phone}` : undefined,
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
          ['Naam', fullName],
          ['Age', `${computedAge} saal`],
          ['Dharm', data.religion || '—'],
          ['Sheher', `${data.city || ''}${data.state ? `, ${data.state}` : ''}`],
          ['Profession', data.profession || '—'],
          ['Photos', `${photos.length} uploaded`],
        ],
      });
    } catch (e) {
      setErr(e?.message || 'Network error, dobara try karein.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = async () => {
    if (!isValid() || submitting) return;
    setErr('');

    if (s.type === 'email_auth') {
      setSubmitting(true);
      try {
        await registerWithEmail({
          fullName: String(data.fullName || '').trim(),
          email: String(data.email || '').trim(),
          password: data.password,
          ...(data.phone && /^[6-9]\d{9}$/.test(data.phone)
            ? { phone: data.phone }
            : {}),
        });
        onToast?.('Account created! Now complete your profile.', 'check-circle-2');
        setDir('next');
        setIdx((i) => i + 1);
      } catch (e) {
        const msg =
          e?.status === 409
            ? 'Account already exists! Please go to Login.'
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

    setDir('next');
    if (s.id === 'createdBy' && isAuthenticated) {
      setIdx(3); // Skip phone/otp if already logged in
    } else {
      setIdx((i) => i + 1);
    }
  };

  const progressPct = completedSummary
    ? 100
    : ((idx + 1) / (STEPS.length + 1)) * 100;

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
                Badhai ho, {completedSummary.firstName}!
              </h1>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Aapki profile ban gayi. Hamari team ID verification ke baad
                aapko notify karegi.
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
                Matches Dekhein →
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
                        className={`px-4 py-2.5 rounded-full border text-sm font-medium transition ${
                          selected ? 'btn-primary border-transparent' : 'btn-secondary'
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
                          className={`px-3.5 py-2 rounded-full border text-xs sm:text-sm font-medium transition ${
                            selected ? 'btn-primary border-transparent' : 'btn-secondary'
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
                    {(data[s.id] || []).length} / {s.max} chune gaye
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
                  <option value="">{s.ph || 'Chuniye'}</option>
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
                    <label className="block text-xs font-semibold mb-1.5">Password (min 6 chars) *</label>
                    <input
                      type="password"
                      value={data.password || ''}
                      onChange={(e) => setData((prev) => ({ ...prev, password: e.target.value }))}
                      placeholder="••••••••"
                      className="w-full px-4 py-3 rounded-xl input-surface text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Mobile Number (Optional)</label>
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
                      `Dobara bhejein ${resendTimer}s mein`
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
                        OTP dobara bhejein
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* FIELDS */}
              {s.type === 'fields' && (
                <div className="space-y-3.5">
                  {s.fields.map((f) => (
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
                  ))}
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
                      <option value="">Din</option>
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
                      <option value="">Mahina</option>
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
                      <option value="">Saal</option>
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
                      Aapki age: {ageOf(data.dob)} saal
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
                ? 'Ruko…'
                : idx === STEPS.length - 1
                ? 'Profile banayein 🎉'
                : s.type === 'otp'
                ? 'Verify karein'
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

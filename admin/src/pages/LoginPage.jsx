import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import heroBanner from '../assets/hero-couple-banner.jpg';
import laventraLogo from '../assets/laventra-logo.png';

export default function LoginPage() {
  const { signIn, verify2FA } = useAdmin();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [pending2FA, setPending2FA] = useState(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await signIn(email.trim(), password);
      if (res?.requires2FA && res?.tempToken) {
        setPending2FA({ tempToken: res.tempToken, email: res.admin?.email || email.trim() });
        setCode('');
        return;
      }
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2FA = async (e) => {
    e.preventDefault();
    if (!pending2FA?.tempToken) return;
    setError('');
    setLoading(true);
    try {
      await verify2FA(pending2FA.tempToken, code.trim());
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Invalid verification code');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#0b0710] text-slate-100">
      {/* Left Brand Panel */}
      <div className="relative lg:w-[46%] min-h-[240px] lg:min-h-screen bg-[#16071d] overflow-hidden flex flex-col justify-between px-8 sm:px-14 py-10 border-b lg:border-b-0 lg:border-r border-white/10">
        <img
          src={heroBanner}
          alt="TheLaventra dating community"
          className="absolute inset-0 w-full h-full object-cover object-[50%_25%] opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0710] via-[#1c0618]/75 to-[#0b0710]/70" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-pink-600/20 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-3 group">
            <img
              src={laventraLogo}
              alt="thelaventra"
              className="w-10 h-10 rounded-xl object-cover shadow-md ring-1 ring-white/20 group-hover:scale-105 transition"
            />
            <div>
              <div className="text-[20px] font-bold text-white leading-none tracking-tight">
                thelaventra
              </div>
              <div className="text-[11px] text-amber-300 font-bold uppercase tracking-wider mt-1">
                Admin Console
              </div>
            </div>
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-medium text-slate-200 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </Link>
        </div>

        <div className="relative z-10 max-w-md mt-10 lg:mt-0 space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-amber-300">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>TOTP 2FA Secured Access</span>
          </div>
          <h2 className="text-[28px] sm:text-[34px] font-extrabold text-white leading-tight">
            Admin control panel
          </h2>
          <p className="text-[14px] text-slate-300 leading-relaxed">
            Manage member verifications, safety reports, dynamic subscription limits, promo coupons, and live dating analytics in one place.
          </p>
        </div>
      </div>

      {/* Right Auth Card */}
      <div className="relative flex-1 flex items-center justify-center px-6 py-12 overflow-hidden">
        <div className="absolute -top-32 right-0 w-96 h-96 rounded-full bg-pink-600/10 blur-[120px] pointer-events-none" />

        <div className="relative z-10 w-full max-w-[420px] rounded-3xl border border-white/10 bg-white/[0.03] backdrop-blur-xl p-7 sm:p-8 shadow-2xl">
          {pending2FA ? (
            <form onSubmit={handleVerify2FA} autoComplete="off" className="space-y-5 animate-fade-in">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300 mb-1.5">
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Two-Factor Authentication</span>
                </div>
                <h1 className="text-[26px] font-bold text-white">
                  Verify your identity
                </h1>
                <p className="text-[13px] text-slate-400 mt-1 leading-relaxed">
                  Enter the 6-digit code from your Authenticator App for{' '}
                  <span className="font-semibold text-white">{pending2FA.email}</span>, or use a one-time recovery code.
                </p>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-[13px] text-rose-300 font-medium">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-[12px] font-semibold text-slate-300 mb-2">
                  Authenticator OTP or Recovery Code
                </label>
                <input
                  type="text"
                  autoFocus
                  autoComplete="one-time-code"
                  maxLength={16}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="123456 or XXXX-XXXX"
                  className="w-full h-12 px-4 rounded-xl bg-[#0b0710]/80 border border-white/15 text-[16px] tracking-widest font-semibold text-white placeholder:text-slate-500 placeholder:tracking-normal focus:outline-none focus:border-pink-500"
                  required
                />
              </div>

              <div className="flex flex-col gap-2.5 pt-1">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 hover:brightness-110 disabled:opacity-60 text-white text-[13px] font-bold shadow-lg shadow-pink-600/25 transition cursor-pointer"
                >
                  {loading ? 'Verifying...' : 'Verify & Sign In'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPending2FA(null);
                    setCode('');
                    setError('');
                  }}
                  className="w-full h-11 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-[13px] font-semibold text-slate-200 transition cursor-pointer"
                >
                  Back to Sign In
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSubmit} autoComplete="off" className="space-y-5 animate-fade-in">
              <div>
                <h1 className="text-[28px] font-bold text-white">
                  Admin sign in
                </h1>
                <p className="text-[13px] text-slate-400 mt-1">
                  Enter your administrator credentials to continue.
                </p>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-[13px] text-rose-300 font-medium">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-[12px] font-semibold text-slate-300 mb-2">
                  Work email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    name="admin_email_input"
                    autoComplete="off"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter admin email"
                    className="w-full h-12 pl-10 pr-4 rounded-xl bg-[#0b0710]/80 border border-white/15 text-[13px] text-white placeholder:text-slate-500 focus:outline-none focus:border-pink-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-slate-300 mb-2">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="admin_password_input"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full h-12 pl-10 pr-11 rounded-xl bg-[#0b0710]/80 border border-white/15 text-[13px] text-white placeholder:text-slate-500 focus:outline-none focus:border-pink-500"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 mt-2 rounded-xl bg-gradient-to-r from-pink-600 via-rose-600 to-amber-500 hover:brightness-110 disabled:opacity-60 text-white text-[13px] font-bold shadow-lg shadow-pink-600/25 transition cursor-pointer"
              >
                {loading ? 'Signing in...' : 'Continue'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

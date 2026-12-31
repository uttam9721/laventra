import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdmin } from '../context/AdminContext';
import heroBanner from '../assets/hero-couple-banner.jpg';
import laventraLogo from '../assets/laventra-logo.png';

export default function LoginPage() {
  const { signIn, verify2FA } = useAdmin();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('');
  const [pending2FA, setPending2FA] = useState(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await signIn(email, password);
      if (res?.requires2FA && res?.tempToken) {
        setPending2FA({ tempToken: res.tempToken, email: res.admin?.email || email });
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
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#fcf8fa]">
      <div className="relative lg:w-[46%] min-h-[240px] lg:min-h-screen bg-[#3d0c26] overflow-hidden flex flex-col justify-between px-8 sm:px-14 py-10">
        <img
          src={heroBanner}
          alt="Laventra matrimonial community"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#240615]/95 via-[#3d0c26]/70 to-[#240615]/60" />

        <div className="relative z-10 flex items-center gap-3">
          <img
            src={laventraLogo}
            alt="thelaventra"
            className="w-11 h-11 rounded-xl object-cover shadow-md border border-white/20"
          />
          <div>
            <div className="text-[22px] font-bold text-white leading-none tracking-tight">
              thelaventra
            </div>
            <div className="text-[12px] text-[#f9c92c] font-semibold mt-1">
              ADMIN PORTAL
            </div>
          </div>
        </div>

        <div className="relative z-10 max-w-md mt-12 lg:mt-0">
          <div className="text-[28px] sm:text-[34px] font-bold text-white leading-tight">
            Admin control panel
          </div>
          <p className="text-[14px] text-pink-100/85 mt-3 leading-relaxed">
            Manage member verifications, safety reports, membership plans, promo coupons, and live analytics in one place.
          </p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 py-12">
        {pending2FA ? (
          <form onSubmit={handleVerify2FA} className="w-full max-w-[400px] space-y-5 animate-fade-in">
            <div>
              <div className="text-[12px] font-bold uppercase tracking-wider text-[#b51e5e] mb-1">
                Two-Factor Authentication
              </div>
              <h1 className="text-[28px] font-bold text-[#2a0f1e]">
                Verify your identity
              </h1>
              <p className="text-[13px] text-[#6b5963] mt-1">
                Enter the 6-digit code from your Authenticator App for <span className="font-semibold text-[#2a0f1e]">{pending2FA.email}</span>, or use a one-time recovery code.
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-[10px] bg-rose-50 border border-rose-200 text-[13px] text-[#b51e5e] font-medium">
                {error}
              </div>
            )}

            <div>
              <label className="block text-[13px] font-medium text-[#2a0f1e] mb-2">
                Authenticator OTP or Recovery Code
              </label>
              <input
                type="text"
                autoFocus
                maxLength={16}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456 or XXXX-XXXX"
                className="w-full h-[46px] px-4 rounded-[10px] bg-white border border-[#eedde4] text-[15px] tracking-widest font-semibold text-[#2a0f1e] placeholder:text-[#6b5963] placeholder:tracking-normal focus:outline-none focus:border-[#b51e5e]"
                required
              />
            </div>

            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="submit"
                disabled={loading}
                className="w-full h-10 rounded-[10px] bg-[#b51e5e] hover:bg-[#9c1850] disabled:opacity-60 text-white text-[13px] font-medium transition cursor-pointer"
              >
                {loading ? 'Verifying...' : 'Verify & Sign in'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPending2FA(null);
                  setCode('');
                  setError('');
                }}
                className="w-full h-10 rounded-[10px] border border-[#eedde4] text-[13px] font-medium text-[#2a0f1e] hover:bg-[#fcf8fa] transition cursor-pointer"
              >
                Back to sign in
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="w-full max-w-[400px] space-y-5 animate-fade-in">
            <h1 className="text-[30px] font-bold text-[#2a0f1e] mb-6">
              Admin sign in
            </h1>

            {error && (
              <div className="p-3 rounded-[10px] bg-rose-50 border border-rose-200 text-[13px] text-[#b51e5e] font-medium">
                {error}
              </div>
            )}

            <div>
              <label className="block text-[13px] font-medium text-[#2a0f1e] mb-2">
                Work email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                className="w-full h-[46px] px-4 rounded-[10px] bg-white border border-[#eedde4] text-[13px] text-[#2a0f1e] placeholder:text-[#6b5963] focus:outline-none focus:border-[#b51e5e]"
                required
              />
            </div>

            <div>
              <label className="block text-[13px] font-medium text-[#2a0f1e] mb-2">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-[46px] px-4 rounded-[10px] bg-white border border-[#eedde4] text-[13px] text-[#2a0f1e] placeholder:text-[#6b5963] focus:outline-none focus:border-[#b51e5e]"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 mt-2 rounded-[10px] bg-[#b51e5e] hover:bg-[#9c1850] disabled:opacity-60 text-white text-[13px] font-medium transition cursor-pointer"
            >
              {loading ? 'Signing in...' : 'Continue'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

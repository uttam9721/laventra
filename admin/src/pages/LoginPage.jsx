import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdmin } from '../context/AdminContext';
import heroBanner from '../assets/hero-couple-banner.jpg';
import laventraLogo from '../assets/laventra-logo.png';

export default function LoginPage() {
  const { signIn } = useAdmin();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signIn(email, password, code);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Sign in failed');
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

          <div>
            <label className="block text-[13px] font-medium text-[#2a0f1e] mb-2">
              2-factor code
            </label>
            <input
              type="text"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="6-digit code"
              className="w-full h-[46px] px-4 rounded-[10px] bg-white border border-[#eedde4] text-[13px] text-[#2a0f1e] placeholder:text-[#6b5963] focus:outline-none focus:border-[#b51e5e]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-10 mt-2 rounded-[10px] bg-[#b51e5e] hover:bg-[#9c1850] disabled:opacity-60 text-white text-[13px] font-medium transition cursor-pointer"
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
}

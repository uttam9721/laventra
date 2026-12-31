import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Bell,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileText,
  Flag,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  Tag,
  Users,
} from 'lucide-react';
import heroBanner from '../assets/hero-couple-banner.jpg';
import laventraLogo from '../assets/laventra-logo.png';

const MODULES = [
  {
    Icon: Users,
    badge: 'Directory',
    title: 'Member Directory & Controls',
    desc: 'Search, filter, inspect dating profiles, manage suspensions, and review onboarding status with fast server pagination.',
  },
  {
    Icon: ShieldCheck,
    badge: 'Trust',
    title: 'ID & Live Selfie Verification',
    desc: 'Inspect submitted selfies and identity documents side-by-side to approve or reject verified badges in seconds.',
  },
  {
    Icon: Flag,
    badge: 'Safety',
    title: 'Safety & Abuse Moderation',
    desc: 'Triage user reports, review chat/profile flags, and act immediately to keep the dating community respectful.',
  },
  {
    Icon: Tag,
    badge: 'Plans & Limits',
    title: 'Dynamic Plans, Limits & Coupons',
    desc: 'Configure Free, Basic (₹49), Gold (₹99), and Premium (₹149) daily limits, nearby radius, boosts, and promo codes live.',
  },
  {
    Icon: FileText,
    badge: 'CMS',
    title: 'Content & Policy Management',
    desc: 'Update website hero banners, legal policies, and public announcements without redeploying frontend code.',
  },
  {
    Icon: BarChart3,
    badge: 'Analytics',
    title: 'Revenue, Trends & Exports',
    desc: 'Track Cashfree subscriptions, 7-day signup velocity, match conversion, and export audit-ready CSV reports.',
  },
];

const SECURITY_PILLARS = [
  {
    Icon: KeyRound,
    title: 'TOTP Two-Factor Auth (2FA)',
    desc: 'Google & Microsoft Authenticator support with AES-256-GCM encrypted secrets and one-time recovery codes.',
  },
  {
    Icon: Lock,
    title: 'Role-Based Access & Rate Limits',
    desc: 'Brute-force protection on login/OTP verification, strict JWT validation, and scoped admin permissions.',
  },
  {
    Icon: Bell,
    title: 'FCM Push & Expiry Monitoring',
    desc: 'Automated 3-day subscription expiry reminders, Super Like, Interest, and Chat push notifications.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#0b0710] text-slate-100 selection:bg-pink-500/30">
      {/* Ambient Background Glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 left-1/4 w-[520px] h-[520px] rounded-full bg-pink-600/15 blur-[140px]" />
        <div className="absolute top-1/3 -right-32 w-[440px] h-[440px] rounded-full bg-amber-500/10 blur-[140px]" />
      </div>

      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0b0710]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 group">
            <img
              src={laventraLogo}
              alt="thelaventra"
              className="w-9 h-9 rounded-xl object-cover ring-1 ring-white/20 group-hover:scale-105 transition"
            />
            <div className="flex items-center gap-2">
              <span className="text-[18px] font-bold tracking-tight text-white">
                thelaventra
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[10px] font-bold uppercase tracking-wider">
                Admin Console
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-[13px] font-medium text-slate-300">
            <a href="#modules" className="hover:text-white transition">
              Modules
            </a>
            <a href="#security" className="hover:text-white transition">
              2FA &amp; Security
            </a>
            <a
              href="https://thelaventra.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-white transition"
            >
              <span>Live Site</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-70" />
            </a>
          </nav>

          <Link
            to="/login"
            className="inline-flex items-center gap-2 h-9 px-4 rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 hover:brightness-110 text-white text-[13px] font-semibold shadow-lg shadow-pink-600/25 transition"
          >
            <span>Sign In</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 max-w-7xl mx-auto w-full px-5 sm:px-8 pt-14 pb-16 sm:pt-20 sm:pb-24">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/10 text-[12px] font-semibold text-amber-300">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Operations, Trust &amp; Revenue Command Center</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold leading-[1.08] tracking-tight text-white">
              Manage{' '}
              <span className="bg-gradient-to-r from-pink-400 via-rose-300 to-amber-300 bg-clip-text text-transparent">
                thelaventra
              </span>{' '}
              with precision &amp; speed.
            </h1>

            <p className="text-[15px] sm:text-base text-slate-300 max-w-xl leading-relaxed">
              A unified operations portal for identity verification, safety moderation, dynamic subscription limits, Cashfree payment tracking, and real-time platform health across Web and Android.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 h-12 px-6 rounded-xl bg-gradient-to-r from-pink-600 via-rose-600 to-amber-500 hover:brightness-110 text-white text-[14px] font-bold shadow-xl shadow-pink-600/25 transition"
              >
                <span>Access Admin Portal</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="https://thelaventra.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 h-12 px-5 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 text-slate-200 text-[14px] font-semibold transition"
              >
                <span>Visit Public Website</span>
                <ExternalLink className="w-4 h-4 opacity-75" />
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-[12px] text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                TOTP 2FA Protected
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Cashfree Payment Sync
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Live Plan Limit Controls
              </span>
            </div>
          </div>

          {/* Right Preview Card */}
          <div className="lg:col-span-5">
            <div className="relative rounded-3xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-5 sm:p-6 shadow-2xl space-y-5 overflow-hidden">
              <div className="relative h-36 rounded-2xl overflow-hidden border border-white/10">
                <img
                  src={heroBanner}
                  alt="thelaventra dating community"
                  className="w-full h-full object-cover object-[50%_25%] opacity-75"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b0710] via-[#0b0710]/30 to-transparent" />
                <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                      System Status
                    </div>
                    <div className="text-sm font-bold text-white">
                      Web &amp; Android Connected
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Online
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5">
                  <div className="text-[11px] text-slate-400">Authentication</div>
                  <div className="text-sm font-bold text-white mt-1 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-amber-300" />
                    <span>TOTP 2FA</span>
                  </div>
                </div>
                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5">
                  <div className="text-[11px] text-slate-400">Active Tiers</div>
                  <div className="text-sm font-bold text-white mt-1 flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-pink-400" />
                    <span>Free · ₹49 · ₹99 · ₹149</span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-gradient-to-r from-pink-500/10 to-amber-500/10 border border-white/10 p-3.5 flex items-center justify-between gap-3">
                <div className="text-xs text-slate-300">
                  Authorized administrators only. All sessions are audited.
                </div>
                <Link
                  to="/login"
                  className="shrink-0 px-3 py-1.5 rounded-lg bg-white text-[#0b0710] text-xs font-bold hover:bg-amber-50 transition"
                >
                  Login →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Modules Grid */}
      <section id="modules" className="relative z-10 max-w-7xl mx-auto w-full px-5 sm:px-8 py-12 border-t border-white/10">
        <div className="max-w-2xl mb-8">
          <div className="text-xs font-bold uppercase tracking-wider text-pink-400">
            Control Modules
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1.5">
            Everything needed to run a trusted dating platform
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {MODULES.map(({ Icon, badge, title, desc }) => (
            <div
              key={title}
              className="rounded-2xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.05] hover:border-pink-500/30 p-5 transition space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-xl bg-pink-500/15 text-pink-300 flex items-center justify-center border border-pink-500/20">
                  <Icon className="w-5 h-5" />
                </span>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/[0.06] text-slate-300 border border-white/10">
                  {badge}
                </span>
              </div>
              <h3 className="text-[15px] font-bold text-white">{title}</h3>
              <p className="text-[13px] text-slate-400 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Security Section */}
      <section id="security" className="relative z-10 max-w-7xl mx-auto w-full px-5 sm:px-8 py-12">
        <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.04] to-white/[0.01] p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Security Architecture
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-white mt-1">
                Built with zero-trust admin protection
              </h2>
            </div>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-xs font-bold text-white self-start md:self-auto transition"
            >
              <span>Sign in with 2FA</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {SECURITY_PILLARS.map(({ Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-2xl bg-[#0b0710]/70 border border-white/10 p-4 space-y-2"
              >
                <Icon className="w-5 h-5 text-amber-300" />
                <div className="text-sm font-bold text-white">{title}</div>
                <p className="text-xs text-slate-400 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 mt-auto border-t border-white/10 py-6 px-5 sm:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <div>
            © {new Date().getFullYear()} <span className="text-white font-semibold">TheLaventra</span> · Admin Operations Portal
          </div>
          <div className="flex items-center gap-4">
            <Link to="/login" className="hover:text-white transition">
              Admin Sign In
            </Link>
            <a
              href="https://thelaventra.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition"
            >
              thelaventra.com
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
